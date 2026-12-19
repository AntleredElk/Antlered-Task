"""Revision checked synchronization. Server lock serializes UI and Hermes changes."""
import json,hashlib,re
from relay_api import atomic

def snapshot(s,key):
    state,root=s.vault_paths(key)
    data=s.workspace(state)
    data.pop('revision')
    data.setdefault('db',{'tasks':[],'columns':['requester','supplier','request','action','next','status','idle'],'sort':'default','saved':[],'dark':False,'width':{}})
    data.setdefault('todoState',{'items':[],'expanded':False})
    tags=data.pop('db').copy()
    data['db']=tags
    meta=tags.pop('noteAnnotations',{})
    data['notes']={n['path']:{'text':n['text'],'needs':meta.get(n['path'],[])} for n in s.scan(root)}
    revision=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()
    return dict(data=data,rev=revision)
def pull(s,p):
    records=s.vaults()
    result={}
    for key in ['work']+[v['id'] for v in records if not v.get('deleted')]:
        current=snapshot(s,key)
        if current['rev']!=p.get('known',{}).get(key):result[key]=current
    return dict(vaults=records,changed=result)
def push(s,p):
    key=p['key']
    state,root=s.vault_paths(key)
    before=snapshot(s,key)
    if p['rev']!=before['rev']:raise ValueError('Concurrent update')
    obj=p['data']
    if not isinstance(obj['db']['tasks'],list) or not isinstance(obj['todoState']['items'],list):raise ValueError('Bad workspace')
    notes=obj['notes']
    if not before['data']['notes'].keys()<=notes.keys():raise ValueError('Remove notes through the notebook trash.')
    meta={};jobs=[]
    for path,item in notes.items():
        s.safe(path,root)
        old=before['data']['notes'].get(path)
        if old is None or old['text']!=item['text']:
            jobs.append(dict(path=path,text=item['text'],rev=s.rev(old['text'].encode()) if old else None))
        if item.get('needs'):meta[path]=item['needs']
    workspace=s.workspace(state)
    if meta:obj['db']['noteAnnotations']=meta
    s.save(jobs,root)
    s.save_workspace(dict(db=obj['db'],todoState=obj['todoState'],revision=workspace['revision']),state)
    return snapshot(s,key)
