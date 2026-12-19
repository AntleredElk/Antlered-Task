"""Private IPs are Host headers only. All requests stay on loopback."""
import httpx,os,sys,tempfile,subprocess,time,json
from pathlib import Path

def run(td,host,first):
    addr=host+':8787'
    env=dict(os.environ,RELAY_BIND='127.0.0.1',RELAY_ORIGIN='',RELAY_DATA=td,RELAY_NOTES=td+'/notes',RELAY_PERMISSIONS='task.read,task.edit,task.create,todo.read,todo.edit,todo.create')
    proc=subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.DEVNULL)
    try:
        c=httpx.Client(base_url='http://127.0.0.1:8787',headers={'Host':addr,'Origin':'http://'+addr,'X-Relay':'notes'},trust_env=False)
        for _ in range(80):
            try:
                if c.get('/health').is_success:break
            except httpx.ConnectError:time.sleep(.05)
        assert c.get('/health').json()['ok']
        assert c.get('/',headers={'Host':'other.invalid'}).status_code==403
        assert c.post('/account/status',headers={'Origin':'http://other.invalid'},json={}).status_code==403
        def post(path,**data):
            res=c.post('/'+path,json=data)
            assert res.status_code==200,(path,res.text[:120])
            return res.json()
        creds=dict(name='Test',password='example-test-login')
        if first:post('account/setup',code=Path(td,'owner-setup.txt').read_text(),**creds)
        else:post('account/login',**creds)
        def pull():return post('sync/pull')['changed']['work']
        if not first:
            assert pull()['data']['notes']['Bench/a.md']['text']=='ok'
            assert pull()['data']['db']['tasks'][0]['closedAt']
            return
        work=pull()
        work['data']['notes']['Bench/a.md']={'text':'ok','needs':[]}
        post('sync/push',key='work',**work)
        assert pull()['data']['notes']['Bench/a.md']['text']=='ok'
        token=json.loads(Path(td,'.relay-agent.json').read_text())['key']
        def agent(op,fail=False,**data):
            rev=c.get('/api/revision').json()['revision']
            r=c.post('/api/v1/'+op,headers={'Authorization':'Bearer '+token},json=dict(preview=False,workspace_revision=rev,**data))
            assert r.status_code==(400 if fail else 200),r.text[:180]
            return r.json()
        ref=agent('create_task',fields=dict(requester='Test',request='Samples'))['ref']
        v=agent('log_update',ref=ref,fields=dict(action='Requested'),todo='Call')['todo_ref']
        agent('log_update',ref=ref,fields=dict(action='Done',status='Completed'))
        data=pull()['data']
        stamp=data['db']['tasks'][0]['closedAt']
        assert stamp and data['todoState']['items'][0]['completedAt']
        agent('log_update',True,ref=ref,fields=dict(action='Blocked'))
        agent('edit_task',ref=ref,fields=dict(request='Sample'))
        assert pull()['data']['db']['tasks'][0]['closedAt']==stamp
        agent('update_todo',ref=v,done=False)
        assert not pull()['data']['todoState']['items'][0].get('completedAt')
    finally:proc.terminate();proc.wait()
for host in ['192.168.1.20','172.16.1.10']:
    with tempfile.TemporaryDirectory() as tmp:
        run(tmp,host,True)
        run(tmp,host,False)
        print(host,'simulated host, login, agent actions, restart passed')
