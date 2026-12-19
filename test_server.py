import os,time,subprocess,sys,tempfile,secrets,base64
from pathlib import Path
import httpx
def test():
 with tempfile.TemporaryDirectory() as td:
  proc=subprocess.Popen([sys.executable,'server.py'],env=dict(os.environ,RELAY_DATA=td,RELAY_NOTES=td+'/notes',RELAY_ORIGIN='http://127.0.0.1:8787',RELAY_PERMISSIONS='task.read'),stdout=subprocess.DEVNULL)
  try:
   def client():return httpx.Client(base_url='http://127.0.0.1:8787',trust_env=False,headers={'X-Relay':'notes'})
   a,b=client(),client()
   for _ in range(100):
    if (Path(td)/'owner-setup.txt').exists():break
    time.sleep(.05)
   time.sleep(.1)
   def post(path,obj={},c=a):return c.post('/'+path,json=obj).raise_for_status().json()
   assert a.post('/sync/pull',json={}).status_code==401
   assert a.get('/api/notes').status_code==401
   assert post('account/status')['setup']
   creds=dict(name='Owner',password=secrets.token_urlsafe())
   post('account/setup',dict(**creds,code=(Path(td)/'owner-setup.txt').read_text()))
   print('authentication ok')
   qr=post('account/issue')
   assert b'<svg' in base64.b64decode(qr['qr'])
   post('account/pair',dict(code=qr['code']),b)
   assert b.post('/account/issue',json={}).status_code==401
   assert b.post('/account/pair',json=dict(code=qr['code'])).status_code==401
   v=post('api/vaults',dict(name='Private',features=['todo','notes']))
   original=post('sync/pull')['changed']
   assert set(original)=={'work',v['id']}
   w=original['work'];w['data']['notes']['a/b.md']=dict(text='abc',needs=[dict(customer='Meridian',topic='pads')])
   w['data']['todoState']['items']=[dict(id='1',text='call',done=False,children=[])]
   post('sync/push',dict(key='work',**w),b)
   assert a.post('/sync/push',json=dict(key='work',**w)).status_code==409
   assert (Path(td)/'notes/a/b.md').read_text()=='abc'
   assert post('sync/pull')['changed']['work']['data']==w['data']
   (Path(td)/'notes/a/b.md').write_text('changed')
   assert post('sync/pull',{},b)['changed']['work']['data']['notes']['a/b.md']['text']=='changed'
   print('vaults, disk edits, metadata, stale revisions ok')
   rec=next(i for i in post('account/devices') if not i['current'])
   post('account/revoke',dict(id=rec['id']))
   assert b.post('/sync/pull',json={}).status_code==401
   assert a.get('/api/v1/tools').status_code==401
   post('account/logout')
   assert a.get('/api/notes').status_code==401
   post('account/login',creds)
   print('pairing, replay, revocation, logout, login ok')
   post('account/pair',dict(code=post('account/issue')['code']),b)
   assert b.post('/account/profile',json={'display':'Unauthorised'}).status_code==401
   post('account/profile',{'display':'Alex Morgan'})
   assert post('account/status')['display']=='Alex Morgan'
   assert a.post('/account/profile',json=dict(name='new',current='bad')).status_code==401
   new=dict(name='new',password=secrets.token_urlsafe())
   post('account/profile',dict(**new,current=creds['password']))
   assert b.post('/sync/pull',json={}).status_code==401
   post('account/logout')
   assert a.post('/account/login',json=dict(name='new',password=creds['password'])).status_code==401
   post('account/login',new)
   assert post('sync/pull')['changed']['work']['data']['notes']['a/b.md']['text']=='changed'
   print('profile, credential rotation, device revocation and data retention ok')
  finally:proc.terminate();proc.wait()
if __name__=='__main__':test()
