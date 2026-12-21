const $=s=>document.getElementById(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),icons={
trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
tasks:'M9 5h12M9 12h12M9 19h12M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19l1.5 1.5L6 17',
archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
moon:'M20 15A9 9 0 019 3a9 9 0 1011 12Z',sun:'M16 12a4 4 0 11-8 0 4 4 0 018 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
gear:'M10 3h4l.6 2.4 2 .9L19 5l2 3-1.5 2v4l1.5 2-2 3-2.4-1.3-2 .9L14 21h-4l-.6-2.4-2-.9L5 19l-2-3 1.5-2v-4L3 8l2-3 2.4 1.3 2-.9ZM15 12a3 3 0 11-6 0 3 3 0 016 0',
search:'M18 10a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0M16 16l5 5',
filter:'M3 5h18M6 12h12M10 19h4',sort:'M7 20V4L3 8M17 4v16l4-4',view:'M3 4h18v16H3zM9 4v16M15 4v16',clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v5l3 2',circle:'M21 12a9 9 0 11-18 0 9 9 0 0118 0',pause:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M10 9v6m4-6v6',check:'M4 12l5 5L20 6',pkg:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5',close:'M6 6l12 12M6 18L18 6',more:'M4 12h.5m7.3 0h.5m7.3 0h.5',undo:'M8 5l-5 5 5 5M3 10h12a6 6 0 010 12',down:'M12 4v16l-6-6m6 6 6-6'}
const i=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k=='more'?3.5:1.8)+'"><path d="'+icons[k]+'"/></svg>'
const names={requester:'Requester',supplier:'Supplier',request:'Request',action:'Action taken',next:'Next steps',status:'Status',idle:'Inactive',parts:'Part numbers',opened:'Opened',updated:'Last update',age:'Age',rf:'RepFabric'},cols=Object.keys(names),base=cols.slice(0,7),statuses=['To do','Waiting','On hold','Completed','Cancelled'],rfTypes=['None','Opportunity','Quote','PO'],defaults={tasks:inWork?seed:[],columns:base,width:{},sort:'default',saved:[],dark:false},key='relay.selection.v1'+vaultSuffix
let db=window.initialRelay?.db||JSON.parse(localStorage.getItem(key)||'null')||structuredClone(defaults),archive=false,filter={},previous,timer
const all=()=>db.tasks,task=id=>all().find(t=>t.id===id),date=()=>new Date().toISOString(),day=s=>s.length==10?s:new Date(s).toLocaleDateString('sv-SE',{timeZone:'America/Toronto'}),age=s=>Math.max(0,(Date.parse(day(date()))-Date.parse(day(s)))/86400000),stamp=s=>s?(s.length==10?s:new Date(s).toLocaleString('en-CA',{timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short'})):'No update',pending=t=>t.rf!='None'&&(!t.confirmed||t.updated>t.confirmed),closed=t=>statuses.slice(3).includes(t.status),idle=t=>inactiveDays(day(t.updated||t.opened),day(date()),weekdaysOn())
function notify(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3000)}
function save(msg){queueWorkspace();render();if(msg)notify(msg)}
function checkpoint(){return structuredClone({tasks:db.tasks,connections:graph(),items:todoState.items,rfUndo:db.rfUndo,rfTypesUndo:db.rfTypesUndo})}
function relationState(){return JSON.stringify([graph(),todoState.items])}
function before(snapshot=checkpoint()){replicaApp.stampChecks?.();previous=snapshot;previous.after=relationState()}
async function undo(){
 if(!previous)return
 if(previous.after!==relationState()){notify('Links or to-dos have changed since this action.');return}
 const oldIds=new Set(previous.tasks.map(t=>t.id)),affected=db.tasks.filter(t=>!oldIds.has(t.id))
 if(affected.length>1&&!await relayDialog({title:'Undo import?',message:'Remove '+affected.length+' added tasks?',accept:'Undo import',danger:true}))return
 const prior=new Map(todos().map(v=>[v.id,v.done])),items=todoState.items
 todoState.items=previous.items
 try{await pushChecks(prior)}catch(e){todoState.items=items;await relayNotice('Couldn’t undo the change',e.message);return}
 db.rfUndo=previous.rfUndo;db.rfTypesUndo=previous.rfTypesUndo;db.tasks=previous.tasks;db.connections=previous.connections;previous=null;removed=null;adding=null
 saveTodos();save('Last change undone')
}
function dark(){setLocalMode(!localMode());render()}
let todoOpen=false,notesOpen=false;async function page(v){if($('atlas')){leaveMap();if(!notesOpen&&!todoOpen&&archive===v){render();return}}if(!enabled("tasks"))return;if(todoOpen)leaveTodo();if(notesOpen&&!await leaveNotes())return;archive=v;filter={};$('q').value='';render()}
function button(k,label,fn,cls='plain'){return '<button class="'+cls+'" title="'+label+'" aria-label="'+label+'" onclick="'+fn+'">'+i(k)+'</button>'}
function pill(s){return '<span class="pill '+s+'">'+i(({Waiting:'clock','On hold':'pause','To do':'circle',Completed:'check',Cancelled:'close'})[s])+' '+s+'</span>'}
function badge(t){return t.rf=='None'?'':' <button class="rf '+(pending(t)?'':'ok')+'" title="'+t.rf+(pending(t)?' · Review pending':' · Confirmed')+'" onclick="event.stopPropagation();rfPanel(\''+t.id+'\')">RF'+(pending(t)?' •':' ✓')+'</button>'}
function cell(t,k){
if(k=='requester'){let n=t.requester,h=[161,216,272,20,195,328,232,145][[...n].reduce((s,c)=>s+c.charCodeAt(),0)%8];return '<div class=org title="'+esc([t.requester,t.customer].filter(Boolean).join(' / '))+'"><span class=tile style="background:hsl('+h+' 55% 92%);color:hsl('+h+' 50% 33%)">'+esc((n.split(/[ -]+/).length>1?n.split(/[ -]+/).map(a=>a[0]).join(''):n).slice(0,2).toUpperCase())+'</span><div><b>'+esc(n)+'</b>'+badge(t)+(t.customer?'<br><small>'+esc(t.customer)+'</small>':'')+'</div></div>'}
if(k=='status')return pill(t.status)
if(archive&&k==='idle')return esc(completionTime(t.closedAt))
if(k=='idle')return '<span title="'+(t.updated?'Last update '+stamp(t.updated):'Since opening · no updates')+'" class="days '+(t.status=='On hold'?'mut':idle(t)>=3?'old':'')+'">'+idle(t)+'d</span>'
if(k=='age')return age(t.opened)+'d'
if(k=='updated')return stamp(t.updated)
return '<div class=clip title="'+esc(k=='parts'?t.parts.join(', '):t[k])+'">'+(k=='request'&&!archive&&t.samples?'<span title="Samples outstanding" class=pkg>'+i('pkg')+'</span> ':'')+esc(k=='parts'?t.parts.join(', '):t[k]||'—')+'</div>'}
function value(t,k){return k=='idle'?idle(t):k=='age'?age(t.opened):String(t[k])}
let inlineDraft=null;let visibleTasks=[],archiveSort='default'
const currentSort=()=>archive?archiveSort:db.sort
function setSort(v){if(archive){archiveSort=v;render()}else{db.sort=v;save()}}
function completionTime(s){
 if(!s||!Number.isFinite(Date.parse(s)))return '—'
 return s.length===10?s:new Date(s).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
}
function byTime(a,b,dir){
 if(!a||!b)return Number(!!b)-Number(!!a)
 return (Date.parse(a)-Date.parse(b))*(dir==='asc'?1:-1)
}
function render(){
 const editor=$('box').querySelector('td textarea')
 if(editor?.isConnected&&editor.changed){inlineDraft={id:editor.ownerId,k:editor.field,value:editor.value}}

names.idle=archive?'Closed':'Inactive'
document.body.classList.toggle('dark',localMode());document.body.classList.toggle('roomy',rowDensity()==='Comfortable');document.body.dataset.density=rowDensity()
$('nav').innerHTML=['Tasks','Archive'].map((a,j)=>'<button class="'+(!todoOpen&&!notesOpen&&archive==!!j?'on':'')+'" onclick="page('+!!j+')">'+i(j?'archive':'tasks')+a+'</button>').join('') + '<button class="'+(notesOpen?'on':'')+'" onclick="openNotes()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h5"/></svg>Notes</button><button class="'+(todoOpen?'on':'')+'" onclick="openTodo()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/></svg>To-do</button>'
vaultHeader()
$('actions').innerHTML=(previous&&!todoOpen?button('undo',previous.tasks.length<db.tasks.length?'Undo addition of '+(db.tasks.length-previous.tasks.length)+' task(s)':'Undo last task change','undo()'):'')+button(localMode()?'sun':'moon','Switch theme','dark()')+button('gear','Settings and data','settings()')
$('heading').textContent=archive?'Archive':'Active tasks'
let f=Object.values(filter).filter(Boolean).length,query=$('q').value.trim().toLowerCase()
$('buttons').innerHTML=(f?'<button onclick="filter={};render()">Clear ×</button>':'')+['Filter','Sort','View'].map((a,j)=>'<button onclick="'+['filters','sorting','view'][j]+'()">'+i(a.toLowerCase())+a+(j==0&&f?' ('+f+')':'')+'</button>').join('')
let rows=all().filter(t=>closed(t)==archive&&['status','supplier','requester','urgent','samples'].every(k=>!filter[k]||filter[k]==t[k])&&(!filter.pending||pending(t))&&(!query||[t,...t.history].some(r=>[r.customer,...(r.comments||[]).map(p=>p.text),...cols.map(k=>r[k])].join(' ').toLowerCase().includes(query))))
let [k,dir]=currentSort().split(':')
rows.sort((a,b)=>archive&&(k==='default'||k==='idle')?byTime(a.closedAt,b.closedAt,dir):k=='default'?b.urgent-a.urgent||idle(b)-idle(a):(dir=='asc'?1:-1)*String(value(a,k)).localeCompare(String(value(b,k)),undefined,{numeric:true,sensitivity:'base'}))
visibleTasks=rows
$('count').textContent=rows.length
let c=archive&&!db.columns.includes('idle')?[...db.columns,'idle']:db.columns,w=c.map(a=>a==='status'?Math.max(132,db.width.status||0):archive&&a==='idle'?(db.width.closedAt||172):db.width[a]||[130,90,200,210,210,88,72][cols.indexOf(a)]||145)
$('box').innerHTML='<table style="min-width:'+(w.reduce((a,b)=>a+b,0)+37)+'px"><colgroup>'+w.map(n=>'<col style="width:'+n+'px">').join('')+'<col style="width:37px"></colgroup><thead><tr>'+c.map((a,j)=>'<th onclick="order(\''+a+'\')">'+names[a]+((k==a||k=='default'&&a=='idle')?(dir=='asc'?' ↑':i('down')):'')+'<span class=grip onpointerdown="resize(event,'+j+')" onclick="event.stopPropagation()"></span></th>').join('')+'<th></th></tr></thead><tbody>'+rows.map(t=>'<tr data-task-id="'+t.id+'" tabindex="0" class="'+(!archive&&t.urgent?'urgent':'')+'" onclick="edit(\''+t.id+'\')" onkeydown="if(event.key===\'Enter\'&&event.target===this)this.click()">'+c.map(a=>'<td data-field="'+a+'">'+cell(t,a)+'</td>').join('')+'<td style="padding:0">'+button('more','Task actions',"event.stopPropagation();menu('"+t.id+"')")+'</td></tr>').join('')+'</tbody></table>'+(rows.length?'':'<p style="text-align:center;padding:30px">No matching tasks</p>')
$('box').querySelectorAll('th:not(:last-child)').forEach((th,j)=>{
let active=k===c[j]||k==='default'&&c[j]==='idle'
th.dataset.field=c[j];th.tabIndex=0;th.title='Sort by '+names[c[j]]
th.setAttribute('aria-sort',active?(dir==='asc'?'ascending':'descending'):'none')
th.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();order(c[j]);$('box').querySelectorAll('th')[j].focus()}}
})
window.workflow?.table()
window.renderArchive?.()
 if(!notesOpen&&!todoOpen&&enabled('tasks')&&visibleTasks.length&&!$('box').classList.contains('doneArchive')){
  const b=document.createElement('button');b.title='Select tasks';b.setAttribute('aria-label',b.title);b.innerHTML=i('check')+' Select';b.onclick=selectTasks;$('buttons').append(b)
 }
if(inlineDraft){
 const {id,k,value}=inlineDraft
 const cell=[...$('box').querySelectorAll('td[data-field]')].find(c=>c.dataset.field===k&&c.parentElement.dataset.taskId===id)
 if(cell){
  inlineDraft=null
  cell.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))
  if(cell.firstChild?.tagName==='TEXTAREA'){cell.firstChild.value=value;cell.firstChild.changed=true}
 }else notify('Inline draft kept · return to its row to save')
}
}
function resize(e,j){e.preventDefault();let start=e.clientX,w=e.target.parentElement.offsetWidth;document.onpointermove=m=>{db.width[archive&&(!db.columns[j]||db.columns[j]==='idle')?'closedAt':db.columns[j]]=Math.max(92,w+m.clientX-start);render()};document.onpointerup=()=>{document.onpointermove=null;document.onpointerup=null;save()}}
function order(k){setSort(k+':'+(currentSort()==k+':asc'?'desc':'asc'))}
const closeDlg=()=>$('dlg').close()
async function cancelPanel(){
 if(pendingComment()&&!await dropDraft())return
 if($('dlg').dataset.changed==='yes'&&!await discardTask())return
 closeDlg()
}
$('dlg').oncancel=e=>{e.preventDefault();cancelPanel()}
function show(title,html,small=true){let d=$('dlg');d.dataset.changed='no';d.oninput=null;d.className=small?'compact':'';d.innerHTML='<div class="row top"><h2 class=grow>'+esc(title)+'</h2>'+button('close','Close','cancelPanel()')+'</div>'+html;if(!d.open)d.showModal();d.scrollTop=0}
const select=(k,title,options,val)=>'<label>'+title+'<select id="'+k+'">'+options.map(o=>'<option '+(o===val?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select></label>',check=(k,label,val)=>'<label><input id="'+k+'" type=checkbox '+(val?'checked':'')+'> '+label+'</label>',unique=k=>[...new Set(all().map(t=>t[k]).filter(Boolean))].sort()
function filters(){show('Filter tasks',select('status','Status',['',...statuses.slice(archive?3:0,archive?5:3)],filter.status)+['requester','supplier'].map(k=>select(k,names[k],['',...unique(k)],filter[k])).join('')+check('urgent','Urgent',filter.urgent)+check('samples','Samples outstanding',filter.samples)+check('pending','RF pending',filter.pending)+'<div class=row><button class=primary onclick="apply()">Apply filters</button><button onclick="apply(true)">Save filter</button></div>'+db.saved.map((s,j)=>s.filter.status&&closed(s.filter)!==archive?'':'<div class=row><button class=grow onclick="filter=db.saved['+j+'].filter;render();closeDlg()">'+esc(s.name)+'</button>'+button('close','Remove','db.saved.splice('+j+',1);save();filters()')+'</div>').join(''))}
async function apply(store){const selected={};for(let k of ['status','requester','supplier','urgent','samples','pending'])selected[k]=$(k).type=='checkbox'?$(k).checked:$(k).value;if(store){const name=await relayDialog({title:'Save filter',field:'Filter name',accept:'Save filter',icon:'filter'});if(!name)return
 const match=db.saved.find(x=>x.name.toLowerCase()===name.toLowerCase())
 if(match){
  if(!await relayDialog({title:'Replace saved filter?',detail:name,message:'The current settings will replace this filter.',icon:'filter',accept:'Replace'}))return
  match.filter=selected
 }else db.saved.push({name,filter:selected})}
 filter=selected;closeDlg();save()}
function sorting(){
let [field,direction]=currentSort().split(':')
let options=['default',...cols]
show('Sort tasks','<label>Sort by<select id=sortField>'+options.map(k=>'<option value="'+k+'" '+(field===k?'selected':'')+'>'+ (names[k]||(archive?'Newest closure first':'Urgent first, then longest inactive'))+'</option>').join('')+'</select></label><label id=directionLabel>Order<select id=sortDirection></select></label><div class=row><button onclick="setSort(defaults.sort);closeDlg()">Reset to default</button><div class=grow></div><button class=primary id=applySort>Apply sort</button></div>')
function directions(){
let k=$('sortField').value,dates=['opened','updated'].includes(k)||(archive&&k==='idle'),numbers=['idle','age'].includes(k)
$('directionLabel').hidden=k=='default'
$('directionLabel').style.display=k=='default'?'none':'block'
let labels=dates?['Oldest first','Newest first']:numbers?['Shortest first','Longest first']:['A–Z','Z–A']
$('sortDirection').innerHTML='<option value=asc>'+labels[0]+'</option><option value=desc>'+labels[1]+'</option>'
$('sortDirection').value=k===field&&direction?direction:dates||numbers?'desc':'asc'
}
directions();$('sortField').onchange=directions
$('applySort').onclick=()=>{let k=$('sortField').value;setSort(k=='default'?k:k+':'+$('sortDirection').value);closeDlg()}
}
function rowDensity(){
 return ['Compact','Standard','Comfortable'].includes(db.density)?db.density:db.roomy?'Comfortable':'Standard'
}
function view(){
 const panel=$('dlg'),scroll=panel.open?panel.scrollTop:0
 const order=[...db.columns,...cols.filter(k=>!db.columns.includes(k))]
 show('Table view','<div id="columnSettings"></div><div class="row foot"><button id="resetCols">Reset columns</button><div class="grow"></div><button class="primary" onclick="closeDlg()">Done</button></div>')
 const host=$('columnSettings')
 const space=document.createElement('label')
 space.textContent='Row density'
 const density=document.createElement('select')
 density.id='density'
 for(const [name,lines] of [['Compact',1],['Standard',2],['Comfortable',4]]){
  const option=document.createElement('option')
  option.value=name;option.textContent=name+' · '+lines+(lines===1?' line':' lines')
  density.append(option)
 }
 density.value=rowDensity()
 density.onchange=()=>{db.density=density.value;db.roomy=db.density==='Comfortable';save()}
 space.append(density)
 host.append(space);window.workflow?.view(host)
 for(const k of order){
  if(!cols.includes(k))continue
  const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input')
  const j=db.columns.indexOf(k)
  row.className='row';label.className='grow';input.type='checkbox'
  input.checked=j>=0||archive&&k==='idle'
  input.disabled=(archive&&k==='idle')||(j>=0&&db.columns.length===1)
  input.onchange=()=>toggleCol(k)
  label.append(input,' '+names[k]);row.append(label)
  if(j>=0)for(const delta of [-1,1]){
   const b=actionButton(delta===1?'↓':'↑',()=>move(delta===1?j+1:j),'plain')
   b.setAttribute('aria-label','Move '+names[k]+(delta===1?' down':' up'))
   b.disabled=j+delta<0||j+delta>=db.columns.length
   row.append(b)
  }
  host.append(row)
 }
 $('resetCols').onclick=()=>{db.columns=[...base];db.width={};db.density="Standard";db.roomy=false;save();view()}
 panel.scrollTop=scroll
}
function move(j){let c=db.columns;c.splice(j-1,0,...c.splice(j,1));save();view()}
function toggleCol(k){let c=db.columns;if(!c.includes(k))c.push(k);else if(c.length>1)c.splice(c.indexOf(k),1);save();view()}
function recordClosure(t,status,at){(t.lifecycle??=[]).push({status,at})}
const snap=({history,comments,lifecycle,...fields})=>structuredClone(fields)
function weekdaysOn(){return db.weekdaysOnly??(typeof inWork==='undefined'||inWork)}
function inactiveDays(from,to,business){
 const n=Math.max(0,(Date.parse(to)-Date.parse(from))/86400000)
 if(!business)return n
 const first=new Date(from).getUTCDay()
 let total=Math.floor(n/7)*5
 for(let j=1;j<=n%7;j++)if(![0,6].includes((first+j)%7))total++
 return total
}
function taskDates(t,id){
 const today=day(date())
 const field=(key,label,at)=>'<label>'+label+'<input type="date" id="'+key+'" max="'+today+'" value="'+esc(at?day(at):'')+'"></label>'
 return '<details id="dateOptions"><summary>Dates</summary><div class="grid">'+
 field('openedOn','Created',id?t.opened:today)+
 (id?field('updatedOn','Last update',t.updated):'')+
 (id&&!closed(t)?field('logOn','New log entry',today):'')+
 field('closedOn','Closed',id?t.closedAt:today)+'</div><small id="dateIssue" role="alert"></small></details>'
}
function datePlan(t,id,changes,log){
 const now=date(),today=day(now)
 function read(key,original){
  const el=$(key)
  if(!el)return original
  if(el.value===el.defaultValue&&!el.validity.badInput)return original
  if(!el.value||el.value>today||!el.validity.valid)throw Error('Choose a valid date up to today.')
  return el.value
 }
 const opened=read('openedOn',id?t.opened:now)
 const original=id?read('updatedOn',t.updated):opened
 const updated=id&&log?read('logOn',now):original
 const end=closed(changes)?read('closedOn',id&&closed(t)?t.closedAt:now):null
 const changed=key=>$(key)&&$(key).value!==$(key).defaultValue
 if(log&&id&&changed('updatedOn'))throw Error('Use Save edit to correct the last update, or New log entry to backdate a new update.')
 if(!log&&changed('logOn'))throw Error('Use Log update for a new entry, or reset the new entry date.')
 const initial=id&&!closed(t)&&!t.history.length&&t.opened===t.updated&&!changed('updatedOn')&&changed('openedOn')
 const prior=initial?opened:original
 const current=log&&id?updated:prior
 const back=id&&log&&day(current)<day(prior||opened)
 // Do not lock older imports with inconsistent timestamps. Validate dates being changed.
 const datesChanged=changed('openedOn')||changed('updatedOn')
 if(datesChanged&&[prior,...t.history.map(r=>r.updated)].some(v=>v&&day(v)<day(opened)))throw Error('Created must be on or before the first activity.')
 if(log&&day(current)<day(opened))throw Error('New log entry cannot precede creation.')
 if(changed('updatedOn')&&t.history.length&&day(prior||opened)<day(t.history.at(-1).updated||opened))throw Error('Last update cannot precede the previous entry.')
 if(end&&(datesChanged||changed('closedOn')||!closed(t))&&day(end)<day(current||opened))throw Error('Closed cannot precede the last update.')
 if(back&&(closed(changes)||$('alsoTodo').checked))throw Error('An older history entry cannot close a task or create a next step.')
 return {opened,prior,current,end,back}
}
function edit(id,duplicate=false,origin=null){
let t=task(id)||{requester:'',supplier:'',customer:'',request:'',action:'',next:'',status:'To do',parts:[],rf:'None',history:[]}
if(duplicate){id=null;t={...t,history:[],action:'',next:'',status:'To do',urgent:false,samples:false,rf:'None'}}
if(origin)Object.assign(t,{request:origin.request,requester:origin.requester,supplier:origin.supplier,next:origin.action?cleanLabel(origin.action.label):''})
let orgs=[...new Set(['requester','supplier','customer'].flatMap(unique))],field=(k,label,list=false)=>'<label>'+label+'<input id="'+k+'" value="'+esc(t[k])+'"></label>',area=k=>'<label>'+names[k]+'<textarea id="'+k+'">'+esc(t[k])+'</textarea></label>'
show(id?t.requester+' · '+t.supplier:duplicate?'Duplicate task':'New task',
(id?'<small>Opened '+stamp(t.opened)+' &nbsp; · &nbsp; '+(t.updated?'Updated '+stamp(t.updated):'No updates')+'</small> '+badge(t):'')+taskDates(t,id)+
'<div class=grid>'+field('requester','Requester',true)+field('supplier','Supplier',true)+field('customer','End customer (optional)',true)+select('status','Status',statuses,t.status)+'</div>'+['request','action','next'].map(area).join('')+
'<label>Part numbers<input id=parts placeholder="Paste numbers separated by spaces or commas" value="'+esc(t.parts.join(', '))+'"></label><div id=tags class="row wrap"></div><div class="grid flagGrid">'+select('rf','RepFabric',rfTypes,t.rf)+'<div class=flagChoices><small>Flags</small>'+check('urgent','Urgent',t.urgent)+check('samples','Samples outstanding',t.samples)+'</div></div>'+
(id?'<details id="posts" class="taskSection"><summary>Comments (<span id="postCount"></span>)</summary><div class="postEntry"><textarea rows="1" aria-label="Comment" id="postText" placeholder="Write a comment…"></textarea><button id="postStop" hidden>Cancel</button><button class="primary" title="Ctrl or ⌘ + Enter" id="postSave">Post</button></div><div id="postList"></div></details><details class="taskSection" id="taskHistory"><summary>Activity history ('+(t.history.length+1)+')</summary>'+(t.lifecycle||[]).slice().reverse().map(v=>'<p><small>'+esc(stamp(v.at))+' · '+esc(v.status==='To do'?'Reopened':v.status)+'</small></p>').join('')+[t,...t.history.slice().reverse()].map((r,j)=>'<details '+(!j?'open':'')+'><summary>'+stamp(r.updated||r.opened)+(j?'':' · Current')+' &nbsp; '+pill(r.status)+'</summary><p>'+esc([r.requester,r.supplier,r.customer,r.request].filter(Boolean).join(' · '))+'</p><p><b>Action taken</b>  '+esc(r.action||'—')+'</p><p><b>Next steps</b>  '+esc(r.next||'—')+'</p><small>'+esc([...r.parts,r.urgent?'Urgent':'',r.samples?'Samples outstanding':'',r.rf!='None'?'RF '+r.rf:''].filter(Boolean).join(' · '))+'</small></details>').join('')+(t.history.length?'<button class="danger plain" id=rollback>Delete latest update</button>':'')+'</details>':'')+
'<div class="row foot"><button class=plain onclick="cancelPanel()">Cancel</button><div class=grow></div>'+(id?'<button id=correct title="Keep the current date and history">Save edit</button>':'')+'<button id=update class=primary>'+(id?'Log update':'Create task')+'</button></div>',false)
function syncEnd(){ $('closedOn').parentElement.hidden=!statuses.slice(3).includes($('status').value) }
$('status').addEventListener('change',syncEnd);syncEnd()
taskLinks(id?t:{},origin)
if(id)taskComments(t)
if(id&&closed(t)){
 $('alsoTodo').parentElement.hidden=true
 $('status').disabled=true
 $('rollback')?.remove()
 $('update').hidden=true
 $('correct').className='primary'
 $('update').insertAdjacentHTML('beforebegin','<label class="reopen"><input type="checkbox" role="switch" id="reopen"> Reopen</label>')
 $('reopen').onchange=()=>{
  $('status').value=$('reopen').checked?'To do':t.status
  syncEnd();$('correct').textContent=$('reopen').checked?'Reopen task':'Save edit'
 }
}
const former=id&&db.rfTypesUndo?.[id]
if(former&&former.to===t.rf&&rfTypes.includes(former.from)){
 const back=actionButton('Restore RF · '+former.from,()=>{
  $('rf').value=former.from;$('dlg').dataset.changed='yes'
  back.textContent='Save edit to restore';back.disabled=true
 },'plain rfBack')
 $('rf').after(back)
 $('rf').onchange=()=>{back.disabled=false;back.textContent='Restore RF · '+former.from}
}
let parts=()=>[...new Set($('parts').value.split(/[\s,;]+/).filter(Boolean))]
function tags(){$('tags').replaceChildren();for(let p of parts()){let b=document.createElement('button');b.textContent=p;b.title='Copy part number';b.onclick=async()=>{try{await navigator.clipboard.writeText(p)}catch{
 const input=$('parts'),at=input.value.indexOf(p);input.focus();input.setSelectionRange(at,at+p.length);notify('Part selected · use Copy or Ctrl/Cmd+C');return
 }b.textContent='Copied';setTimeout(()=>b.textContent=p,900)};$('tags').append(b);let x=document.createElement('button');x.className='plain';x.textContent='×';x.onclick=()=>{$('parts').value=parts().filter(a=>a!==p).join(', ');tags()};$('tags').append(x)}}
$('parts').oninput=tags;$('parts').onpaste=e=>{e.preventDefault();$('parts').setRangeText(e.clipboardData.getData('text').replace(/\s+/g,', '));tags()};tags()
if($('rollback'))$('rollback').onclick=async()=>{
 if(pendingComment()&&!await dropDraft())return
 const follow=stepFor(t),decision=await relayDialog({title:'Delete latest update?',detail:t.requester+' · '+t.request,icon:'undo',danger:true,message:'Restore the previous task fields. Completed to-dos stay checked.'+(follow?' Keep the follow-up linked as an ordinary to-do, or detach it. Its text stays in To-do.':''),alternate:follow?'Delete & detach':null,accept:'Delete update'})
 if(!decision)return
 before();if(decision==='alternate')disconnect(T(t),D(follow));delete t.closedAt;Object.assign(t,t.history.pop());setStep(t,null);closeDlg();save('Update removed')
}
async function commit(log){
 if(pendingComment()){$('posts').open=true;$('postText').focus();notify('Post or clear your comment first');return}
let changes={parts:parts(),urgent:$('urgent').checked,samples:$('samples').checked}
for(let k of ['requester','supplier','customer','request','action','next','rf','status']){let v=$(k).value.trim();if(!v&&['requester','request'].includes(k)){$(k).focus();return}changes[k]=['requester','supplier','customer'].includes(k)?orgs.find(a=>a.toLowerCase()==v.toLowerCase())||v:v}
if($('alsoTodo').checked&&!changes.next){$('next').focus();return}
if($('alsoTodo').checked&&closed(changes)){await relayNotice('This task still has a new step','Uncheck “Add next step to To-do” before closing this task.');return}
if($('dlg').inert)return
let plan
try{plan=datePlan(t,id,changes,log)}catch(e){$('dateOptions').open=true;$('dateIssue').textContent=e.message;$('dateIssue').scrollIntoView({block:'nearest'});return}
const snapshot=checkpoint()
if(plan.back){
 if(!await relayDialog({title:'Add earlier activity?',message:'This entry goes into history. The current task and linked to-do will stay in place.',accept:'Add to history'}))return
 before(snapshot)
 t.opened=plan.opened;t.updated=plan.prior
 t.history.push({...snap(t),...changes,updated:plan.current})
 t.history.forEach(r=>r.opened=t.opened)
 t.history.sort((a,b)=>day(a.updated||a.opened).localeCompare(day(b.updated||b.opened)))
 closeDlg();save('Earlier activity added');return
}
$('dlg').inert=true
try{
 if(id&&!await finishSteps(t,changes,log))return
}finally{$('dlg').inert=false}
let now=plan.end||plan.current||date()
if(id){
 t.opened=plan.opened;t.updated=plan.prior
 t.history.forEach(r=>r.opened=t.opened)
 if(closed(t)&&closed(changes)&&plan.end!==t.closedAt){
  const entry=t.lifecycle?.findLast(v=>v.at===t.closedAt)
  if(entry)entry.at=plan.end
  t.closedAt=plan.end
 }
}
if(!id){t={history:[],id:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""),opened:plan.opened,updated:plan.current,confirmed:''};all().push(t)}
else if(log){t.history.push(snap(t));t.updated=plan.current}
if(t.rf!==changes.rf){
 const restored=former&&former.to===t.rf&&former.from===changes.rf&&typeof former.confirmed==='string'
 if(id)(db.rfTypesUndo??={})[id]={from:t.rf,to:changes.rf,confirmed:t.confirmed}
 t.confirmed=restored?former.confirmed:''
 if(db.rfUndo)delete db.rfUndo[t.id]
}
if(id&&closed(changes)!==closed(t))recordClosure(t,changes.status,now)
if(closed(changes)&&!closed(t)){t.closedAt=now}
if(!closed(changes))delete t.closedAt
Object.assign(t,changes);afterTask(t,origin);before(snapshot);closeDlg();if(notesOpen){updateNoteTools();bindReader()}if(!id){archive=closed(t);filter={};$('q').value=''}save(!id?'Task created':log?'Update logged':'Edit saved')
}
$('update').onclick=()=>commit(true);if(id)$('correct').onclick=()=>commit(false)
}
async function trashTask(t){
 if(inlineDraft?.id===t?.id||$('box').querySelector('textarea')?.changed)return notify('Finish your inline edit first');if(!t||!await relayDialog({title:'Move task to trash?',detail:t.request,message:'Linked notes and to-dos stay in place. Restore from Settings → Trash.',accept:'Move to trash',danger:true}))return
 previous=null
 removeTask(t)
 closeDlg();save('Moved to trash')
}
function detachKeys(keys){
 const gone=k=>keys.has(k)
 const g=graph()
 g.edges=g.edges.filter(e=>!e.some(gone))
 for(const k of keys)delete g.labels[k]
 for(const [k,v] of Object.entries(g.steps||{}))if(gone(k)||gone(v))delete g.steps[k]
 if(db.mapEdges)db.mapEdges=db.mapEdges.filter(e=>!gone(e.a)&&!gone(e.b))
 for(const e of db.taskTrash||[]){e.edges=e.edges.filter(k=>!gone(k));if(gone(e.step))delete e.step}
 const clean=v=>{if(v.source&&gone(v.source.note))delete v.source}
 for(const v of todos())clean(v)
 for(const e of db.todoTrash||[]){
  walkItems([e.t],clean);e.edges=e.edges.filter(pair=>!pair.some(gone))
  for(const k of keys)delete e.steps[k]
 }
}
function removeTask(t){
 const key=T(t),edges=adjacent(key),step=graph().steps?.[key]
 ;(db.taskTrash??=[]).push({id:t.id,task:t,edges,step,at:date()})
 for(const other of edges)disconnect(key,other)
 db.tasks=all().filter(v=>v!==t)
}
function selectTasks(){
 show('Move tasks to trash','<p>Choose from the current view. Linked notes and to-dos stay in place.</p><div class="row wrap"><button id="pickAll">Select all</button><button id="lastBatch">Latest import</button></div><div id="batchList"></div><button class="primary" id="batchTrash">Move to trash</button>')
 const rows=visibleTasks.slice(),batch=all().filter(t=>t.importBatch).map(t=>t.importBatch).sort().at(-1)
 const m=new Map()
 for(const t of rows){
  const label=document.createElement('label'),c=document.createElement('input')
  c.type='checkbox';label.append(c,document.createTextNode(' '+t.requester+' · '+t.request));$('batchList').append(label);m.set(t,c)
 }
 $('lastBatch').hidden=!batch||!rows.some(t=>t.importBatch===batch)
 $('pickAll').onclick=()=>{for(const c of m.values())c.checked=true}
 $('lastBatch').onclick=()=>{for(const [t,c] of m)c.checked=t.importBatch===batch}
 $('batchTrash').onclick=async()=>{
  const list=rows.filter(t=>m.get(t).checked)
  if(!list.length||!await relayDialog({title:'Move '+list.length+' tasks to trash?',message:'Restore them from Settings → Trash.',accept:'Move to trash',danger:true}))return
  previous=null;list.forEach(removeTask);closeDlg();save('Moved to trash')
 }
}
function trashList(){
 if(dirty||busy||editing||inlineDraft||$('box').querySelector('textarea')?.changed)return relayNotice('Finish editing','Save or close your draft before managing Trash.')
 show('Trash','<p class="mut" id="trashScope"></p><div id="bin"></div><div class="row wrap"><button id="purgeChecked">Delete selected</button><button id="emptyTrash" class="danger">Empty Trash</button></div><div id="vaultTrash"></div>')
 $('trashScope').textContent=vault.name+' · Deleted items'
 const box=$('bin'),entries=[]
 function add(kind,title,entry,restore){
  const row=document.createElement('div'),c=document.createElement('input'),name=document.createElement('label'),actions=document.createElement('div')
  row.className='binRow';c.type='checkbox';c.setAttribute('aria-label','Select '+title)
  name.append(c,document.createTextNode(' '+title))
  const meta=document.createElement('small');meta.textContent=kind+(entry.at?' · '+stamp(entry.at):'')
  const item={entry,title,kind,c};entries.push(item)
  actions.append(actionButton(kind==='Task'?'Restore task':kind==='To-do'?'Restore to-do':'Restore notes',restore,'plain'),actionButton('Delete permanently',()=>purge([item]),'plain danger'))
  c.onchange=()=>$('purgeChecked').disabled=!entries.some(x=>x.c.checked)
  row.append(name,meta,actions);box.append(row)
 }
 async function refresh(msg){
  previous=null;removed=null;bookOptions();save(msg)
  if(todoOpen)drawTodos()
  if(notesOpen)await reloadNotes()
  await $('atlas')?.refreshData?.();trashList()
 }
 for(const e of db.taskTrash||[])add('Task',e.task.requester+' · '+e.task.request,e,async()=>{
  const t=e.task
  if(task(t.id))return notify('Task already exists')
  db.tasks.push(t)
  for(const other of e.edges)if(other.startsWith('note:')||other.startsWith('demo:')||getTodo(other)||getTask(other))connect(T(t),other)
  if(e.step&&getTodo(e.step))setStep(t,getTodo(e.step))
  db.taskTrash=db.taskTrash.filter(x=>x!==e);await refresh('Task restored')
 })
 for(const e of db.todoTrash||[])add('To-do',e.t.text,e,()=>{restoreTodo(e);trashList()})
 for(const e of db.bookTrash||[])add(e.single?'Note':'Notebook',e.name+(e.single?'':' · '+e.paths.length+' notes'),e,async()=>{
  restoreBook(e);await refresh('Notes restored')
 })
 async function purge(list){
  if(!list.length)return
  const count=list.reduce((n,x)=>n+(x.entry.paths?.length||0),0)
  if(!await relayDialog({title:'Delete permanently?',detail:list.length===1?list[0].title:list.length+' items in '+vault.name,
   message:(count?'This removes '+count+' Markdown file(s) from live storage. ':'')+'Nested items are included. This cannot be undone. Existing backups stay unchanged.',danger:true,accept:'Delete permanently'}))return
  const keys=new Set(),paths=new Set()
  for(const {entry:e,kind} of list){
   if(kind==='Task'){
    keys.add(T(e.task));delete db.rfUndo?.[e.id];delete db.rfTypesUndo?.[e.id]
   }else if(kind==='To-do')walkItems([e.t],t=>keys.add(D(t)))
   else for(const path of e.paths){paths.add(path);keys.add(N(path,false));delete initialRelay.notes[path]}
  }
  const victims=new Set(list.map(x=>x.entry))
  for(const k of ['taskTrash','todoTrash','bookTrash'])if(db[k])db[k]=db[k].filter(x=>!victims.has(x))
  if(paths.size){
   if(db.noteMoves)db.noteMoves=db.noteMoves.filter(m=>{if(!paths.has(m.to))return true;paths.add(m.from);return false})
   replicaApp.retire([...paths])
  }
  detachKeys(keys);await refresh('Deleted from this device')
 }
 if(!entries.length)box.textContent='Trash is empty'
 $('emptyTrash').disabled=!entries.length;$('purgeChecked').disabled=true
 $('emptyTrash').onclick=()=>purge(entries)
 $('purgeChecked').onclick=()=>purge(entries.filter(x=>x.c.checked))
 const deleted=vaultRecords().filter(x=>x.deleted)
 if(deleted.length){
  const title=document.createElement('h3');title.textContent='Deleted vaults · separate from Empty Trash';$('vaultTrash').append(title)
  for(const v of deleted){
   const row=document.createElement('div');row.className='binRow';row.textContent=v.name
   row.append(actionButton('Restore',()=>changeVault(v,false)),actionButton('Delete permanently',()=>purgeVault(v),'plain danger'))
   $('vaultTrash').append(row)
  }
 }
}
function menu(id){let t=task(id);show(t.requester,'<div class=menu>'+['Open task',closed(t)?'':'Duplicate task',closed(t)?'':t.urgent?'Clear urgency':'Mark urgent',closed(t)?'':t.samples?'Clear samples':'Mark samples outstanding',closed(t)?'Reopen task':'Complete task','Move to trash'].map((s,j)=>!s?'':'<button onclick="act(\''+id+'\','+j+')">'+s+'</button>').join('')+'</div>')}
async function act(id,j){if(j===5)return trashTask(task(id));if(j<2)return edit(id,j==1);let t=task(id),snapshot=checkpoint();if(j==4&&!closed(t)&&!await finishSteps(t,{...t,status:'Completed'},false))return;before(snapshot);if(j==2)t.urgent=!t.urgent;if(j==3)t.samples=!t.samples;if(j==4){t.history.push(snap(t));t.updated=date();t.status=closed(t)?'To do':'Completed';recordClosure(t,t.status,t.updated);if(closed(t)){t.closedAt=t.updated}else delete t.closedAt}closeDlg();save('Task saved')}
async function rfPanel(id){
 const t=task(id)
 if(!t||t.rf==='None')return
 if($('dlg').open&&$('dlg').dataset.changed==='yes'&&!await discardTask())return
 const list=[...t.history,t].filter(r=>r.rf===t.rf&&(!t.confirmed||r.updated>t.confirmed))
 const prior=db.rfUndo?.[id]
 const canUndo=prior&&prior.rf===t.rf&&prior.at===t.confirmed&&typeof prior.from==='string'
 const comments=list.filter(r=>r.action||r.next).map(r=>[stamp(r.updated||r.opened),r.action,r.next?'Next steps: '+r.next:''].filter(Boolean).join('\n')).join('\n\n')
 show('RepFabric · '+t.rf,
  '<p class="rfContext">'+esc(t.requester+' · '+t.request)+'</p>'+
  (t.confirmed?'<div class="rfState"><span>'+i('check')+' Last confirmed '+esc(stamp(t.confirmed))+'</span><button id=undoRF class=plain>'+i('undo')+(canUndo?'Undo confirmation':'Mark pending')+'</button></div>':'')+
  (list.length?'<label>Pending activity · private comments excluded<textarea id=comment>'+esc(comments)+'</textarea></label>':'')+
  '<div class="row wrap rfActions"><button id=returnTask class=plain>Open task</button>'+
  (list.length?'<button id=copy>Copy comments</button><button class=primary id=confirmRF>Mark RF updated</button>':'')+'</div>')
 $('returnTask').onclick=()=>edit(id)
 if(t.confirmed)$('undoRF').onclick=async()=>{
  if(!canUndo&&!await relayDialog({title:'Mark RF pending?',icon:'undo',message:'The earlier confirmation date isn’t available. All comments for this RF type will be pending again. Nothing changes in RepFabric.',accept:'Mark pending'}))return
  before();t.confirmed=canUndo?prior.from:''
  if(db.rfUndo)delete db.rfUndo[id]
  save();rfPanel(id)
 }
 if(!list.length)return
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('comment').value);$('copy').textContent='Copied'}
  catch{$('comment').select();$('copy').textContent='Press Ctrl+C'}
 }
 $('confirmRF').onclick=()=>{
  before()
  const at=date()
  ;(db.rfUndo??={})[id]={rf:t.rf,at,from:t.confirmed}
  t.confirmed=at;closeDlg();save('RF marked updated')
 }
}
function settings(){show('Settings and data','<label>Inactivity in this vault<select id="idleMode" onchange="db.weekdaysOnly=this.value===&quot;weekdays&quot;;save()"><option value="weekdays" '+(weekdaysOn()?'selected':'')+'>Business days (Mon–Fri)</option><option value="calendar" '+(!weekdaysOn()?'selected':'')+'>Calendar days</option></select></label><div class=row><button onclick="closeDlg();workflow.search()">Search vault · Ctrl + K</button><label class=row><input type=checkbox onchange="workflow.resume(this.checked)" '+(window.workflow?.resumes()?'checked':'')+'> Resume last view</label></div><div class="row"><button onclick="customize()">Appearance</button><button onclick="vaultMenu()">Vaults</button><button onclick="closeDlg();replicaApp.devices()">Server &amp; sync</button></div><p><button onclick="trashList()">Trash</button> <button onclick="resetTabOrder()">Reset tab order</button></p><p>Vault JSON includes tasks, to-dos, notes, highlights, trash and links. Keep this file private.</p><div class="row wrap"><button onclick="download(false)">Export JSON</button>'+(enabled('tasks')?'<button onclick="exportTasks()">Export tasks</button>':'')+'</div><label>Restore Antlered Task JSON<input type=file accept=".json" id=file></label><button onclick="restore()">Restore backup</button><p><small>Dates use Montréal time. Save edit keeps the activity date. Log update records a new snapshot.</small></p>')}
function download(){saveBlob(new Blob([JSON.stringify({...db,todoBackup:todoState,vaultNotes:initialRelay.notes},null,2)],{type:'application/json'}),'Antlered Task-backup-'+day(date())+'.json')}
async function restore(){try{let b=JSON.parse(await $('file').files[0].text());if(!Array.isArray(b.columns)||!b.columns.length||!b.tasks.every(t=>/^[\da-f-]+$/.test(t.id)&&typeof t.id=='string'&&Array.isArray(t.history)&&[t,...t.history].every(r=>statuses.includes(r.status)&&rfTypes.includes(r.rf)&&Array.isArray(r.parts)&&typeof r.requester=='string'&&typeof r.opened=='string'&&typeof r.updated=='string'&&[r.updated,r.opened,r.confirmed].every(x=>typeof x=='string'&&(!x||/^\d{4}-\d\d-\d\d(T[0-9:.]+Z)?$/.test(x)))))||!b.columns.every(k=>cols.includes(k))||!Object.values(b.width).every(Number.isFinite)||typeof b.sort!='string'||!Array.isArray(b.saved))throw Error();if(b.todoBackup){
 function valid(items){return Array.isArray(items)&&items.every(v=>typeof v.text==='string'&&typeof v.id==='string'&&valid(v.children))}
 if(!valid(b.todoBackup.items))throw Error()
}
if(b.connections&&(!Array.isArray(b.connections.edges)||!b.connections.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(x=>typeof x==='string'))||!b.connections.labels||!Object.values(b.connections.labels).every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))))throw Error()
if(b.vaultNotes){
 if(!b.todoBackup||typeof b.vaultNotes!=='object'||Array.isArray(b.vaultNotes))throw Error()
 for(const [path,n] of Object.entries(b.vaultNotes)){
  if(!validPath(path)||typeof n.text!=='string'||!Array.isArray(n.needs))throw Error()
 }
 if(Object.keys(initialRelay.notes).some(path=>!Object.hasOwn(b.vaultNotes,path)))return relayNotice('Use an empty vault','This vault contains other notes. Restore into a new vault to keep them safe.')
}
if(queued||writing||dirty||writeFailed||inlineDraft||$('box').querySelector('textarea')?.changed)return relayNotice('Finish saving first','Close the draft or export the current workspace before restoring.')
if(await relayDialog({title:'Restore backup?',icon:'undo',danger:true,accept:'Restore backup',message:b.vaultNotes?'Replace the contents of this vault including notes and links? Export the current vault first.':b.todoBackup?'Replace tasks, to-dos, links and preferences? Notes stay separate.':'Replace tasks and preferences? Existing links and to-dos will be kept.'})){
 await replicaApp.checkpointRestore()
 if(b.vaultNotes){Object.assign(initialRelay.notes,b.vaultNotes);delete b.vaultNotes}
 if(b.todoBackup){todoState=b.todoBackup;removed=null;delete b.todoBackup;saveTodos()}else b.connections??=db.connections
 db=b;previous=null;closeDlg();bookOptions();if(notesOpen)await reloadNotes();if(todoOpen)drawTodos();$('atlas')?.refreshData?.();save('Restored')}}catch{await relayNotice('Couldn’t restore backup','Choose a valid Antlered Task JSON backup.')}}
