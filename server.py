import accounts,replica
"""Run locally with python server.py [path-to-notes]. Python 3.10+."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import sys,json,os,hashlib,mimetypes,tempfile
from urllib.parse import urlsplit,parse_qs
import uuid,re
import relay_api as api, relay_mcp, threading
lock=threading.RLock()
APP=Path(__file__).resolve().parent
BASE=api.BASE
ROOT=Path(sys.argv[1] if len(sys.argv)>1 else os.environ.get('RELAY_NOTES',APP/'notes')).expanduser().resolve()
ROOT.mkdir(exist_ok=True,parents=True)
def safe(name,root=ROOT):
    bits=name.split('/')
    if any(not p or p.startswith('.') or p.strip()!=p or any(c in p for c in ':\\') or any(ord(c)<32 for c in p) for p in bits):raise ValueError('Invalid path')
    f=root
    for part in bits:
        f=f/part
        if f.is_symlink() or getattr(f,'is_junction',lambda:False)():raise ValueError('Links excluded')
    if not f.resolve().is_relative_to(root) or f.suffix.lower() not in ('.md','.markdown'):raise ValueError('Invalid note')
    return f
def rev(data):return hashlib.sha256(data).hexdigest()
def scan(root=ROOT):
    result=[]
    for directory,dirs,files in os.walk(root):
        dirs[:]=[d for d in dirs if not d.startswith('.') and not (Path(directory)/d).is_symlink()]
        for name in files:
            if not name.lower().endswith(('.md','.markdown')):continue
            path=(Path(directory)/name).relative_to(root).as_posix()
            try:
                f=safe(path,root)
                if not f.is_file():continue
                data=f.read_bytes()
                result.append(dict(path=path,text=data.decode(),rev=rev(data)))
            except (ValueError,OSError):continue
    return result
def save(rows,root=ROOT):
    if not isinstance(rows,list):raise ValueError('Expected list')
    jobs={}
    for n in rows:
        f=safe(n['path'],root)
        if f in jobs or (f.exists() and not f.is_file()):raise ValueError('Duplicate or invalid note')
        expected=n['rev']
        if (rev(f.read_bytes()) if f.exists() else None)!=expected:raise ValueError('Note changed or already exists. Copy your draft and refresh.')
        jobs[f]=(n['text'].encode(),expected)
    for f,(data,expected) in jobs.items():
        f.parent.mkdir(parents=True,exist_ok=True)
        safe(f.relative_to(root).as_posix(),root)
        if expected is None:
            with f.open('xb') as out:out.write(data)
        else:
            with tempfile.NamedTemporaryFile(dir=f.parent,delete=False) as out:
                tmp=Path(out.name)
                out.write(data)
            try:
                if rev(f.read_bytes())!=expected:raise ValueError('The file changed. Copy your draft and refresh.')
                tmp.chmod(f.stat().st_mode & 0o777)
                os.replace(tmp,f)
            finally:tmp.unlink(missing_ok=True)
STATE=BASE/'.relay-workspace.json'
def workspace(state=STATE):
    if state.exists():
        data=state.read_bytes()
        return dict(**json.loads(data),revision=rev(data))
    return dict(revision=None)
def save_workspace(obj,state=STATE):
    if not isinstance(obj.get('db',{}).get('tasks'),list) or not isinstance(obj.get('todoState',{}).get('items'),list):raise ValueError('Invalid workspace')
    if workspace(state)['revision']!=obj.pop('revision'):raise ValueError('Workspace changed in another tab. Export your JSON and reload.')
    data=json.dumps(dict(db=obj['db'],todoState=obj['todoState']),ensure_ascii=False).encode()
    with tempfile.NamedTemporaryFile(dir=state.parent,delete=False) as out:
        tmp=Path(out.name)
        out.write(data)
    try:os.replace(tmp,state)
    finally:tmp.unlink(missing_ok=True)
    return rev(data)

REGISTRY=BASE/'.relay-vaults.json'
def vaults():
    return json.loads(REGISTRY.read_bytes()) if REGISTRY.exists() else []
def vault_paths(key):
    if key=='work':return STATE,ROOT
    if not re.fullmatch('[a-f0-9]{32}',key) or not any(v['id']==key and not v.get('deleted') for v in vaults()):raise ValueError('Unknown vault')
    home=BASE/'vaults'/key
    if any(path.is_symlink() for path in (home.parent,home,home/'notes',home/'.relay-workspace.json')):raise ValueError('Invalid vault path')
    return home/'.relay-workspace.json',home/'notes'
def create_vault(payload):
    if payload.get('action')=='purge':
        import shutil
        records=vaults()
        key=payload.get('id','')
        record=next((v for v in records if v['id']==key and v.get('deleted')),None)
        if not record or not re.fullmatch('[a-f0-9]{32}',key):raise ValueError('Only deleted custom vaults can be purged.')
        home=BASE/'vaults'/key
        if home.parent.is_symlink() or home.is_symlink():raise ValueError('Invalid vault path')
        if home.exists():shutil.rmtree(home)
        api.atomic(REGISTRY,json.dumps([v for v in records if v is not record]).encode())
        return {'removed':True}
    if payload.get('action')=='edit':
        records=vaults()
        record=next((r for r in records if r['id']==payload.get('id') and not r.get('deleted')),None)
        name=payload.get('name','').strip()
        features=payload.get('features')
        if not record or not 1<=len(name)<=42 or name.casefold() in ['work',*(r['name'].casefold() for r in records if r!=record)]:raise ValueError('Choose a different vault name.')
        if not isinstance(features,list) or not features or not set(features)<={'tasks','notes','todo','map'}:raise ValueError('Choose a feature.')
        record.update(name=name,features=features)
        api.atomic(REGISTRY,json.dumps(records).encode())
        return record
    if 'action' in payload:
        records=vaults()
        record=next((r for r in records if r['id']==payload.get('id')),None)
        action=payload['action']
        if not record or action not in ('delete','restore'):raise ValueError('Invalid vault action')
        if action=='delete':record['deleted']=True
        else:record.pop('deleted',None)
        api.atomic(REGISTRY,json.dumps(records).encode())
        return record
    name=payload.get('name','').strip()
    features=payload.get('features')
    existing=vaults()
    if not 1<=len(name)<=42 or name.casefold() in ['work',*(v['name'].casefold() for v in existing)]:raise ValueError('Choose a different vault name.')
    if not isinstance(features,list) or not features or not set(features)<={'tasks','notes','todo','map'}:raise ValueError('Choose a feature.')
    key=uuid.uuid4().hex
    home=BASE/'vaults'/key
    if home.parent.is_symlink():raise ValueError('Invalid vault path')
    (home/'notes').mkdir(parents=True,exist_ok=False)
    record=dict(id=key,name=name,features=features)
    api.atomic(REGISTRY,json.dumps(existing+[record]).encode())
    return record

class Handler(BaseHTTPRequestHandler):
    def reply(self,data,kind='application/json',status=200):
        self.send_response(status)
        if getattr(self,'out_cookie',None):self.send_header('Set-Cookie',self.out_cookie)
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
        self.send_header('Content-Type',kind+'; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        try:self.end_headers();self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):self.close_connection=True
    def allowed(self):
        host=self.headers.get('Host','')
        if self.command=='GET' and self.path=='/health' and host in ('localhost:8787','127.0.0.1:8787'):return True
        self.request_origin=accounts.origin(host,self.client_address[0])
        if not self.request_origin or self.headers.get('Origin',self.request_origin)!=self.request_origin:
            self.send_error(403);return False
        return True
    def ui(self,path):
        if self.headers.get('X-Relay')!='notes' or self.headers.get_content_type()!='application/json':return self.send_error(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=(128*1024*1024 if path=='/sync/push' else 65536):raise ValueError('Request size')
            payload=json.loads(self.rfile.read(size))
            if not isinstance(payload,dict):raise ValueError('Expected object')
            if path.startswith('/account/'):result=accounts.handle(self,path[9:],payload)
            elif not accounts.authorized(self):raise PermissionError('Sign in again')
            elif path=='/sync/pull':result=replica.pull(sys.modules[__name__],payload)
            elif path=='/sync/push':result=replica.push(sys.modules[__name__],payload)
            else:raise ValueError('Invalid route')
            self.reply(json.dumps(result).encode())
        except PermissionError as e:self.reply(json.dumps({'error':str(e)}).encode(),status=401)
        except (KeyError,ValueError,TypeError,AttributeError,OSError) as e:self.reply(json.dumps({'error':str(e)}).encode(),status=409)
    def agent(self,path):
        mode=api.scope(self.headers.get('Authorization',''))
        def error(code,msg):self.reply(json.dumps(dict(error=msg)).encode(),status=code)
        if not mode:return error(401,'Disabled or invalid token')
        try:
            name=path[len('/api/v1/'):]
            if self.command=='GET' and name=='tools':obj=dict(mode=mode,tools=api.available(mode))
            elif self.command=='GET' and name=='openapi.json':obj=api.spec(mode);obj['servers']=[{'url':self.request_origin}]
            elif self.command=='POST' and name in api.tools:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=4000000 or self.headers.get_content_type()!='application/json':return error(400,'Expected JSON up to 4 MB')
                obj=api.call(sys.modules[__name__],name,json.loads(self.rfile.read(size)),mode)
            else:return error(404,'Unknown endpoint')
            self.reply(json.dumps(obj).encode())
        except api.Conflict as e:error(409,str(e))
        except PermissionError:error(403,'Access denied')
        except (KeyError,ValueError,TypeError,AttributeError) as e:error(400,str(e))
        except OSError:error(500,'Storage unavailable')
    def mcp(self):
        mode=api.scope(self.headers.get('Authorization',''))
        if not mode:return self.reply(b'{"error":"Disabled or invalid token"}',status=401)
        if self.command!='POST':
            self.send_response(405); self.send_header('Allow','POST'); self.end_headers(); return
        reply=dict(jsonrpc='2.0',id=None)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=4000000 or self.headers.get_content_type()!='application/json':
                return self.reply(b'{}',status=400)
            msg=json.loads(self.rfile.read(size))
            if not isinstance(msg,dict) or msg.get('jsonrpc')!='2.0':raise ValueError()
            if 'id' not in msg:return self.reply(b'',status=202)
            reply['id']=msg['id']
            params=msg.get('params',{})
            if not isinstance(params,dict):raise ValueError()
            reply['result']=relay_mcp.dispatch(msg['method'],params,mode,api,sys.modules[__name__])
        except LookupError:reply['error']=dict(code=-32601,message='Unknown method')
        except (ValueError,TypeError):reply['error']=dict(code=-32602,message='Invalid arguments')
        except OSError:reply['error']=dict(code=-32603,message='Storage unavailable')
        self.reply(json.dumps(reply).encode())
    def do_GET(self):
        with lock:self.handle_get()
    def handle_get(self):
        if not self.allowed():return
        path=urlsplit(self.path).path
        if path=='/health':return self.reply(b'{"ok":true}')
        if path=='/mcp':return self.mcp()
        if path.startswith('/api/v1/'):return self.agent(path)
        if self.headers.get('Authorization'):return self.send_error(403)
        if path.startswith('/api/') and not accounts.authorized(self):return self.send_error(401)
        try:state,root=vault_paths(parse_qs(urlsplit(self.path).query).get('vault',['work'])[0] if path.startswith('/api/') else 'work')
        except ValueError:return self.send_error(404)
        if path=='/api/vaults':return self.reply(json.dumps(vaults()).encode())
        if path=='/api/revision':return self.reply(json.dumps({'revision':workspace(state)['revision']}).encode())
        if path=='/api/notes':return self.reply(json.dumps(scan(root),ensure_ascii=False).encode())
        name=path[1:] or 'index.html'
        if '/' in name or '\\' in name or ':' in name or name.startswith('.'):return self.send_error(404)
        f=APP/'dist'/name
        if not f.is_file() or f.is_symlink():return self.send_error(404)
        data=f.read_bytes()
        self.reply(data,{'.png':'image/png','.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.html':'text/html'}.get(f.suffix,'text/plain'))
    def do_POST(self):
        with lock:self.handle_post()
    def handle_post(self):
        if not self.allowed():return
        if self.path=='/mcp':return self.mcp()
        if self.path.startswith('/api/v1/'):return self.agent(self.path)
        if self.headers.get('Authorization'):return self.send_error(403)
        path=urlsplit(self.path).path
        if path.startswith(('/account/','/sync/')):return self.ui(path)
        if not accounts.authorized(self):return self.send_error(401)
        if path not in ('/api/vaults',) or self.headers.get('X-Relay')!='notes' or self.headers.get_content_type()!='application/json':return self.send_error(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if size<1 or size>128*1024*1024:raise ValueError('Import in batches under 128 MB.')
            payload=json.loads(self.rfile.read(size))
            if path=='/api/vaults':return self.reply(json.dumps(create_vault(payload)).encode())
            state,root=vault_paths(parse_qs(urlsplit(self.path).query).get('vault',['work'])[0])
            if path=='/api/workspace':return self.reply(json.dumps(dict(revision=save_workspace(payload,state))).encode())
            save(payload,root)
            self.reply(b'{}')
        except (ValueError,KeyError,TypeError,AttributeError,OSError) as exc:
            self.reply(str(exc).encode(),'text/plain',409)
if __name__=='__main__':
    os.umask(0o077)
    mode=api.policy(os.environ.get('RELAY_PERMISSIONS','off'))
    for directory in [BASE,ROOT]:
        if not os.access(directory,os.W_OK):sys.exit(f'Check RELAY_UID and RELAY_GID. Cannot write {directory}')
    accounts.init()
    if not mode or api.credential().get('mode')!=mode:api.configure(mode)
    print('Antlered Task ready on port 8787. Agent access:',mode)
    class RelayServer(ThreadingHTTPServer):
        def get_request(self):
            conn,addr=super().get_request()
            conn.settimeout(20)
            return conn,addr
    listener=RelayServer((os.environ.get('RELAY_BIND','127.0.0.1'),8787),Handler)
    if os.environ.get('RELAY_TLS')=='1':
        import ssl
        if accounts.url.scheme!='https':sys.exit('Set HTTPS RELAY_ORIGIN for TLS')
        ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain('/tls/fullchain.pem','/tls/privkey.pem')
        class SecureRelay(RelayServer):
            def get_request(self):
                client,address=super().get_request()
                return ctx.wrap_socket(client,server_side=True),address
        secure=SecureRelay(('0.0.0.0',8443),Handler)
        threading.Thread(target=secure.serve_forever,daemon=True).start()
    listener.serve_forever()
