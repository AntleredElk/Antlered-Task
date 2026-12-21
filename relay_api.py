"""Shared tool descriptors and operations for the local Relay API."""
import json,uuid,re,os,tempfile,hashlib,hmac,secrets
from datetime import datetime,timezone,date
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

BASE=Path(os.environ.get('RELAY_DATA',Path(__file__).resolve().parent))
AUTH=BASE/'.relay-agent.json'
def atomic(path,data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        tmp=Path(f.name)
        f.write(data)
    try:os.replace(tmp,path)
    finally:tmp.unlink(missing_ok=True)

def credential():
    if not AUTH.exists():return {}
    return json.loads(AUTH.read_bytes())
KINDS=('task','todo','note')
ALL=[k+'.'+v for k in KINDS for v in ('read','create','edit')]
def policy(raw):
    if raw.strip()=='off':return []
    grants=sorted(set(x.strip() for x in raw.split(',')))
    if not set(grants)<=set(ALL):raise ValueError('Invalid RELAY_PERMISSIONS')
    for kind in KINDS:
        if any(g.startswith(kind+'.') for g in grants) and kind+'.read' not in grants:
            raise ValueError('Also grant '+kind+'.read to change this record type')
    return grants

def configure(mode):
    if not mode:AUTH.unlink(missing_ok=True)
    else:atomic(AUTH,json.dumps(dict(mode=mode,key=secrets.token_urlsafe(40))).encode())
def scope(header):
    c=credential()
    if c.get('mode') and isinstance(c['mode'],list) and hmac.compare_digest(header.encode(),('Bearer '+c['key']).encode()):return c['mode']
    return None

def string(desc='',**kw):return dict(type='string',description=desc,**kw)
def choice(*a):return dict(type='string',enum=list(a))
def obj(props,required=()):return dict(type='object',properties=props,required=list(required),additionalProperties=False)
flag=dict(type='boolean')
key=string('Stable reference from search: task:ID, todo:ID or note:folder/file.md',minLength=1)
rev=string('Current workspace_revision returned by a read. Reread after a conflict.',minLength=1)
title=string(minLength=1,maxLength=1000)
fields={k:string(maxLength=30000) for k in ['requester','customer','supplier','request','action','next']}
fields.update(status=choice('To do','Waiting','On hold','Completed','Cancelled'),rf=choice('None','Opportunity','Quote','PO'),urgent=flag,samples=flag,parts=dict(type='array',items=title,maxItems=200))
tools={}
def register(name,description,properties,required=(),write=False):
    tools[name]=dict(name=name,description=description,inputSchema=obj(properties,required),annotations=dict(readOnlyHint=not write,destructiveHint=False,openWorldHint=False))
register('summary','Counts for tasks, waiting, urgent, outstanding samples, pending RepFabric and open to-dos. Read first.',{})
register('search','Search tasks, history, nested to-dos, tags and Markdown. Returns references and snippets. Archive included unless open_only.',dict(query=string(),kind=choice('task','todo','note','all'),open_only=flag,waiting=flag,urgent=flag,samples=flag,rf_pending=flag,min_inactive_days=dict(type='integer',minimum=0),offset=dict(type='integer',minimum=0),limit=dict(type='integer',minimum=1,maximum=100)))
register('get','Read one record with linked references and tags. Markdown includes file revision. Use offset for long notes or task history.',dict(ref=key,offset=dict(type='integer',minimum=0)),['ref'])
def write(name,desc,props,required):
    register(name,desc+' Only on user request. Use preview=true to check without saving.',dict(workspace_revision=rev,preview=flag,**props),['workspace_revision',*required],True)
write('create_task','Create a customer request. One supplier per request. Optional link to a source record.',dict(fields=obj(fields,['requester','request']),link_to=key),['fields'])
write('edit_task','Correct a task or flags without changing its activity date or creating a history entry.',dict(ref=key,fields=obj(fields)),['ref','fields'])
write('log_update','Record real progress with a history snapshot, activity date and RepFabric pending status. Completes the designated next-step to-do with todo.edit. Optional todo creates the replacement step.',dict(ref=key,fields=obj(fields,['action']),todo=title),['ref','fields'])
write('create_todo','Create an item or sub-item. Optional link_to attaches a source record without changing it.',dict(text=title,parent=key,link_to=key),['text'])
write('update_todo','Rename or check an item. Parent completion applies to children. For a synced note checkbox use Relay UI to complete.',dict(ref=key,text=title,done=flag),['ref'])
write('create_note','Create a new UTF-8 Markdown file. Never overwrites.',dict(path=title,text=string(maxLength=500000)),['path','text'])
write('append_note','Append Markdown. Requires the note_revision from get. Existing text stays intact.',dict(ref=key,note_revision=title,text=string(minLength=1,maxLength=500000)),['ref','note_revision','text'])
write('link','Connect two existing records, or add a company or tag to one. Linking never changes checkbox state.',dict(ref=key,other=key,tag=title),['ref'])
NEEDS={'create_task':'task.create','edit_task':'task.edit','log_update':'task.edit',
       'create_todo':'todo.create','update_todo':'todo.edit',
       'create_note':'note.create','append_note':'note.edit'}
def available(mode):
    def enabled(name):
        if name=='link':return any(g.endswith('.edit') for g in mode)
        return name not in NEEDS or NEEDS[name] in mode
    return [t for t in tools.values() if enabled(t['name'])]
def spec(mode):
    paths={}
    for t in available(mode):
        paths['/api/v1/'+t['name']]={'post':dict(operationId=t['name'],summary=t['description'],requestBody={'required':True,'content':{'application/json':{'schema':t['inputSchema']}}},responses={'200':{'description':'Result and workspace_revision'},'409':{'description':'Stale version, reread before trying again'}})}
    return {'openapi':'3.1.0','info':{'title':'Antlered Task','version':'1.0.0'},'servers':[{'url':'http://127.0.0.1:8787'}],'components':{'securitySchemes':{'bearer':{'type':'http','scheme':'bearer'}}},'security':[{'bearer':[]}],'paths':paths}
def validate(value,schema,label='arguments'):
    expected={'object':dict,'string':str,'integer':int,'boolean':bool,'array':list}[schema['type']]
    if type(value)!=expected:raise ValueError('Invalid type for '+label)
    if expected==dict:
        for k in schema['required']:
            if k not in value:raise ValueError('Missing '+k)
        for k,v in value.items():
            if k not in schema['properties']:raise ValueError('Unknown field '+k)
            validate(v,schema['properties'][k],k)
    if expected==list:
        if len(value)>schema['maxItems']:raise ValueError('Too many entries')
        for v in value:validate(v,schema['items'],label)
    if expected==str:
        if len(value.strip())<schema.get('minLength',0) or len(value)>schema.get('maxLength',1000000) or ('enum' in schema and value not in schema['enum']):raise ValueError('Invalid '+label)
    if expected==int and not schema['minimum']<=value<=schema.get('maximum',10**9):raise ValueError('Out of range '+label)

def walk(items):
    for t in items:
        yield t
        yield from walk(t['children'])
def now():return datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
def uid():return str(uuid.uuid4())
def elapsed_days(start, today, weekdays):
    count=max(0,(today-start).days)
    if not weekdays:return count
    weeks,rest=divmod(count,7)
    return weeks*5+sum((start.weekday()+j)%7<5 for j in range(1,rest+1))

def stats(t,weekdays=True):
    stamp=t['updated'] or t['opened']
    try:tz=ZoneInfo('America/Toronto')
    except ZoneInfoNotFoundError:tz=timezone.utc
    start=date.fromisoformat(stamp) if len(stamp)==10 else datetime.fromisoformat(stamp).astimezone(tz).date()
    return dict(inactive_days=elapsed_days(start,datetime.now(tz).date(),weekdays),rf_pending=t['rf']!='None' and (not t['confirmed'] or t['updated']>t['confirmed']))
def backup(server,state,note=None):
    directory=server.BASE/'.relay-backups'
    directory.mkdir(mode=0o700,exist_ok=True)
    data=dict(workspace=state,note=note)
    atomic(directory/(datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S-%f')+'.json'),json.dumps(data,ensure_ascii=False).encode())
    for old in sorted(directory.glob('????????-??????-??????.json'))[:-30]:old.unlink(missing_ok=True)

class Conflict(ValueError):pass
def call(server,name,args,mode):
    if name not in tools or tools[name] not in available(mode):raise PermissionError('Tool unavailable in this mode')
    validate(args,tools[name]['inputSchema'])
    def permitted(ref,verb='read'):
        return ref.partition(':')[0]+'.'+verb in mode
    def require(ref,verb='read'):
        if not permitted(ref,verb):raise PermissionError('Missing '+verb+' permission')
    if 'ref' in args:require(args['ref'],'edit' if name=='link' else 'read')
    for field in ('link_to','other','parent'):
        if field in args:require(args[field],'edit')
    if name=='log_update' and 'todo' in args and 'todo.create' not in mode:raise PermissionError()
    if name=='search' and args.get('kind','all')!='all':require(args['kind'])
    state=server.workspace()
    if not state.get('db'):raise ValueError('Open Relay and save or import your workspace first.')
    revision=state['revision']
    writing=not tools[name]['annotations']['readOnlyHint']
    if writing and args['workspace_revision']!=revision:raise Conflict('Workspace changed. Read again before writing.')
    db=state['db']; items=state['todoState']['items']
    graph=db.setdefault('connections',dict(edges=[],labels={}))
    hidden={'note:'+path for entry in db.get('bookTrash',[]) for path in entry.get('paths',[])}
    records={'task:'+t['id']:t for t in db['tasks']}
    records.update({'todo:'+t['id']:t for t in walk(items)})
    def resolve(ref,kind=None):
        require(ref)
        if ref in hidden:raise ValueError('Note is in Trash')
        if kind and not ref.startswith(kind+':'):raise ValueError('Expected '+kind+' reference')
        if ref.startswith('note:') and ref not in records:
            p=server.safe(ref[5:])
            if not p.is_file():raise ValueError('Note not found')
            content=p.read_bytes()
            records[ref]=dict(path=ref[5:],text=content.decode(),rev=server.rev(content))
        if ref not in records:raise ValueError('Unknown reference')
        return records[ref]
    def links(ref):return [e[1] if e[0]==ref else e[0] for e in graph['edges'] if ref in e and all(permitted(k) and k not in hidden for k in e)]
    def attach(a,b):
        resolve(b)
        if a==b:raise ValueError('Cannot self-link')
        if b not in links(a):graph['edges'].append([a,b])
    def result(**kw):return dict(workspace_revision=revision,**kw)
    def active(t):return t['status'] not in ('Completed','Cancelled')
    if name=='summary':
        counts={}
        if 'task.read' in mode:
            tasks=[t for t in db['tasks'] if active(t)]
            counts.update(open_tasks=len(tasks),waiting=sum(t['status']=='Waiting' for t in tasks),urgent=sum(t['urgent'] for t in tasks),samples=sum(t['samples'] for t in tasks),rf_pending=sum(stats(t)['rf_pending'] for t in db['tasks']))
        if 'todo.read' in mode:counts.update(open_top_level_todos=sum(not t['done'] for t in items))
        return result(permissions=mode,**counts)
    ref=args.get('ref','')
    off=args.get('offset',0)
    if name=='get':
        data=resolve(ref).copy()
        if ref.startswith('todo:') and 'note.read' not in mode:
            data=json.loads(json.dumps(data))
            for entry in walk([data]):entry.pop('source',None)
        if ref.startswith('task:') and name!='link':
            step=graph.get('steps',{}).get(ref)
            if step and step in links(ref):data['next_todo_ref']=step
            data.update(stats(data,db.get('weekdaysOnly',True)));data['history_total']=len(data['history']);data['history']=data['history'][off:off+20]
        elif ref.startswith('note:'):
            data['note_revision']=data.pop('rev');data['total_characters']=len(data['text']);data['text']=data['text'][off:off+20000]
        return result(ref=ref,record=data,links=links(ref),tags=graph['labels'].get(ref,[]))
    if name=='search':
        kind=args.get('kind','all');q=args.get('query','').casefold().strip()
        if 'note.read' in mode and kind in ('note','all'):records.update({'note:'+n['path']:n for n in server.scan() if 'note:'+n['path'] not in hidden})
        hits=[]
        for k,t in records.items():
            typ=k.split(':')[0]
            if not permitted(k) or kind not in ('all',typ):continue
            if args.get('open_only') and ((typ=='task' and not active(t)) or (typ=='todo' and t['done'])):continue
            if typ!='task' and (any(args.get(x) for x in ('waiting','urgent','samples','rf_pending')) or 'min_inactive_days' in args):continue
            row=dict(ref=k,tags=graph['labels'].get(k,[]))
            if typ=='task':
                row.update(stats(t,db.get('weekdaysOnly',True)))
                if (args.get('waiting') and t['status']!='Waiting') or row['inactive_days']<args.get('min_inactive_days',0) or (args.get('rf_pending') and not row['rf_pending']) or any(args.get(x) and not t[x] for x in ('urgent','samples')):continue
                row.update(closedAt=t.get('closedAt'))
                row.update({x:t[x] for x in ('requester','supplier','request','status','next','samples','urgent')})
            elif typ=='todo':row.update(text=t['text'],done=t['done'],completedAt=t.get('completedAt'))
            else:row.update(path=t['path'])
            content=' '.join(str(v) for v in [*([t['text']] if typ=='todo' else t.values()),*row['tags']])
            pos=content.casefold().find(q)
            if pos<0:continue
            if q or typ=='note':row['snippet']=content[max(0,pos-50):pos+150]
            hits.append(row)
        return result(total=len(hits),items=hits[off:off+args.get('limit',25)])
    preview=args.get('preview',False)
    changes=args.get('fields',{});stamp=now()
    def add_todo(text,parent=None):
        target=resolve(parent,'todo')['children'] if parent else items
        t=dict(id=uid(),text=text,done=False,closed=False,children=[])
        k='todo:'+t['id'];records[k]=t;target.append(t)
        return k
    def reconcile(prior):
        for sub in reversed(list(walk(items))):
            if sub['children']:sub['done']=all(c['done'] for c in sub['children'])
            if sub['done'] and not prior.get(sub['id']):sub['completedAt']=stamp
            if not sub['done']:sub.pop('completedAt',None)
            if sub.get('source') and prior.get(sub['id'])!=sub['done']:raise ValueError('Use Relay to complete a synced Markdown checkbox.')
    extra={}
    if name=='create_task':
        t=dict(id=uid(),supplier='',customer='',action='',next='',parts=[],samples=False,urgent=False,status='To do',rf='None',opened=stamp,updated=stamp,confirmed='',history=[])
        t.update(changes);ref='task:'+t['id'];records[ref]=t;db['tasks'].append(t)
        if 'link_to' in args:attach(ref,args['link_to'])
    elif name in ('log_update','edit_task'):
        t=resolve(ref,'task')
        was_active=active(t)
        if not active(t) and (name=='log_update' or changes.get('status',t['status']) not in ('Completed','Cancelled')):
            raise ValueError('Reopen the task in Antlered Task first.')
        if not changes or (name=='log_update' and not changes['action'].strip()):raise ValueError('Provide a meaningful change')
        if name=='log_update':
            steps=graph.setdefault('steps',{})
            step=steps.get(ref)
            if step and step in records and step.startswith('todo:') and any(ref in e and step in e for e in graph['edges']):
                if not records[step]['done']:
                    require(step,'edit')
                    prior={v['id']:v['done'] for v in walk(items)}
                    for sub in walk([records[step]]):sub['done']=True
                    reconcile(prior)
                    extra['completed_todo_ref']=step
            steps.pop(ref,None)
            t['history'].append({k:v for k,v in t.items() if k not in ('history','comments')})
            t['updated']=stamp
            if 'todo' in args:
                extra['todo_ref']=add_todo(args['todo']);attach(ref,extra['todo_ref']);steps[ref]=extra['todo_ref']
        if changes.get('rf',t['rf'])!=t['rf']:t['confirmed']=''
        t.update(changes)
    elif name in ('create_todo','update_todo'):
        prior={t['id']:t['done'] for t in walk(items)}
        if name=='create_todo':
            ref=add_todo(args['text'],args.get('parent'))
            if 'link_to' in args:attach(ref,args['link_to'])
        else:
            t=resolve(ref,'todo')
            if 'text' not in args and 'done' not in args:raise ValueError('Specify done or text')
            if 'text' in args:t['text']=args['text']
            if 'done' in args:
                for sub in walk([t]):sub['done']=args['done']
        reconcile(prior)
    elif name=='link':
        resolve(ref)
        if not ('other' in args or 'tag' in args):raise ValueError('Specify other or tag')
        if 'other' in args:attach(ref,args['other'])
        if 'tag' in args:
            tags=graph['labels'].setdefault(ref,[])
            if args['tag'] not in tags:tags.append(args['tag'])
    elif name in ('create_note','append_note'):
        old=None
        if name=='create_note':
            if server.safe(args['path']).exists():raise Conflict('File already exists')
            ref='note:'+args['path'];n=dict(path=args['path'],text=args['text'],rev=None)
        else:
            old=resolve(ref,'note')
            if old['rev']!=args['note_revision']:raise Conflict('Note changed. Read again.')
            nl='\r\n' if '\r\n' in old['text'] else '\n'
            n={**old,'text':old['text']+nl+args['text'].replace('\r\n','\n').replace('\n',nl)}
        if not preview:
            backup(server,server.workspace(),old);server.save([n])
        return result(ref=ref,preview=preview,characters=len(n['text']),note_revision=None if preview else server.rev(n['text'].encode()))
    if ref.startswith('task:') and name!='link':
        if not active(t) and (name=='create_task' or ('status' in changes and was_active)):t['closedAt']=stamp
        if not t['requester'].strip() or not t['request'].strip():raise ValueError('Requester and request are required')
        if not active(t) and (name=='create_task' or was_active) and any(k.startswith('todo:') and k in records and not records[k]['done'] for edge in graph['edges'] if ref in edge for k in edge):raise ValueError('Open linked items remain. Review closure in Relay.')
    if not preview:
        backup(server,server.workspace())
        db.setdefault('agentActivity',[]).append(dict(at=stamp,operation=name,ref=ref))
        db['agentActivity']=db['agentActivity'][-200:]
        revision=server.save_workspace(state)
    return result(ref=ref,preview=preview,links=links(ref),tags=graph['labels'].get(ref,[]),changes=changes or {k:v for k,v in args.items() if k not in ('workspace_revision','preview')},**extra)
