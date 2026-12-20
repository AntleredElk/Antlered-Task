const draft=$('md'),menuNeed=document.createElement('div'),shelfNeed=document.createElement('div')
menuNeed.id='needMenu';menuNeed.hidden=true;document.body.append(menuNeed)
shelfNeed.id='needShelf';draft.before(shelfNeed)
let timerDraft,pendingDraft=Promise.resolve(),changesDraft=0,firstHighlight=false
const samplePath='Customers/Matrox/Design review.md'
function statusDraft(msg){$('noteInfo').textContent=msg+'   ·   Ctrl / ⌘ + S to save'}
function changedDraft(){
 dirty=true;changesDraft++;menuNeed.hidden=true;clearTimeout(timerDraft)
 statusDraft('Saving…')
 timerDraft=setTimeout(()=>flushDraft(false),750)
}
function flushDraft(manual){
 clearTimeout(timerDraft)
 return pendingDraft=pendingDraft.then(async()=>{
  if(!editing||!current||demo)return
  if(!dirty){if(manual&&current.rev)notify('Note saved');return}
  const n=current,version=changesDraft
  let path=$('path').value.trim()
  if(!/\.(md|markdown)$/i.test(path))path+='.md'
  if(selectedBook&&!n.rev&&!path.startsWith(selectedBook+'/')){path=selectedBook+'/'+path;$('path').value=path}
  if(!validPath(path)||path.endsWith('/.md')||path==='.md'){statusDraft('Enter a note name to save');if(manual)$('path').focus();return}
  let text=draft.value
  if(n.text.includes('\r\n'))text=text.replace(/\n/g,'\r\n')
  text=joinNote(n.text,text)
  if(!n.rev&&window.workflow?.taken(path)){statusDraft('That name is already in use. Choose another.');return}
  const saved={path,text,rev:n.rev,needs:structuredClone(n.needs||[])}
  $('path').readOnly=true
  try{await storeNotes([saved],false)}finally{$('path').readOnly=false}
  if(current!==n)return
  n.rev=saved.rev;n.text=text;n.path=path
  if(!notes.includes(n)){notes.push(n);$('findNotes').value='';revealNote();drawTree()}
  $('path').value=path;$('path').hidden=true;$('crumb').hidden=false;$('crumb').title=path;$('crumb').textContent=path.replace(/\.(md|markdown)$/i,'').split('/').join('  /  ')
  pullChecks();$('noteMenu').hidden=false;dirty=version!==changesDraft;statusDraft(dirty?'Saving…':'Saved')
  if(manual&&!dirty)notify('Note saved')
 }).catch(e=>{dirty=true;statusDraft('Unsaved · '+e.message)})
}
const oldChange=draft.oninput,oldCancel=$('cancelNote').onclick
draft.oninput=()=>demo?oldChange():changedDraft()
$('path').oninput=()=>{
 if(demo)return oldChange()
 clearTimeout(timerDraft);dirty=true;changesDraft++;statusDraft('Press Enter to set the name')
}
$('path').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();draft.focus()}}
$('path').onblur=()=>{if(!demo&&editing&&dirty)timerDraft=setTimeout(()=>flushDraft(false),100)}
$('cancelNote').onclick=async()=>{
 if(demo||!current.rev&&!dirty)return oldCancel()
 await flushDraft(false);if(!dirty){editing=false;displayNote()}
}
const readerNote=$('reader')
async function leaveDraft(){
 const file=current
 if(!editing||!file||busy||!file.rev&&!dirty)return
 if(demo&&dirty){
  if(!file.rev)return saveSample()
  const text=joinNote(file.text,draft.value)
  try{await storeNotes([{path:file.path,rev:file.rev,text}],true)}
  catch(e){$('noteInfo').textContent='Unsaved · '+e.message;return}
  if(current!==file||joinNote(file.text,draft.value)!==text)return
  file.text=text;dirty=false
 }
 const ratio=draft.scrollTop/Math.max(1,draft.scrollHeight-draft.clientHeight)
 await flushDraft(false)
 if(current!==file||dirty||!editing||!notesOpen)return
 editing=false;displayNote()
 readerNote.scrollTop=ratio*(readerNote.scrollHeight-readerNote.clientHeight)
}
function showDraftError(){const message=$('noteInfo').textContent;setPreview(false);$('noteInfo').textContent=message}
function showNeeds(){
 shelfNeed.replaceChildren()
 for(const item of current?.needs||[]){
  const pill=document.createElement('span')
  const label=item.customer+(item.topic?(item.kind==='offer'?' provides · ':' needs · ')+item.topic:' · '+item.role)
  const go=actionButton(label,async()=>{await flushDraft(false);if(!dirty)openMap(nameKey(item.customer),null,!!item.topic)})
  go.title='View on map'
  const remove=actionButton('×',async()=>{
   const read=!editing;editing=true
   current.needs=current.needs.filter(x=>x!==item);changedDraft();showNeeds();await flushDraft(false)
   if(read&&!dirty){editing=false;displayNote()}else if(read&&dirty)showDraftError()
  })
  remove.setAttribute('aria-label','Remove '+label);pill.append(go,remove);shelfNeed.append(pill)
 }
}
function trialDisplay(){
 if(editing)requestAnimationFrame(fitDraft)
 menuNeed.hidden=true;showNeeds()
 $('cancelNote').textContent=demo?'Cancel':'Done'
 if(!demo&&editing)statusDraft(current.rev?'Saved':'Name your note to autosave')
 if(!demo&&!editing)$('noteInfo').textContent='Click to edit · Highlight text to link it to the map'
 if(firstHighlight&&current.path===samplePath){
  firstHighlight=false
  requestAnimationFrame(()=>{
   if(!notesOpen||editing||current?.needs?.length||current?.path!==samplePath)return
   const walker=document.createTreeWalker(readerNote,NodeFilter.SHOW_TEXT)
   while(walker.nextNode()){
    const node=walker.currentNode,start=node.data.indexOf('thermal management')
    if(start<0)continue
    const r=document.createRange();r.setStart(node,start);r.setEnd(node,start+18)
    getSelection().removeAllRanges();getSelection().addRange(r);readerSelection();break
   }
  })
 }
}
function showPicker(topic,pos){
 if(demo||!enabled('map')||!topic||topic.length>100||topic.includes('\n'))return
 const file=current,idx=mapIndex(notes).nodes
 const mode=document.createElement('select');mode.setAttribute('aria-label','Mark selection as')
 for(const m of ['Need','Offer',...profileTypes])mode.add(new Option(m,m))
 const input=document.createElement('input');input.maxLength=100;input.autocomplete='off'
 const list=document.createElement('div');list.className='pickList';list.hidden=true
 const field=document.createElement('div');field.className='pickField';field.append(input,list)
 const mark=actionButton('Mark as need',commit,'primary')
 menuNeed.replaceChildren(mode,field,mark)
 let role,choices
 function position(){
  menuNeed.style.left=Math.max(6,Math.min(innerWidth-menuNeed.offsetWidth-6,pos.left+pos.width/2-menuNeed.offsetWidth/2))+'px'
  const above=pos.top>menuNeed.offsetHeight+12
  menuNeed.style.top=(above?pos.top-menuNeed.offsetHeight-8:pos.bottom+8)+'px'
  list.classList.toggle('above',menuNeed.getBoundingClientRect().bottom+190>innerHeight)
 }
 function configure(){
  role=mode.value==='Need'?'Customer':mode.value==='Offer'?'Supplier':mode.value
  choices=sortedPeople(idx.values()).filter(n=>n.type===role)
  const named=choices.filter(x=>file.path.split('/').includes(x.name)||file.needs?.some(t=>t.customer===x.name))
  input.placeholder=role+' or new name';input.setAttribute('aria-label',role+' name')
  input.value=profileTypes.includes(mode.value)?topic:named.length===1?named[0].name:''
  mark.textContent=mode.value==='Need'?'Mark as need':mode.value==='Offer'?'Mark as offer':'Link name'
  list.hidden=true;menuNeed.hidden=false;position()
 }
 function options(all=false){
  list.replaceChildren()
  const name=input.value.trim(),known=idx.get(nameKey(name))
  if(name&&!known)list.append(actionButton('+ Add '+name+' as '+role.toLowerCase(),commit))
  for(const x of choices.filter(x=>all||normal(x.name).includes(normal(name)))){
   list.append(actionButton(x.name,()=>{input.value=x.name;list.hidden=true}))
  }
  list.hidden=!list.childElementCount
 }
 async function commit(){
  if(file!==current)return
  let customer=input.value.trim()
  if(!customer){input.focus();options(true);return}
  const found=idx.get(nameKey(customer))
  if(found&&found.type!==role){notify('Already listed as '+found.type+'. Choose that role or another name.');return}
  if(!file.rev&&!$('path').value.trim().replace(/.*\//,'')){notify('Name your note first');return}
  customer=found?.name||customer
  const kind=mode.value==='Need'?'need':mode.value==='Offer'?'offer':'mention'
  const text=kind==='mention'?'':topic
  file.needs??=[]
  if(file.needs.some(i=>i.customer===customer&&(i.kind||'need')===kind&&topicKey(i.topic)===topicKey(text)))return notify('Already linked')
  if(!found){(db.network??=[]).push({name:customer,type:role,needs:[],offers:[]});save()}
  menuNeed.hidden=true;getSelection().removeAllRanges()
  const read=!editing;editing=true
  file.needs.push({customer,role,kind,topic:text})
  changedDraft();showNeeds();await flushDraft(false)
  if(file!==current)return
  if(read&&!dirty){editing=false;displayNote()}else if(read&&dirty)showDraftError()
  else if(!draft.hidden){draft.focus();draft.setSelectionRange(draft.selectionEnd,draft.selectionEnd)}
 }
 input.onfocus=()=>{input.select();options(true)}
 input.onclick=()=>options(true)
 input.oninput=()=>options()
 let cursor=-1
 input.addEventListener('input',()=>{cursor=-1})
 input.onkeydown=e=>{
  if(e.key==='Escape'){list.hidden=true;cursor=-1;return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   if(list.hidden)options(true)
   const n=list.children.length;if(!n)return
   cursor=e.key==='ArrowDown'?(cursor+1)%n:cursor<=0?n-1:cursor-1
   for(const b of list.children)b.setAttribute('aria-selected',String(b===list.children[cursor]))
   list.children[cursor].scrollIntoView({block:'nearest'})
  }else if(e.key==='Enter'){
   e.preventDefault()
   if(!list.hidden&&list.children[cursor]){list.children[cursor].click();cursor=-1}
   else commit()
  }
 }
 mode.onchange=configure;configure()
}
function readerSelection(){
 const sel=getSelection()
 if(!notesOpen||readerNote.hidden||!sel.rangeCount||sel.isCollapsed||!readerNote.contains(sel.anchorNode)||!readerNote.contains(sel.focusNode))return
 showPicker(sel.toString().trim(),sel.getRangeAt(0).getBoundingClientRect())
}
readerNote.addEventListener('mouseup',readerSelection)
readerNote.addEventListener('touchend',()=>requestAnimationFrame(readerSelection))
readerNote.addEventListener('scroll',()=>menuNeed.hidden=true)
readerNote.addEventListener('click',e=>{
 if(!getSelection().isCollapsed||e.target.closest('a,input,button'))return
 const point=document.caretPositionFromPoint?.(e.clientX,e.clientY),node=point?.offsetNode
 let offset=draft.value.length
 if(node?.nodeType===3){
  const first=draft.value.indexOf(node.data)
  if(first!==-1)offset=first+point.offset
 }
 if(editing)setPreview(false)
 else{editing=true;displayNote()}
 draft.focus();draft.setSelectionRange(offset,offset)
})
// Leave a real click target below short notes and on either side of long ones.
draft.style.cssText+=';flex:0 1 auto;align-self:center;width:calc(100% - 32px);min-height:min(102px,30vh);margin-top:8px;padding:12px clamp(10px,3vw,42px);border:1px solid var(--line);border-radius:9px'
function fitDraft(){
 if(!editing||draft.hidden||!draft.clientWidth)return
 const scroll=draft.scrollTop
 draft.style.height='0px'
 draft.style.height=(draft.scrollHeight+2)+'px'
 draft.scrollTop=scroll
}
draft.addEventListener('input',fitDraft)
draft.addEventListener('focus',fitDraft)
if(window.ResizeObserver)new ResizeObserver(fitDraft).observe($('paper'))
$('previewNote').addEventListener('click',()=>requestAnimationFrame(fitDraft))
function outsideDraft(target){
 return target instanceof Element&&!target.closest('#createNote,#md,#path,#needMenu,#needShelf,#properties,#noteTools button,dialog,[popover],#reader')&&!document.querySelector('dialog[open]')
}
function finishOutside(e){
 if(!notesOpen||!editing||busy||!outsideDraft(e.target))return
 menuNeed.hidden=true
 leaveDraft()
}
// Capture before the destination can stop event propagation. Don't steal a menu click.
document.addEventListener('click',finishOutside,true)
document.addEventListener('focusin',e=>{
 if(e.target.matches(':focus-visible')&&e.target.matches('input,textarea,select,button,a'))finishOutside(e)
},true)
function offerNeed(){
 const a=draft.selectionStart,b=draft.selectionEnd,topic=draft.value.slice(a,b).trim()
 menuNeed.hidden=true
 if(!notesOpen||!editing||demo||draft.hidden||!topic||topic.length>100||topic.includes('\n')||!enabled('map'))return
 const box=draft.getBoundingClientRect(),mirror=document.createElement('div'),style=getComputedStyle(draft)
 for(const k of ['font','lineHeight','letterSpacing','padding','tabSize','wordSpacing'])mirror.style[k]=style[k]
 Object.assign(mirror.style,{position:'fixed',visibility:'hidden',pointerEvents:'none',whiteSpace:'pre-wrap',overflowWrap:'break-word',width:draft.clientWidth+'px',left:box.left+'px',top:(box.top-draft.scrollTop)+'px'})
 const span=document.createElement('span');span.textContent=draft.value.slice(a,b)
 mirror.append(draft.value.slice(0,a),span,draft.value.slice(b));document.body.append(mirror)
 const pos=span.getClientRects()[0];mirror.remove()
 if(!pos||pos.bottom<box.top||pos.top>box.bottom)return
 showPicker(topic,pos)
}
draft.addEventListener('mouseup',offerNeed)
draft.addEventListener('select',()=>{if(document.activeElement===draft)offerNeed()})
draft.addEventListener('keyup',e=>{if(e.shiftKey)offerNeed();else if(draft.selectionStart===draft.selectionEnd)menuNeed.hidden=true})
document.addEventListener('pointerdown',e=>{if(!menuNeed.contains(e.target))menuNeed.hidden=true},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menuNeed.hidden=true})
for(const el of [draft,window])el.addEventListener('scroll',()=>menuNeed.hidden=true)
window.addEventListener('resize',()=>menuNeed.hidden=true)
let archiveKind='Tasks'
const archivePicker=document.createElement('div')
archivePicker.id='archivePicker'
$('search').after(archivePicker)
let completionOrder='desc'
function renderArchive(){
 const active=archive&&enabled('todo'),isTodo=active&&archiveKind==='To-dos'
 archivePicker.hidden=!active
 archivePicker.replaceChildren()
 if(active)for(const label of ['Tasks','To-dos']){
  const b=actionButton(label,()=>{archiveKind=label;$('q').value='';render()})
  b.setAttribute('aria-pressed',label===archiveKind);archivePicker.append(b)
 }
 $('buttons').hidden=isTodo
 for(const b of document.querySelectorAll('main .title button'))b.hidden=isTodo||(archive&&b.getAttribute('onclick')==='edit()')
 $('q').placeholder=isTodo?'Search completed to-dos…':'Search tasks, parts, history…'
 $('q').setAttribute('aria-label',isTodo?'Search completed to-dos':'Search tasks')
 $('box').classList.toggle('doneArchive',!!isTodo)
 if(!isTodo)return
 const query=$('q').value.trim().toLowerCase(),container=$('box')
 container.replaceChildren()
 let count=0
 const rows=[]
 const sort=actionButton('Completed '+(completionOrder==='desc'?'↓':'↑'),()=>{completionOrder=completionOrder==='desc'?'asc':'desc';renderArchive()},'plain')
 container.append(sort)
 function display(items,parents=[]){
  for(const item of items){
   const path=[...parents,item.text]
   if(item.done&&path.join(' ').toLowerCase().includes(query)){
    const row=document.createElement('div');row.className='archiveItem'
    const link=actionButton('',()=>jump(D(item)),'plain')
    if(parents.length){const small=document.createElement('small');small.textContent=parents.join(' / ');link.append(small)}
    link.append(document.createTextNode(item.text))
    const reopen=actionButton('Reopen',async()=>{
     container.inert=true
     try{await checkedTodo(item,false);render()}finally{container.inert=false}
    })
    reopen.title=item.children.length?'Reopen this to-do and all its sub-items':'Reopen this to-do'
    const time=document.createElement('small');time.textContent=completionTime(item.completedAt)
    row.append(link,time,reopen);rows.push({row,at:item.completedAt});count++
   }
   display(item.children,path)
  }
 }
 display(todoState.items)
 rows.sort((a,b)=>byTime(a.at,b.at,completionOrder)).forEach(r=>container.append(r.row))
 $('count').textContent=count
 sort.hidden=count<2
 if(!count){const empty=document.createElement('p');empty.style.cssText='text-align:center;margin:0;padding:12px;color:var(--mut)';empty.textContent=query?'No matching to-dos':'No completed to-dos yet';container.append(empty)}
}
renderArchive()

// Change paths and references together in the local vault, including offline.
$('noteMenu').onclick=async()=>{
 await leaveDraft()
 if(!current?.rev||demo||dirty)return
 const old=current.path
 show('Note actions','<label>Folder and filename<input id="movePath" maxlength="240"></label><p class="mut">Use a slash to move into a folder.</p><div class="row wrap"><button class="danger plain" id="trashNote">Move to trash</button><div class="grow"></div><button class="primary" id="moveNote">Rename or move</button></div>')
 $('movePath').value=old
 $('trashNote').onclick=async()=>{
  if(!await relayDialog({title:'Move note to trash?',detail:old,message:'Linked records stay in place. The Markdown file remains on disk. Restore from Settings → Trash.',accept:'Move to trash',danger:true}))return
  ;(db.bookTrash??=[]).push({name:old,paths:[old],removed:[],single:true,at:date()})
  previous=null;closeDlg();save('Note moved to trash');await reloadNotes()
 }
 $('moveNote').onclick=async()=>{
  let path=$('movePath').value.trim()
  if(!path)return
  if(!/\.(md|markdown)$/i.test(path))path+='.md'
  if(path===old)return closeDlg()
  const files=initialRelay.notes
  if(!validPath(path)||Object.keys(files).some(k=>k.toLowerCase()===path.toLowerCase())||inNoteTrash(path))return relayNotice('Choose a different path','Use a new Markdown filename and check the folder name.')
  if(!files[old]||JSON.stringify(files[old])!==current.rev)return relayNotice('Note changed','Refresh before moving this note.')
  if(window.workflow)return workflow.renameFile(old,path)
  moveFile(old,path)
  previous=null;removed=null;selectedBook='';$('findNotes').value=''
  closeDlg();save('Note moved');await reloadNotes(path)
 }
 $('movePath').onkeydown=e=>{if(e.key==='Enter')$('moveNote').click()}
}
window.antleredBack=()=>{
 if(!menuNeed.hidden){menuNeed.hidden=true;return true}
 const dialog=document.querySelector('dialog[open].decision')||[...document.querySelectorAll('dialog[open]')].at(-1)
 if(dialog){
  if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close()
  return true
 }
 if(notesOpen&&editing){leaveDraft();return true}
 if(document.querySelector('#box textarea')?.changed){notify('Save the inline edit before leaving');return true}
 return false
}

function moveFile(old,path){
 const files=initialRelay.notes
  files[path]=files[old];delete files[old]
  const moves=db.noteMoves??=[]
  for(const m of moves)if(m.to===old)m.to=path
  db.noteMoves=moves.filter(m=>m.from!==old&&m.from!==path)
  db.noteMoves.push({from:old,to:path})
  const a=N(old,false),b=N(path,false),swap=k=>k===a?b:k
  graph().edges=graph().edges.map(pair=>pair.map(swap))
  if(graph().labels[a]){graph().labels[b]=graph().labels[a];delete graph().labels[a]}
  for(const e of db.mapEdges||[]){e.a=swap(e.a);e.b=swap(e.b)}
  for(const entry of db.taskTrash||[])entry.edges=entry.edges.map(swap)
  for(const item of todos())if(item.source?.note===a)item.source.note=b

 for(const e of db.todoTrash||[]){
  walkItems([e.t],v=>{if(v.source?.note===a)v.source.note=b})
  e.edges=e.edges.map(pair=>pair.map(swap))
 }
}
async function renameBook(folder,paths){
 if(window.workflow){closeDlg();return workflow.rename(folder)}
 const name=await relayDialog({title:'Rename notebook',field:'New name',detail:folder,message:'Move '+paths.length+' notes and their app links. Update handwritten Markdown links separately.',accept:'Rename'})
 if(!name||name===folder)return
 const taken=['My notes','Demo notebook',...bookFolders,...(db.bookTrash||[]).map(b=>b.name.replace(/\/$/,''))]
 if(name.includes('/')||!validPath(name+'/a.md')||taken.some(k=>k.toLowerCase()===name.toLowerCase()))return relayNotice('Name unavailable','Use a unique notebook name without slashes.')
 const pairs=paths.map(p=>[p,name+p.slice(folder.length)])
 const occupied=new Set(Object.keys(initialRelay.notes).map(p=>p.toLowerCase()))
 if(pairs.some(([a,b])=>!initialRelay.notes[a]||occupied.has(b.toLowerCase())))return relayNotice('Unable to rename','Check for duplicate paths and try again.')
 for(const [before,after] of pairs)moveFile(before,after)
 db.notebooks=[...new Set([...(db.notebooks||[]).filter(n=>n!==folder),name])]
 if(selectedBook===folder)selectedBook=name
 previous=null;removed=null;closeDlg();bookOptions();save('Notebook renamed');await reloadNotes()
}
