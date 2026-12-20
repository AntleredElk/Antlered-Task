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
    original=before['data']['notes']
    moves={m['from']:m['to'] for m in obj['db'].get('noteMoves',[])}
    purge=set(p.get('purge',[]))
    deleting=[]
    retired=[]
    for old in original.keys()-notes.keys():
        if old in purge:
            deleting.append((s.safe(old,root),original[old]['text'].encode()))
            continue
        target=moves.get(old)
        if target not in notes:raise ValueError('Missing destination for moved note')
        retired.append((s.safe(old,root),original[old]['text'].encode()))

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
    for path,raw in deleting:
        if path.read_bytes()!=raw:raise ValueError('Note changed while deleting. Review changes.')
        path.unlink()
        folder=path.parent
        while folder!=root and folder.is_relative_to(root):
            try:folder.rmdir()
            except OSError:break
            folder=folder.parent
    # Keep a recovery copy before retiring an old path. Never overwrite a
    # newer external edit. Both paths survive if the external file changed.
    for path,raw in retired:
        if path.read_bytes()!=raw:continue
        recovery=state.parent/'.note-recovery'
        recovery.mkdir(mode=0o700,exist_ok=True)
        if recovery.is_symlink():raise ValueError('Invalid recovery path')
        atomic(recovery/hashlib.sha256(raw).hexdigest(),raw)
        if path.read_bytes()==raw:path.unlink()
    return snapshot(s,key)