$('q').oninput=render;$('search').insertAdjacentHTML('afterbegin',i('search'))
document.onkeydown=e=>{if(!$('atlas')&&!notesOpen&&!todoOpen&&e.key=='/'&&!document.querySelector('dialog[open]')&&document.activeElement.tagName!='INPUT'){e.preventDefault();$('q').focus()}}
$('box').addEventListener('click',e=>{let cell=e.target.closest('td[data-field]');if(e.target.tagName=='TEXTAREA')return;if(!cell||e.target.closest('button,textarea')||!['action','request','next'].includes(cell.dataset.field))return;e.stopPropagation();if(e.detail==1)cell.timer=setTimeout(()=>cell.parentElement.click(),300);else clearTimeout(cell.timer)},true)
$('box').ondblclick=e=>{let c=e.target.closest('td[data-field]');if(e.target.closest('textarea,button')||!c||!['action','request','next'].includes(c.dataset.field))return;clearTimeout(c.timer);if(inlineDraft||$('box').querySelector('textarea')?.changed)return notify('Finish your inline edit first');let t=task(c.parentElement.getAttribute('onclick').split("'")[1]),k=c.dataset.field;c.innerHTML='<textarea></textarea><button>Save edit</button>';let input=c.firstChild;input.onclick=e=>e.stopPropagation();input.value=t[k];input.ownerId=t.id;input.field=k;input.oninput=()=>input.changed=input.value!==t[k];input.focus();input.onkeydown=e=>{e.stopPropagation();if(e.key=='Escape'){input.changed=false;input.value=t[k];render()}};c.lastChild.onclick=async e=>{e.stopPropagation();if(k=='request'&&!input.value.trim())return;const snapshot=checkpoint();if(!closed(t)&&k==='next'&&!await offerRename(t,input.value.trim()))return;before(snapshot);t[k]=input.value.trim();input.changed=false;save('Edit saved')}}
render()

window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){closeDlg();db=JSON.parse(e.newValue);previous=null;render();notify('Reloaded changes from another tab')}})
