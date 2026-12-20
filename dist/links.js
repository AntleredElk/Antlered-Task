// Store relationships by stable task and to-do IDs and by notebook + relative path.
const graph=()=>db.connections??={edges:[],labels:{}}
const N=(path=current.path,sample=demo)=>(sample?'demo:':'note:')+path,T=t=>'task:'+t.id,D=t=>'todo:'+t.id
const todos=()=>{let a=[];walkItems(todoState.items,t=>a.push(t));return a}
const adjacent=k=>graph().edges.filter(e=>e.includes(k)).map(e=>e.find(x=>x!==k)).filter(Boolean)
function connect(a,b){
 if(a&&b&&a!==b&&!adjacent(a).includes(b))graph().edges.push([a,b])
}
function disconnect(a,b){for(const [x,y] of [[a,b],[b,a]])if(graph().steps?.[x]===y)delete graph().steps[x];graph().edges=graph().edges.filter(e=>!(e.includes(a)&&e.includes(b)))}
const labels=k=>graph().labels[k]||[],orgList=()=>[...new Set(['requester','customer','supplier'].flatMap(unique))].filter(Boolean)
const getTask=k=>all().find(t=>T(t)===k),getTodo=k=>todos().find(t=>D(t)===k)
const linkedTodos=k=>adjacent(k).map(getTodo).filter(Boolean)
const linkedTasks=k=>adjacent(k).map(getTask).filter(Boolean)
function titleOf(k){if(!visibleRef(k))return '';
 let t=getTask(k),v=getTodo(k)
 if(t)return t.request.startsWith(t.requester+' · ')?t.request:t.requester+' · '+t.request
 if(v)return (v.done?'✓ ':'')+v.text
 if(/^(demo|note):/.test(k))return k.slice(5).replace(/\.(md|markdown)$/i,'')
 return ''
}
function kind(k){return k.startsWith('task:')?'Task':k.startsWith('todo:')?'To-do':k.startsWith('demo:')?'Demo note':'Note'}
const linkIcon=glyph('M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7L11 6M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2.5')
const panel=document.createElement('dialog')
panel.id='connections';panel.className='compact';document.body.append(panel)
function actionButton(text,fn,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;b.className=cls;return b
}
function pane(title,body){
 panel.innerHTML='<div class="row top"><h2 class=grow>'+esc(title)+'</h2><button aria-label="Close panel" class=plain>'+i('close')+'</button></div>'+body
 panel.querySelector('button').onclick=()=>panel.close()
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
async function jump(k){if(!visibleRef(k))return;
 if($('dlg').open&&$('dlg').dataset.changed==='yes'&&!await discardTask())return
 let t=getTask(k),v=getTodo(k)
 panel.close();closeDlg()
 if(t){edit(t.id);return}
 if(v){
  await openTodo()
  function expand(a){if(a===v)return true;if(a.children.some(expand)){a.closed=false;return true}}
  todoState.items.some(expand);if(v.done)todoState.expanded=true;drawTodos()
  let el=[...todoRoot.querySelectorAll('[data-item]')].find(e=>e.dataset.item===v.id)
  el?.scrollIntoView({block:'center'});el?.querySelector('input')?.focus();return
 }
 if(!/^(note|demo):/.test(k)||!await canSwitch())return
 if(todoOpen)leaveTodo()
 selectedBook='';demo=k.startsWith('demo:');$('collection').value=demo?'demo':'personal';$('locationNote').textContent=demo?'Temporary edits':disk?'Server folder':'Saved in this browser';$('importBtn').hidden=demo
 $('findNotes').value='';notesOpen=true;hub.hidden=false;document.querySelector('main').hidden=true;render()
 history.replaceState(null,'',demo?(k===N(meetingSample.path,true)?'#meeting':'#demo'):'#notes')
 runNotes(async()=>{await reloadNotes(k.slice(5));if(current?.path!==k.slice(5))notify('Source note moved or unavailable');if(phone.matches)sidebar(true)})
}
function refRow(k,unlink){
 let r=document.createElement('div');r.className='refRow'
 let b=actionButton('',()=>jump(k),'refName')
 b.innerHTML='<small>'+kind(k)+'</small><span>'+esc(titleOf(k))+'</span>'
 r.append(b)
 if(unlink){let x=actionButton('×',unlink,'plain');x.title='Unlink';r.append(x)}
 return r
}
function linkRefresh(){
 save();drawTodos();updateNoteTools()
 if(notesOpen&&!editing&&current)bindReader()
 if($('taskRefs'))$('taskRefs').textContent='Links'+(adjacent($('taskRefs').dataset.ref).length?' ('+adjacent($('taskRefs').dataset.ref).length+')':'')
}
async function libraryKeys(){
 let set=notes
 try{if(enabled("notes"))set=await storeNotes(undefined,false)}catch{}
 return [...all().map(T),...todos().map(D),...set.map(n=>N(n.path,false)),...sampleNotes.map(n=>N(n.path,true))].filter(visibleRef)
}
const uniqueLabels=a=>[...new Set(a.filter(Boolean))]
function orgsOf(k){let t=getTask(k);return uniqueLabels([t?.requester,t?.supplier,t?.customer,...labels(k)])}
function mentioned(text){let lower=text.toLowerCase();return orgList().filter(o=>o.length>2&&lower.includes(o.toLowerCase()))}
async function overview(name){
 pane(name,'<div id=related></div>')
 let dest=$('related'),keys=await libraryKeys(),direct=keys.filter(k=>orgsOf(k).some(o=>o.toLowerCase()===name.toLowerCase()))
 let matches=new Set([...direct,...direct.flatMap(adjacent)])
 for(let k of keys.filter(k=>matches.has(k)&&(!getTask(k)||direct.includes(k))))dest.append(refRow(k))
 if(!dest.childElementCount)dest.textContent='No related items.'
}
function manage(k){
 let source=getTodo(k)?.source
 pane('Links and tags','<p class=mut>'+esc(titleOf(k))+'</p><div id=linkedList></div><label>Link an existing item<input type=search id=chooseLink placeholder="Search notes, tasks and to-dos"></label><div id=matches></div><label>Supplier, distributor or tag<input id=addTag placeholder="Partner or #topic"></label><div class="row wrap" id=chips></div>')
 if(enabled('map')&&!k.startsWith('demo:')){
  const mapButton=actionButton('View on map',()=>{panel.close();openMap(k)},'plain')
  panel.querySelector('.top h2').after(mapButton)
 }
 let refresh=()=>{linkRefresh();if(getTask(k))progress(getTask(k));manage(k)}
 suggest($('addTag'),()=>[...partnerNames(),...Object.values(graph().labels).flat().filter(s=>s.startsWith('#'))],add)
 for(let other of adjacent(k).filter(titleOf)){
  const linkedRow=refRow(other,async()=>{
   if(source?.note===other){if(!await stopSync(source?.label||getTodo(other)?.source?.label))return;delete getTodo(k).source;saveTodos()}
   let v=getTodo(other)
   if(v?.source?.note===k){if(!await stopSync(source?.label||getTodo(other)?.source?.label))return;delete v.source;saveTodos()}
   disconnect(k,other);refresh()
  })
  const target=getTask(k)||getTask(other),item=getTodo(k)||getTodo(other)
  if(target&&item&&!item.done){
   const selected=stepFor(target)===item
   linkedRow.append(actionButton(selected?'Clear next step':'Use as next step',()=>{
    setStep(target,selected?null:item);refresh()
   },selected?'selected':'plain'))
  }
  $('linkedList').append(linkedRow)
 }
 if(!$('linkedList').childElementCount)$('linkedList').textContent='No linked items yet.'
 let search=$('chooseLink'),matches=$('matches')
 libraryKeys().then(keys=>{
  function results(){
   let q=search.value.trim().toLowerCase()
   matches.replaceChildren()
   if(!q)return
   for(let other of keys.filter(x=>x!==k&&!adjacent(k).includes(x)&&titleOf(x).toLowerCase().includes(q))){
    matches.append(actionButton(kind(other)+' · '+titleOf(other),()=>{connect(k,other);refresh()},'plain'))
   }
   if(!matches.childElementCount)matches.textContent='No matches'
  }
  search.oninput=results;results()
 })
 function add(s){s=s.trim();if(!s)return;s=[...partnerNames(),...Object.values(graph().labels).flat().filter(s=>s.startsWith('#'))].find(x=>x.toLowerCase()===s.toLowerCase())||s;graph().labels[k]=uniqueLabels([...labels(k),s]);refresh()}
 $('addTag').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add(e.target.value)}}
 $('chips').append(actionButton('Add',()=>add($('addTag').value)))
 for(let o of orgsOf(k)){
  $('chips').append(actionButton(o,()=>overview(o),'selected'))
  if(labels(k).includes(o))$('chips').append(actionButton('×',()=>{graph().labels[k]=labels(k).filter(x=>x!==o);refresh()},'plain'))
 }
 let note=notes.find(n=>N(n.path)===k)
 for(let o of mentioned(note?note.path+' '+noteBody(note.text):titleOf(k)).filter(o=>!orgsOf(k).includes(o)))$('chips').append(actionButton('+ '+o,()=>add(o),'plain'))
}
// Match the exact first line of a unique Markdown list item. Reject ambiguous edits.
function checklist(text){
 text=noteBody(text)
 let tokens=marked.lexer(text),out=[],lines=text.split(/\r?\n/)
 marked.walkTokens(tokens,t=>{
  if(t.type!=='list_item'||!t.task)return
  let raw=t.raw.split('\n')[0],m=raw.match(/^\s*(?:[-+*]|\d+[.)])\s+\[([ xX])\]\s+(.+?)\s*$/)
  if(!m)return
  let label=m[2],indices=[]
  lines.forEach((line,j)=>{let found=line.match(/^(?:\s*>\s*)*\s*(?:[-+*]|\d+[.)])\s+\[[ xX]\]\s+(.+?)\s*$/);if(found?.[1]===label)indices.push(j)})
  out.push({label,done:!!t.checked,index:indices.length===1?indices[0]:-1})
 })
 return out
}
function cleanLabel(s){return s.replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g,(_,a,b)=>b||a).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|__|`/g,'')}
function findBound(note,label){return todos().find(t=>t.source?.note===note&&t.source.label===label)}
function importActions(){
 let k=N(),actions=checklist(current.text).filter(a=>!a.done)
 pane('Meeting actions','<p class=mut>'+esc(current.path)+'</p>'+(demo?'<p class=demoWarning>Demo note edits reset on reload. Items you create stay in your personal lists.</p>':'')+'<div id=actionRows></div><label>Related task<select id=pairTask><option value="">To-do only</option></select></label><div class="row wrap"><button id=addSelected class=primary>Add selected</button><button id=promote>New task from note</button></div>')
 $('pairTask').parentElement.hidden=!enabled('tasks')
 $('promote').hidden=!enabled('tasks')
 $('addSelected').hidden=!enabled('todo')
 $('actionRows').hidden=!enabled('todo')
 let choices=[]
 const suggested=all().filter(t=>!closed(t)&&mentioned(current.path+' '+noteBody(current.text)).includes(t.requester))
 if(suggested.length){let block=document.createElement('small');block.textContent='Possible matches: '+suggested.map(t=>t.requester+' / '+t.supplier).join(', ');$('pairTask').after(block)}
 for(let a of actions){
  let existing=findBound(k,a.label),line=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox';box.disabled=!!existing||a.index<0
  line.append(box,document.createTextNode(' '+cleanLabel(a.label)+(existing?' · Linked':a.index<0?' · Make this line unique first':'')))
  choices.push([a,box]);$('actionRows').append(line)
 }
 if(!actions.length)$('actionRows').textContent='No open checkboxes. Write “- [ ] Send samples” on its own line, then save.'
 for(let t of all().filter(t=>!closed(t)))$('pairTask').add(new Option(titleOf(T(t)),t.id))
 const selected=()=>choices.filter(([a,b])=>b.checked).map(([a])=>a)
 function checkChoice(){$('addSelected').disabled=!selected().length;$('promote').disabled=selected().length>1}
 $('actionRows').onchange=checkChoice;checkChoice()
 $('addSelected').onclick=()=>{
  let target=task($('pairTask').value)
  for(let a of selected())attachAction(k,a,target)
  panel.close();linkRefresh();notify('Added to To-do')
 }
 $('promote').onclick=()=>{
  let a=selected()[0],first=noteBody(current.text).match(/^#\s+(.+)$/m)?.[1]||titleOf(k).split('/').pop()
  let hints=mentioned(current.path+' '+noteBody(current.text)),known=field=>hints.filter(o=>unique(field).includes(o))
  panel.close();edit(undefined,false,{note:k,action:a,request:first,requester:known('requester').length===1?known('requester')[0]:'',supplier:known('supplier').length===1?known('supplier')[0]:''})
 }
}
function attachAction(k,a,t,wording){
 let v=findBound(k,a.label)
 if(!v){v=newItem(wording||cleanLabel(a.label));v.source={note:k,label:a.label};todoState.items.push(v)}
 connect(k,D(v));if(t){connect(T(t),D(v));connect(k,T(t))}
 saveTodos();return v
}
function taskLinks(t,origin){
 let host=document.createElement('div');host.className='row wrap relationControls'
 $('next').parentElement.after(host)
 const k=t.id?T(t):null
 if(k){
  let b=actionButton('Links'+(adjacent(k).length?' ('+adjacent(k).length+')':''),()=>manage(k))
  b.id='taskRefs';b.dataset.ref=k;host.append(b)
  for(let o of orgsOf(k).slice(0,3))host.append(actionButton(o,()=>overview(o),'plain'))
 }
 if(origin)host.append(document.createTextNode('From '+titleOf(origin.note)))
 const status=document.createElement('small');status.id='todoProgress';host.append(status);progress(t)
 for(const field of ['requester','supplier','customer'])suggest($(field),()=>field==='supplier'?[...unique(field),...partnerNames('Supplier')]:[...unique(field),...orgList(),...(field==='requester'?partnerNames('Distributor'):[])])
 let opt=document.createElement('label');opt.innerHTML='<input id="alsoTodo" type="checkbox"> Add next step to To-do'
 $('next').parentElement.append(opt);opt.hidden=!enabled('todo')
 $('alsoTodo').checked=!!origin?.action
 $('dlg').dataset.changed='no';$('dlg').oninput=()=>{$('dlg').dataset.changed='yes'}
}
function afterTask(t,origin){
 if(origin)connect(T(t),origin.note)
 if(!$('alsoTodo').checked||!t.next||closed(t))return
 let v
 if(origin?.action)v=attachAction(origin.note,origin.action,t,t.next)
 else {
  v=linkedTodos(T(t)).find(x=>!x.done&&x.text===t.next)
  if(!v){v=newItem(t.next);todoState.items.push(v);connect(T(t),D(v));if(origin)connect(origin.note,D(v));saveTodos()}
 }
 setStep(t,v)
}
const actionBtn=actionButton('Actions',importActions),refsBtn=actionButton('Links',()=>manage(N()))
$('downloadNote').before(actionBtn,refsBtn)
function updateNoteTools(){
 refsBtn.hidden=!current||editing;actionBtn.hidden=refsBtn.hidden||(!enabled('tasks')&&!enabled('todo'))
 if(!current||editing)return
 let count=checklist(current.text).filter(a=>!a.done&&!findBound(N(),a.label)).length
 actionBtn.textContent=count?'Actions ('+count+')':'Actions'
 let total=adjacent(N()).filter(titleOf).length
 refsBtn.textContent=total?'Links ('+total+')':'Links'
}
function pullChecks(){
 let modified=false
 for(let v of todos()){
  if(!v.source)continue
  let n=notes.find(n=>N(n.path)===v.source.note)
  if(!n||demo)continue
  let m=checklist(n.text).find(a=>a.label===v.source.label&&a.index>=0)
  if(m&&v.done!==m.done){walkItems([v],child=>child.done=m.done);modified=true}
 }
 if(modified){parents();saveTodos()}
}
async function pushChecks(prior){
 let changes=todos().filter(v=>v.source&&visibleRef(v.source.note)&&prior.has(v.id)&&prior.get(v.id)!==v.done)
 if(!changes.length)return
 for(let sample of [false,true]){
  let subset=changes.filter(v=>v.source.note.startsWith(sample?'demo:':'note:'))
  if(!subset.length)continue
  let files=await storeNotes(undefined,sample),pending=new Set()
  for(let v of subset){
   let n=files.find(n=>N(n.path,sample)===v.source.note)
   let m=n&&checklist(n.text).find(a=>a.label===v.source.label&&a.index>=0)
   if(!m)throw Error('The linked checkbox moved, changed or is ambiguous. Open Links to unlink it or restore its original wording.')
   if(m.done===v.done)continue
   let lines=noteBody(n.text).split('\n')
   lines[m.index]=lines[m.index].replace(/\[[ xX]\]/,v.done?'[x]':'[ ]')
   n.text=joinNote(n.text,lines.join('\n'));pending.add(n)
  }
  if(pending.size)await storeNotes([...pending],sample)
 }
}
async function checkedTodo(t,checked){
 let prior=new Map(todos().map(x=>[x.id,x.done]))
 walkItems([t],n=>n.done=checked);parents();adding=null
 todoRoot.inert=true
 try{await pushChecks(prior);saveTodos()
  if(checked)offerUpdate(t)
  else $('followPrompt')?.remove()
 }
 catch(err){for(let v of todos())v.done=prior.get(v.id);drawTodos();await relayNotice('Couldn’t sync the checkbox',err.message)}
 finally{todoRoot.inert=false}
}
function todoLinks(v,row){
 let count=adjacent(D(v)).filter(titleOf).length
 let b=tButton('Links and tags',linkIcon+(count?' '+count:''),()=>manage(D(v)),'linkMini')
 row.append(b)
}
function bindReader(){
 if(editing||!current)return
 let actions=checklist(current.text),boxes=[...$('reader').querySelectorAll('input[type=checkbox]')]
 if(boxes.length!==actions.length)return
 actions.forEach((a,j)=>{
  let v=findBound(N(),a.label)
  if(!v||a.index<0){boxes[j].disabled=true;boxes[j].onchange=null;return}
  let b=boxes[j];b.checked=v.done;b.disabled=false;b.title='Sync with To-do';b.setAttribute('aria-label',cleanLabel(a.label))
  b.onchange=async()=>{let value=b.checked;b.disabled=true;await checkedTodo(v,value);refreshNotes()}
 })
}
const meetingSample={"path": "Meetings/OPAL-RT follow-up.md", "rev": "sample", "text": "# OPAL-RT \u00b7 Load bank review\n\n**Sample meeting** \u00b7 OPAL-RT and Ohmite\n\nThe engineering team wants to compare air-cooled load banks for a parallel test setup. Cost is a deciding factor.\n\n## Requirements\n\n| Parameter | Target |\n| --- | --- |\n| Power | 5 kW |\n| Voltage | 240 VAC or 800 VDC |\n| Cooling | Air |\n\n## Action items\n\n- [ ] Ask Daniel at Ohmite for budgetary pricing\n- [ ] Send OPAL-RT the graphite pad options\n- [x] Record the voltage and cooling requirements\n\n## Open question\n\nCan the same design cover both voltages?\n"}
sampleNotes.push(meetingSample)
function meetingRoute(){if(inWork&&enabled('notes')&&location.hash==='#meeting'){if(db.demoDeleted)switchBook('personal');else jump(N(meetingSample.path,true))}}
window.addEventListener('hashchange',meetingRoute)
updateNoteTools()
bookOptions()
if(!enabled('tasks'))document.querySelector('main').hidden=true
if(location.hash==='#todo'&&enabled('todo'))openTodo()
else if(inWork&&location.hash==='#meeting'&&enabled('notes'))meetingRoute()
else if(enabled('notes')&&['#notes','#demo'].includes(location.hash))switchBook(inWork&&location.hash==='#demo'?'demo':'personal')
else if(!enabled('tasks')){
 if(enabled('notes'))openNotes()
 else if(enabled('todo'))openTodo()
}

// A step is one explicitly designated edge. Ordinary links never imply completion.
function stepFor(t){
 const ref=graph().steps?.[T(t)]
 return ref&&adjacent(T(t)).includes(ref)?getTodo(ref):null
}
function setStep(t,v){
 const steps=graph().steps??={}
 if(v)steps[T(t)]=D(v)
 else delete steps[T(t)]
}
function progress(t){
 const items=linkedTodos(T(t)),p=$('todoProgress')
 if(!p)return
 const v=stepFor(t)
 p.textContent=items.length?'✓ '+items.filter(x=>x.done).length+'/'+items.length+' to-dos'+(v&&!v.done?' · Log update completes “'+v.text+'”':''):''
 p.hidden=!items.length
}
async function chooseClose(n){
 const result=await relayDialog({title:'Close task?',message:n+' linked to-do'+(n===1?' is':'s are')+' still open. What should happen to '+(n===1?'it':'them')+'?',icon:'check',alternate:'Leave open',accept:'Complete all'})
 return result===true?'all':result==='alternate'?'leave':false
}
async function markItems(items){
 const prior=new Map(todos().map(x=>[x.id,x.done]))
 for(const v of items)walkItems([v],x=>x.done=true)
 parents()
 try{await pushChecks(prior)}
 catch(e){for(const x of todos())x.done=prior.get(x.id);await relayNotice('Couldn’t complete the linked item',e.message);return false}
 return true
}
async function offerRename(t,next){
 const v=stepFor(t)
 if(!v||v.done||next===t.next||!next||next===v.text)return true
 const result=await relayDialog({title:'Rename linked to-do?',detail:v.text+' → '+next,message:'You can also save the task and keep the original to-do name.',icon:'edit',accept:'Rename',alternate:'Keep name'})
 if(result===true){v.text=next;saveTodos()}
 return !!result
}
async function finishSteps(t,changes,log){
 const step=stepFor(t)
 const items=log&&step&&!step.done?[step]:[]
 if(!closed(t)&&closed(changes)){
  const others=linkedTodos(T(t)).filter(v=>!v.done&&!items.includes(v))
  if(others.length){
   const choice=await chooseClose(others.length)
   if(!choice)return false
   if(choice==='all')items.push(...others)
  }
 }
 if(items.length&&!await markItems(items))return false
 if(items.length)saveTodos()
 if(log)setStep(t,null)
 else if(!closed(changes)&&!$('alsoTodo')?.checked)return offerRename(t,changes.next)
 return true
}
function offerUpdate(v){
 const targets=linkedTasks(D(v)).filter(t=>!closed(t))
 if(!targets.length)return
 $('followPrompt')?.remove()
 const box=document.createElement('aside');box.id='followPrompt';box.setAttribute('role','status')
 const msg=document.createElement('span');msg.textContent='✓ '+v.text+' · '+targets.map(t=>t.requester).join(', ')
 box.append(msg)
 for(const t of targets)box.append(actionButton(targets.length===1?'Update task':t.requester+' · '+t.request,async()=>{
  const other=stepFor(t)
  if(other&&other!==v&&!other.done&&!await relayDialog({title:'Review linked step',icon:'link',detail:other.text,message:'Logging a task update will also complete this step.',accept:'Open task'}))return
  box.remove();edit(t.id);$('action').value=v.text;$('action').focus()
  if(stepFor(t)===v)$('next').value=''
  $('dlg').dataset.changed='yes'
 },'primary'))
 box.append(actionButton('Dismiss',()=>box.remove(),'plain'))
 document.body.append(box)
}
function suggest(input,entries,onPick){
 const list=document.createElement('div'),wrap=document.createElement('span')
 input.setAttribute('aria-label',input.parentElement.firstChild.textContent.trim());input.autocomplete='off'
 wrap.className='pickWrap';input.before(wrap);wrap.append(input)
 list.className='pickList';list.hidden=true;list.id=input.id+'Choices';list.setAttribute('role','listbox')
 const toggle=actionButton('⌄',()=>{input.focus();showList('')},'pickToggle plain')
 toggle.setAttribute('aria-label','Show options for '+input.id)
 toggle.onmousedown=e=>e.preventDefault()
 wrap.append(toggle,list)
 input.setAttribute('role','combobox');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-autocomplete','list')
 let active=-1
 function hide(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
 hide()
 function showList(query){
  active=-1;list.replaceChildren();input.removeAttribute('aria-activedescendant')
  const q=query.trim().toLowerCase(),seen=new Set()
  const values=entries().filter(x=>{let s=x.trim().toLowerCase();if(!s||seen.has(s))return false;seen.add(s);return s.includes(q)})
  values.sort((a,b)=>Number(b.toLowerCase().startsWith(q))-Number(a.toLowerCase().startsWith(q)))
  function option(value,label){
   const b=actionButton(label,()=>{
    input.value=value;hide();input.dispatchEvent(new Event('change',{bubbles:true}))
    if(onPick)onPick(value)
    else input.closest('dialog').dataset.changed='yes'
   })
   b.tabIndex=-1;b.onmousedown=e=>e.preventDefault();b.id=list.id+'-'+list.childElementCount
   b.setAttribute('role','option');list.append(b)
  }
  for(const x of values)option(x,x)
  if(q&&!seen.has(q))option(query.trim(),'+ Add “'+query.trim()+'”')
  if(!list.childElementCount)return hide()
  list.hidden=false;list.scrollTop=0;input.setAttribute('aria-expanded','true')
  const area=input.closest('dialog').getBoundingClientRect(),r=input.getBoundingClientRect()
  list.classList.toggle('up',area.bottom-r.bottom<210&&r.top-area.top>area.bottom-r.bottom)
 }
 input.onfocus=()=>showList('')
 input.onclick=()=>showList('')
 input.oninput=()=>showList(input.value)
 input.onblur=hide
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(list.hidden)showList(input.value)
   const n=list.children.length;if(!n)return
   active=active<0?(e.key==='ArrowDown'?0:n-1):(active+(e.key==='ArrowDown'?1:-1)+n)%n
   for(const b of list.children)b.setAttribute('aria-selected',String(b===list.children[active]))
   const b=list.children[active];input.setAttribute('aria-activedescendant',b.id);if(b.offsetTop<list.scrollTop)list.scrollTop=b.offsetTop;else if(b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=b.offsetTop+b.offsetHeight-list.clientHeight
  }else if(!list.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hide()}
  else if(!list.hidden&&e.key==='Enter'&&active>=0){e.preventDefault();e.stopImmediatePropagation();list.children[active].click()}
  else if(e.key==='Tab')hide()
 },true)
}
