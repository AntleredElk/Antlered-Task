import ipaddress
import sqlite3,os,secrets,hashlib,time,hmac,io,base64,json
from http.cookies import SimpleCookie
from urllib.parse import urlsplit
from contextlib import closing
from relay_api import BASE
import qrcode

configured=os.getenv('RELAY_ORIGIN','').strip().rstrip('/')
ORIGIN=configured or 'http://127.0.0.1:8787'
def lan(host):
    if host=='localhost':return True
    try:ip=ipaddress.IPv4Address(host)
    except ValueError:return False
    return ip.is_loopback or any(ip in ipaddress.ip_network(net) for net in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'))
def origin(host,client):
    if configured:return ORIGIN if host==url.netloc else None
    name,_,port=host.partition(':')
    if port=='8787' and lan(name) and lan(client):return 'http://'+host
url=urlsplit(ORIGIN)
if not (url.scheme=='https' or (url.scheme=='http' and lan(url.hostname))) or url.path or url.query or url.fragment or url.username or not url.hostname:
    raise ValueError('Set RELAY_ORIGIN to the HTTPS origin, without a path')
setup=BASE/'owner-setup.txt'
cookie='__Host-relay' if url.scheme=='https' else 'relay'
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def password(s,salt):return hashlib.scrypt(s.encode(),salt=salt,n=2**16,r=8,p=2,maxmem=128*1024**2)
def conn():
    c=sqlite3.connect(BASE/'accounts.sqlite',isolation_level=None)
    c.row_factory=sqlite3.Row
    return c
def init():
    with closing(conn()) as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT UNIQUE, salt BLOB, secret BLOB, role TEXT);
        CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY, user TEXT, label TEXT, expires INTEGER, seen INTEGER, paired INTEGER);
        CREATE TABLE IF NOT EXISTS codes(token TEXT PRIMARY KEY,user TEXT,expires INTEGER);
        CREATE TABLE IF NOT EXISTS limits(ip TEXT, stamp INTEGER);
        """)
        if 'display' not in [r[1] for r in c.execute('pragma table_info(users)')]:
            c.execute("ALTER TABLE users ADD COLUMN display TEXT NOT NULL DEFAULT ''")
        if not c.execute('SELECT 1 FROM users').fetchone() and not setup.exists():
            with open(os.open(setup,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as f:f.write(secrets.token_urlsafe(20)+'\n')
def token(h):
    try:return digest(SimpleCookie(h.headers.get('Cookie',''))[cookie].value)
    except Exception:return ''
def session(c,h):
    row=c.execute('SELECT * FROM devices WHERE id=? AND expires>?',(token(h),time.time())).fetchone()
    if row and row['seen']<time.time()-60:c.execute('UPDATE devices SET seen=? WHERE id=?',(int(time.time()),row['id']))
    return row
def authorized(h):
    with closing(conn()) as c:return bool(session(c,h))
def device_cookie(h,value,ttl):
    h.out_cookie=f'{cookie}={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={ttl}'+('; Secure' if url.scheme=='https' else '')
def handle(h,op,p):
    now=int(time.time())
    with closing(conn()) as c:
        dev=session(c,h)
        empty=not c.execute('SELECT 1 FROM users').fetchone()
        if op=='status':
            profile=dict(c.execute('SELECT name,display FROM users WHERE id=?',(dev['user'],)).fetchone()) if dev else {}
            return dict(setup=empty,authenticated=bool(dev),owner=bool(dev and not dev['paired']),**profile)
        if op in ('setup','login','pair'):
            ip=h.client_address[0]
            c.execute('DELETE FROM limits WHERE stamp<?',(now-120,))
            if c.execute('SELECT count(*) FROM limits WHERE ip=?',(ip,)).fetchone()[0]>=10:raise PermissionError('Wait two minutes before trying again.')
            c.execute('INSERT INTO limits VALUES(?,?)',(ip,now))
            name=str(p.get('name','')).strip()
            pw=str(p.get('password',''))
            code=str(p.get('code','')).strip()
            if op=='setup':
                if not empty or not hmac.compare_digest(digest(code),digest(setup.read_text().strip())):raise PermissionError('Check the setup code.')
                if not 1<=len(name)<=64 or not 12<=len(pw)<=256:raise ValueError('Choose a username and a password of 12–256 characters.')
                salt=secrets.token_bytes(16)
                uid=secrets.token_hex(16)
                c.execute('INSERT INTO users(id,name,salt,secret,role) VALUES(?,?,?,?,?)',(uid,name,salt,password(pw,salt),'owner'))
                setup.unlink(missing_ok=True)
            elif op=='login':
                user=c.execute('SELECT * FROM users WHERE name=?',(name,)).fetchone()
                secret=password(pw,user['salt'] if user else bytes(16))
                if not user or not hmac.compare_digest(user['secret'],secret):raise PermissionError('Check username and password.')
                uid=user['id']
            else:
                rec=c.execute('DELETE FROM codes WHERE token=? AND expires>? RETURNING user',(digest(code),now)).fetchone()
                if not rec:raise PermissionError('This code is invalid, used or expired.')
                uid=rec['user']
            c.execute('DELETE FROM limits WHERE ip=?',(ip,))
            raw=secrets.token_urlsafe(32)
            ttl=86400*(180 if op=='pair' or p.get('remember') else 1)
            c.execute('INSERT INTO devices VALUES(?,?,?,?,?,?)',(digest(raw),uid,str(p.get('label','Device'))[:64],now+ttl,now,int(op=='pair')))
            device_cookie(h,raw,ttl)
            return dict(ok=True)
        if op=='logout':
            c.execute('DELETE FROM devices WHERE id=?',(token(h),))
            device_cookie(h,'',0)
            return {}
        if not dev or dev['paired']:raise PermissionError('Sign in with your password to manage devices.')
        uid=dev['user']
        if op=='profile':
            user=c.execute('SELECT * FROM users WHERE id=?',(uid,)).fetchone()
            name=p.get('name',user['name']).strip()
            display=p.get('display',user['display']).strip()
            pw=p.get('password','')
            if not 1<=len(name)<=64 or len(display)>80 or (pw and not 12<=len(pw)<=256):
                raise ValueError('Use a username of 1–64 characters, a display name up to 80 and passwords of 12–256 characters.')
            changed=name!=user['name'] or bool(pw)
            salt,secret=user['salt'],user['secret']
            if changed:
                ip=h.client_address[0]
                c.execute('DELETE FROM limits WHERE stamp<?',(now-120,))
                if c.execute('SELECT count(*) FROM limits WHERE ip=?',(ip,)).fetchone()[0]>=10:raise PermissionError('Wait two minutes.')
                c.execute('INSERT INTO limits VALUES(?,?)',(ip,now))
                if not hmac.compare_digest(secret,password(p.get('current',''),salt)):raise PermissionError('Check your current password.')
                c.execute('DELETE FROM limits WHERE ip=?',(ip,))
                if pw:
                    salt=secrets.token_bytes(16)
                    secret=password(pw,salt)
            c.execute('BEGIN IMMEDIATE')
            c.execute('UPDATE users SET name=?,display=?,salt=?,secret=? WHERE id=?',(name,display,salt,secret,uid))
            if changed:
                c.execute('DELETE FROM devices WHERE user=? AND id<>?',(uid,dev['id']))
                c.execute('DELETE FROM codes WHERE user=?',(uid,))
            c.commit()
            return dict(name=name,display=display)
        if op=='issue':
            code=secrets.token_hex(6).upper()
            c.execute('DELETE FROM codes WHERE user=? OR expires<?',(uid,now))
            c.execute('INSERT INTO codes VALUES(?,?,?)',(digest(code),uid,now+300))
            from qrcode.image.svg import SvgPathFillImage
            image=qrcode.make(h.request_origin+'/#pair='+code,image_factory=SvgPathFillImage)
            buf=io.BytesIO();image.save(buf)
            return dict(code=code,qr=base64.b64encode(buf.getvalue()).decode())
        if op=='revoke':
            c.execute('DELETE FROM devices WHERE id=? AND user=? AND id<>?',(p.get('id'),uid,dev['id']))
        if op in ('devices','revoke'):
            return [dict(r) for r in c.execute('SELECT id,label,seen,id=? AS current FROM devices WHERE user=? AND expires>?',(dev['id'],uid,now))]
        raise ValueError('Unknown action')
