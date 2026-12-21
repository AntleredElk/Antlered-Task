// Workspace navigation. Keep device preferences out of synchronized records.
window.workflow=(()=>{
 const profile='antlered.9.'+(localStorage.getItem('antlered.connection')||'web')+'.',scope=profile+vault.id+'.'
 const get=k=>localStorage.getItem(scope+k),put=(k,v)=>localStorage.setItem(scope+k,v)
 const files=()=>initialRelay.notes,name=p=>p.split('/').pop(),parent=p=>p.slice(0,Math.max(0,p.lastIndexOf('/')))
 const join=(d,n)=>d?d+'/'+n:n,under=(p,d)=>p===d||p.startsWith(d+'/'),fold=p=>p.normalize().toLowerCase()
 const treeEl=$('tree'),chosen=new Set(),nodes=()=>[...treeEl.querySelectorAll('[data-dir],[data-file]')]
 const path=e=>e.dataset.dir||e.dataset.file,isFile=p=>Object.hasOwn(files(),p)
 const unique=a=>[...new Set(a)],folders=()=>{
  const result=new Set()
  function add(d){while(d){result.add(d);d=parent(d)}}
  for(const d of [...(db.notebooks||[]),...(db.folders||[])])add(d)
  for(const p in files())if(!inNoteTrash(p))add(parent(p))
  return [...result].sort((a,b)=>a.localeCompare(b))
 }
 const taken=p=>[...Object.keys(files()),...folders()].some(x=>fold(x)===fold(p))
 let anchor='',drag=null,expandTimer,hover,moveUndo,holding,skipUntil=0
 const error=msg=>relayNotice('Unable to continue',msg)
 const guard=async()=>{if(busy||demo)return false;if(editing)await leaveDraft();return !busy&&!dirty&&!editing}
 function paint(){for(const el of nodes())el.classList.toggle('picked',chosen.has(path(el)))}
 function resetTree(){chosen.clear();anchor='';paint()}
 function pick(p){chosen.clear();chosen.add(p);anchor=p;paint()}
 function roots(){return [...chosen].filter(p=>![...chosen].some(q=>q!==p&&under(p,q)))}
 function tree(){
  if($('folder9'))$('folder9').hidden=demo
  for(const el of nodes())el.draggable=!demo
  const shown=new Set(nodes().map(path))
  for(const p of chosen)if(!shown.has(p))chosen.delete(p)
  paint()
 }
 function table(){
  const hide=get('actions')==='off',box=$('box')
  box.classList.toggle('quietRows',hide)
  const table=box.querySelector('table')
  if(!hide||!table?.querySelector('thead th:not([data-field])'))return
  table.querySelectorAll('col:last-child,th:not([data-field]),tr[data-task-id] td:not([data-field])').forEach(n=>n.remove())
  const cols=[...table.querySelectorAll('col')],wide=cols.filter((c,i)=>['action','request','next'].includes(table.querySelectorAll('th')[i].dataset.field))
  for(const c of wide)c.style.width=(parseFloat(c.style.width)+37/wide.length)+'px'
  if(!wide.length)table.style.minWidth=Math.max(0,parseFloat(table.style.minWidth)-37)+'px'
 }
 function view(host){
  const line=document.createElement('label');line.className='row'
  line.innerHTML='<input id="actionVisibility" type="checkbox"> Show action buttons (•••)'
  const check=line.firstChild;check.checked=get('actions')!=='off'
  check.onchange=()=>{put('actions',check.checked?'on':'off');render()}
  host.append(line)
 }
 const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;el.textContent=text||'';return el}
 function dialog(title,cls){
  const d=make('dialog',cls);d.setAttribute('aria-label',title)
  d.addEventListener('close',()=>d.remove())
  d.onpointerdown=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
  document.body.append(d);return d
 }
 function btn(label,cb,d){
  const b=make('button','plain',label)
  b.onclick=async()=>{d.close();try{await cb()}catch(e){await error(e.message)}}
  return b
 }
 function popup(title,entries,point){
  const d=dialog(title,'context9')
  const head=make('div','row'),label=make('strong','grow',title),x=make('button','plain','×')
  x.ariaLabel='Close';x.onclick=()=>d.close();head.append(label,x);d.append(head)
  for(const [label,fn] of entries){
   const b=btn(label,fn,d);if(label==='Move to trash')b.classList.add('danger');d.append(b)
  }
  d.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault();const a=[...d.querySelectorAll(':scope > button')]
   a[(a.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)+a.length)%a.length].focus()
  }
  d.showModal()
  if(point&&innerWidth>600){
   d.style.margin='0';d.style.inset='auto';d.style.height='max-content'
   d.style.left=Math.max(8,Math.min(point.x,innerWidth-d.offsetWidth-10))+'px'
   d.style.top=Math.max(8,Math.min(point.y,innerHeight-d.offsetHeight-10))+'px'
  }
  d.querySelector(':scope > button')?.focus({preventScroll:true})
 }
 function target(el){
  if(el.closest('input,textarea,select,[contenteditable],dialog'))return null
  const hit=el.closest('[data-task-id],.tLine[data-item],#tree [data-file],#tree [data-dir],#tree,.netCard,.netTop > div')
  return hit?.closest('#tree')&&demo?null:hit
 }
 function context(el,point){
  if(el.dataset.taskId){
   const t=task(el.dataset.taskId);if(!t)return
   const done=closed(t)
   const labels=['Open task',done?'':'Duplicate task',done?'':t.urgent?'Clear urgency':'Mark urgent',done?'':t.samples?'Clear samples':'Mark samples outstanding',done?'Reopen task':'Complete task','Move to trash']
   popup(t.requester,labels.map((l,i)=>[l,()=>act(t.id,i)]).filter(x=>x[0]),point)
  }else if(el.dataset.item){
   const box=el.querySelector('input[type=checkbox]'),click=s=>()=>el.querySelector(s)?.click()
   popup(box.getAttribute('aria-label'),[['Rename',click('.label')],['Add sub-item',click('[title="Add sub-item"],[title="Close sub-item entry"]')],[box.checked?'Reopen':'Complete',()=>box.click()],['Move to trash',click('.remove')]],point)
  }else if(el.mapActions)popup(el.querySelector('b,h2')?.textContent||'Map',el.mapActions(),point)
  else if(el.closest('#tree')){
   const p=path(el)
   if(p&&!chosen.has(p))pick(p)
   if(!p)resetTree()
   const list=roots(),d=p||selectedBook||'',items=[]
   if((!p||el.dataset.dir)&&list.length<2)items.push(['New note',()=>create(d)],['New folder',()=>createFolder(d)])
   if(p){
    if(list.length===1){
     items.push(['Rename',()=>rename(p)])
     if(el.dataset.file)items.push(['Duplicate',()=>duplicate(p)])
    }
    items.push(['Move to…',()=>chooseDest(list)],['Move to trash',()=>trash(list)])
   }
   if(moveUndo)items.push(['Undo move',undoMove])
   popup(list.length>1?list.length+' selected':name(d)||'My notes',items,point)
  }
 }
 document.addEventListener('contextmenu',e=>{
  const el=target(e.target)
  if(!el)return
  e.preventDefault();clearTimeout(holding)
  if(Date.now()<skipUntil||document.querySelector('dialog[open]'))return
  context(el,{x:e.clientX,y:e.clientY})
 })
 document.addEventListener('pointerdown',e=>{
  clearTimeout(holding)
  const el=target(e.target)
  if(!el||e.pointerType!=='touch'||!e.isPrimary)return
  holding=setTimeout(()=>{if(el.isConnected){skipUntil=Date.now()+650;context(el)}},550)
  const move=v=>{if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)>9)clearTimeout(holding)}
  const end=()=>{clearTimeout(holding);document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end)}
  document.addEventListener('pointermove',move);document.addEventListener('pointercancel',end);document.addEventListener('pointerup',end)
 },true)
 document.addEventListener('click',e=>{
  if(Date.now()<skipUntil&&!e.target.closest('dialog')){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 treeEl.addEventListener('click',e=>{
  if(demo)return
  const el=target(e.target),p=el&&path(el)
  if(!p){resetTree();return}
  if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey){pick(p);return}
  e.preventDefault();e.stopPropagation()
  const visible=nodes().filter(n=>n.getClientRects().length).map(path)
  if(e.shiftKey&&visible.includes(anchor)){
   let [i,j]=[visible.indexOf(anchor),visible.indexOf(p)].sort((a,b)=>a-b)
   if(!e.ctrlKey&&!e.metaKey)chosen.clear()
   visible.slice(i,j+1).forEach(p=>chosen.add(p))
  }else{if(chosen.has(p))chosen.delete(p);else chosen.add(p);anchor=p}
  paint()
 },true)

 // Rewrite resolvable wiki links and relative Markdown paths, preserving YAML and code.
 function rewrite(pairs){
  const paths=new Map(pairs),inverse=new Map(pairs.map(([a,b])=>[b,a]))
  const before=Object.keys(files()).map(p=>inverse.get(p)||p)
  const trim=s=>s.replace(/\.(md|markdown)$/i,'')
  function resolve(base,raw,wiki){
   if(!raw||/^(?:\w+:|\/\/)/.test(raw))return
   let ref;try{ref=decodeURIComponent(raw)}catch{return}
   const parts=ref.startsWith('/')?[]:base.split('/').filter(Boolean)
   for(const f of ref.split('/'))if(f==='..')parts.pop();else if(f&&f!=='.')parts.push(f)
   const find=r=>before.find(p=>p===r||trim(p)===r)
   let t=find(parts.join('/'))||(wiki?find(ref):null)
   if(!t&&wiki){const options=before.filter(p=>trim(name(p))===trim(ref));if(options.length===1)t=options[0]}
   return t
  }
  for(const old of before){
   const now=paths.get(old)||old,n=files()[now]
   if(!n||inNoteTrash(now))continue
   const {head,body}=noteParts(n.text)
   let fence=''
   const result=body.split(/(\r?\n)/).map(line=>{
    const marker=line.match(/^ {0,3}([\x60~]{3,})/)
    if(marker){if(!fence)fence=marker[1];else if(marker[1][0]===fence[0]&&marker[1].length>=fence.length)fence='';return line}
    if(fence)return line
    return line.replace(/\x60+[^\x60]*\x60+|\[\[([^\]|#]+)([^\]]*)\]\]|\]\(([^)\s#]+)(#[^)]*)?\)/g,(full,w,rest,url,hash)=>{
     if(!w&&!url)return full
     const t=resolve(parent(old),w||url,!!w)
     if(!t||(!paths.has(t)&&parent(old)===parent(now)))return full
     const to=paths.get(t)||t
     if(w)return '[['+(/\.(md|markdown)$/i.test(w)?to:trim(to))+rest+']]'
     const a=parent(now).split('/').filter(Boolean),b=to.split('/')
     if(url.startsWith('/'))return '](/'+b.map(encodeURIComponent).join('/')+(hash||'')+')'
     while(a.length&&a[0]===b[0]){a.shift();b.shift()}
     return ']('+'../'.repeat(a.length)+b.map(encodeURIComponent).join('/')+(hash||'')+')'
    })
   }).join('')
   if(result!==body)n.text=head+result
  }
 }
 async function refresh(msg,p){
  previous=null;removed=null;resetTree();$('findNotes').value=''
  bookOptions();save(msg)
  if(notesOpen)await reloadNotes(p)
  await replicaApp.flush()
 }
 function validDest(p,isDir){
  if(!p||!validPath(isDir?p+'/a.md':p)||p.length>240)return false
  if(p.split('/').some(s=>/[<>?"*|]/.test(s)||s.endsWith('.')||/^(?:__proto__|prototype|constructor)$/.test(s)))return false
  if(isDir&&(/\.(md|markdown)$/i.test(p)||['Demo notebook','My notes'].includes(p)))return false
  for(let a=parent(p);a;a=parent(a)){
   if(Object.keys(files()).some(x=>fold(x)===fold(a))||folders().some(x=>x!==a&&fold(x)===fold(a)))return false
  }
  return true
 }
 function state(){return JSON.stringify([files(),db.notebooks,db.folders,db.bookTrash])}
 async function move(items,back=false){
  if(!await guard())return
  items=items.filter(([a,b])=>a!==b)
  if(!items.length)return
  const dirs=folders(),existing=Object.keys(files()),planned=new Set(),targets=[],newDirs=[]
  const beforeBook=selectedBook,previousDirs=db.folders||[],previousBooks=db.notebooks||[]
  const route=p=>{const m=items.find(([a])=>under(p,a));return m?m[1]+p.slice(m[0].length):p}
  for(const [a,b] of items){
   const dir=dirs.includes(a)
   if((!dir&&!existing.includes(a))||inNoteTrash(a))return error('The source has changed. Refresh and try again.')
   if(!validDest(b,dir))return error('Choose a valid folder or filename.')
   if(dir&&under(fold(b),fold(a)))return error('A folder cannot be placed inside itself.')
   if(taken(b)||planned.has(fold(b)))return error('A file or folder with that name already exists.')
   planned.add(fold(b))
   if(dir)newDirs.push(b)
  }
  for(const a of existing){
   const b=route(a)
   if(a===b||inNoteTrash(a))continue
   if(!validDest(b,false)||taken(b))return error('A path is in use or too long. Nothing moved.')
   targets.push([a,b])
  }
  const saved=back?moveUndo:null
  if(back&&(!saved||saved.after!==state()))return error('The notebook changed since this move. Move the items back manually.')
  const oldText=new Map(existing.map(p=>[p,files()[p].text]))
  for(const [a,b] of targets)moveFile(a,b)
  if(saved){
   for(const [p,text] of saved.original)files()[p].text=text
   db.folders=saved.dirs;db.notebooks=saved.books;selectedBook=saved.book
  }else{
   rewrite(targets)
   db.folders=unique([...previousDirs.map(route),...newDirs,...items.map(([a])=>parent(a)).filter(Boolean)])
   db.notebooks=unique([...previousBooks.map(route).filter(x=>!x.includes('/')),...newDirs.filter(x=>!x.includes('/'))])
   if(selectedBook)selectedBook=route(selectedBook).split('/')[0]
   if(selectedBook&&!items.every(([,b])=>under(b,selectedBook)))selectedBook=''
  }
  const p=route(current?.path||'')
  for(const [,dest] of items){let d=parent(dest);while(d){collapsed.delete(d);d=parent(d)}}
  moveUndo=back?null:{reverse:items.map(([a,b])=>[b,a]),after:state(),dirs:previousDirs,books:previousBooks,book:beforeBook,original:[...oldText].filter(([p,t])=>files()[route(p)]?.text!==t&&!inNoteTrash(p))}
  await refresh(back?'Move undone':'Moved · Ctrl + Z to undo',p||targets[0]?.[1])
 }
 async function undoMove(){if(moveUndo)await move(moveUndo.reverse,true)}
 async function renameFile(a,b){closeDlg();await move([[a,b]])}
 async function rename(p){
  if(!await guard())return
  const file=isFile(p)
  const ask=relayDialog({title:file?'Rename note':'Rename folder',field:'New name',detail:p,accept:'Rename',icon:'edit'})
  const field=document.querySelector('.decision[open] input')
  if(field){field.value=name(p);field.dispatchEvent(new Event('input'));field.select()}
  let n=await ask
  if(!n)return
  if(n.includes('/'))return error('Use Move to… to change folders.')
  if(file&&!/\.(md|markdown)$/i.test(n))n+='.md'
  await move([[p,join(parent(p),n)]])
 }
 async function create(d){
  if(!await guard())return
  collapsed.delete(d)
  current={path:d?d+'/':'',text:'',rev:null};editing=true;dirty=false
  if(phone.matches)sidebar(true)
  displayNote();$('path').focus()
 }
 async function createFolder(d){
  if(!await guard())return
  const n=await relayDialog({title:'New folder',detail:d||'My notes',field:'Folder name',accept:'Create',icon:'edit'})
  if(!n)return
  const p=join(d,n)
  if(!validDest(p,true)||taken(p))return error('Choose a valid, unused folder name.')
  ;(db.folders??=[]).push(p);collapsed.delete(d);moveUndo=null
  await refresh('Folder created');nodes().find(el=>path(el)===p)?.scrollIntoView({block:'nearest'})
 }
 async function duplicate(p){
  if(!await guard()||!files()[p])return
  const base=p.replace(/\.(md|markdown)$/i,'')
  let copy=base+' copy.md',i=2
  while(taken(copy))copy=base+' copy '+(i++)+'.md'
  await replicaApp.notes([{path:copy,text:files()[p].text,rev:null}])
  moveUndo=null;await refresh('Note duplicated',copy)
 }
 async function trash(list){
  if(!list.length||!await guard())return
  const hit=p=>list.some(d=>under(p,d))
  const paths=Object.keys(files()).filter(p=>hit(p)&&!inNoteTrash(p))
  const removed=(db.notebooks||[]).filter(hit),dirs=folders().filter(hit)
  if(!await relayDialog({title:'Move to trash?',detail:list.length===1?list[0]:list.length+' selected',message:paths.length+' notes and '+dirs.length+' folders. Restore from Settings → Trash.',danger:true,accept:'Move to trash'}))return
  db.notebooks=(db.notebooks||[]).filter(p=>!hit(p));db.folders=(db.folders||[]).filter(p=>!hit(p))
  ;(db.bookTrash??=[]).push({name:list.length===1?list[0]:list.length+' items',paths,removed,folders:dirs,single:!dirs.length&&paths.length===1,at:date()})
  moveUndo=null;await refresh('Moved to trash')
 }
 function moveTo(list,d){return move(list.map(p=>[p,join(d,name(p))]))}
 function chooseDest(list){
  const d=dialog('Move to','picker9')
  d.append(make('h2','','Move to…'))
  const q=make('input','');q.placeholder='Find a folder';d.append(q)
  const results=make('div','results9');d.append(results)
  for(const dest of ['',...folders()]){
   if(list.some(p=>under(dest,p)))continue
   results.append(btn(dest||'My notes · root',()=>moveTo(list,dest),d))
  }
  q.oninput=()=>{for(const b of results.children)b.hidden=!fold(b.textContent).includes(fold(q.value))}
  d.append(btn('Cancel',()=>{},d));d.showModal();q.focus()
 }
 // The destination strip overlays the header to keep folder positions stable during a drag.
 const strip=make('div','drop9');strip.hidden=true;treeEl.before(strip)
 function finishDrag(){
  clearTimeout(expandTimer);hover?.classList.remove('dropHere');hover=null;drag=null
  strip.hidden=true;strip.replaceChildren()
 }
 treeEl.addEventListener('dragstart',e=>{
  const el=e.target.closest('[data-file],[data-dir]')
  if(!el||demo||busy)return e.preventDefault()
  if(!chosen.has(path(el)))pick(path(el))
  drag=roots();e.dataTransfer.effectAllowed='move'
  e.dataTransfer.setData('application/x-antlered-notes','move')
  strip.hidden=false
  for(const dest of unique(['',selectedBook,...bookFolders])){
   const b=make('span','',dest||'My notes · root');b.dataset.to=dest;strip.append(b)
  }
 })
 document.addEventListener('dragend',finishDrag)
 function destination(el){return el.closest('[data-to],[data-dir]')||el.closest('[data-file]')?.parentElement.closest('details')?.firstChild||treeEl}
 $('shelf').addEventListener('dragover',e=>{
  if(!drag)return
  e.preventDefault();e.dataTransfer.dropEffect='move'
  const el=destination(e.target)
  if(el===hover)return
  clearTimeout(expandTimer);hover?.classList.remove('dropHere');hover=el;el.classList.add('dropHere')
  if(el.dataset.dir)expandTimer=setTimeout(()=>{el.parentElement.open=true},600)
 })
 $('shelf').addEventListener('drop',async e=>{
  if(!drag)return
  e.preventDefault();e.stopPropagation()
  const el=destination(e.target),dest=el.dataset.to??el.dataset.dir??selectedBook,list=drag
  finishDrag();await moveTo(list,dest)
 })
 function selectionDir(){const p=roots()[0];return p?isFile(p)?parent(p):p:selectedBook}
 const fb=make('button','plain','＋')
 fb.id='folder9';fb.title=fb.ariaLabel='New folder';fb.onclick=()=>createFolder(selectionDir())
 $('foldAll').before(fb)
 const split=make('div','split9');split.tabIndex=0;split.role='separator';split.ariaLabel='Notes sidebar width';split.setAttribute('aria-orientation','vertical')
 $('workspace').append(split)
 function width(n){
  if(n)hub.style.setProperty('--rail','clamp(180px,'+Math.round(n)+'px,60vw)')
  else hub.style.removeProperty('--rail')
  put('width',n||'')
 }
 split.onpointerdown=e=>{split.setPointerCapture(e.pointerId)}
 split.onpointermove=e=>{if(split.hasPointerCapture(e.pointerId))width(Math.min(innerWidth*.6,Math.max(180,e.clientX-$('workspace').getBoundingClientRect().left)))}
 split.ondblclick=()=>width(0)
 split.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();width($('shelf').offsetWidth+(e.key==='ArrowLeft'?-15:15))}}
 function search(){
  if(document.querySelector('dialog[open]'))return
  const d=dialog('Search vault','picker9'),q=make('input',''),result=make('div','results9'),a=[]
  q.placeholder='Search '+vault.name+'…';q.ariaLabel='Search vault';q.type='search'
  const add=(section,title,body,go)=>a.push({section,title,text:fold(title+' '+body),go})
  if(enabled('tasks'))for(const t of all())add(closed(t)?'Archive':'Tasks',[t.requester,t.request].filter(Boolean).join(' · '),[t,...(t.history||[])].map(x=>[x.supplier,x.customer,x.parts,x.action,x.next,...(x.comments||[]).map(c=>c.text)].join(' ')).join(' '),()=>jump(T(t)))
  const source=enabled('notes')?Object.entries(files()).filter(([p])=>!inNoteTrash(p)).map(([path,n])=>({path,...n})):[]
  for(const n of source)add('Notes',n.path,noteBody(n.text),()=>jump(N(n.path,false)))
  if(enabled('todo'))for(const t of todos())add('To-do',t.text,'',()=>jump(D(t)))
  if(enabled('map'))for(const n of mapIndex(source).nodes.values())add('Map',n.name,n.type,()=>openMap(n.id))
  function list(){
   const words=fold(q.value).trim().split(/\s+/);result.replaceChildren()
   for(const section of ['Tasks','Archive','Notes','To-do','Map']){
    const matches=a.filter(x=>x.section===section&&words.every(w=>x.text.includes(w)))
    if(!matches.length)continue
    const group=make('div','');result.append(group)
    group.append(make('small','',section+' · '+matches.length))
    let offset=0
    function more(){
     for(const x of matches.slice(offset,offset+20))group.append(btn(x.title,async()=>{
      if(editing){await leaveDraft();if(dirty)return}
      leaveMap();await x.go()
     },d))
     offset+=20
     if(offset<matches.length){const b=make('button','plain','More '+section);b.onclick=()=>{b.remove();more()};group.append(b)}
    }
    more()
   }
   if(!result.childElementCount)result.append(make('p','mut','No matches in this vault'))
  }
  q.oninput=list;list()
  d.onkeydown=e=>{
   const a=[q,...result.querySelectorAll('button')]
   if(e.key==='Enter'&&e.target===q){e.preventDefault();a[1]?.click()}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();a[(a.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+a.length)%a.length].focus()}
  }
  d.append(q,result,btn('Close',()=>{},d));d.showModal();q.focus()
 }
 document.addEventListener('keydown',e=>{
  if(e.isComposing||document.querySelector('dialog[open]'))return
  const hot=e.ctrlKey||e.metaKey,k=e.key.toLowerCase()
  if(hot&&k==='k'){e.preventDefault();search();return}
  if(e.target.closest('input,select,textarea,[contenteditable]'))return
  const el=target(e.target)
  if(el&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){
   e.preventDefault();const r=el.getBoundingClientRect();context(el,{x:r.left+15,y:r.bottom});return
  }
  if(hot&&k==='n'){
   if($('atlas')||archive&&!notesOpen&&!todoOpen)return
   e.preventDefault()
   if(notesOpen){if(!demo)create(chosen.size?selectionDir():parent(current?.path||'')||selectedBook)}
   else if(todoOpen)$('todoInput').focus()
   else edit()
   return
  }
  if(hot&&k==='z'&&!e.shiftKey){
   e.preventDefault()
   if(notesOpen&&!demo)undoMove()
   else if(todoOpen&&removed)restoreTodo(removed)
   else if(!notesOpen&&!todoOpen&&!$('atlas'))undo()
   return
  }
  if(k==='escape')resetTree()
  if(!el)return
  if(k==='f2'||k==='delete'){
   e.preventDefault()
   if(el.dataset.item)el.querySelector(k==='f2'?'.label':'.remove')?.click()
   else if(el.dataset.taskId&&k==='delete')trashTask(task(el.dataset.taskId))
   else if(path(el)&&!demo){
    if(!chosen.has(path(el)))pick(path(el))
    if(k==='delete')trash(roots());else if(roots().length===1)rename(path(el))
   }
  }
 },true)
 let clearing=false
 function clearSession(){clearing=true;for(const k of Object.keys(localStorage))if(k.startsWith(profile)&&k.endsWith('.last'))localStorage.removeItem(k)}
 const resumes=()=>get('resume')==='yes'
 function remember(){
  if(!resumes()||clearing)return
  const page=$('atlas')?'map':notesOpen?'notes':todoOpen?'todo':archive?'archive':'tasks'
  put('last',JSON.stringify({page,book:demo?'':selectedBook,note:demo?'':current?.path,collapsed:[...collapsed],filter,archiveSort,archiveKind,top:window.scrollY,tree:treeEl.scrollTop,reader:$('reader').scrollTop,desk:$('desk').scrollTop,md:$('md').scrollTop,box:$('box').scrollTop}))
 }
 function resume(on){put('resume',on?'yes':'no');if(on)remember();else localStorage.removeItem(scope+'last')}
 async function start(){
  table();tree();if(get('width'))width(Number(get('width')))
  window.addEventListener('pagehide',remember)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()})
  if(!resumes()||!get('last')||!['','#notes','#todo'].includes(location.hash))return
  const s=JSON.parse(get('last'));if(location.hash&&location.hash!=='#'+s.page&&s.page!=='map')return
  if(!enabled(s.page==='archive'?'tasks':s.page))return
  if(s.page==='notes'){
   selectedBook=s.book||'';demo=false
   if(!notesOpen){if(todoOpen)leaveTodo();notesOpen=true;hub.hidden=false;document.querySelector('main').hidden=true;render()}
   await reloadNotes(s.note);collapsed=new Set(s.collapsed);drawTree()
  }else if(s.page==='map')await openMap()
  else if(s.page==='todo')await openTodo()
  else{await page(s.page==='archive');filter=s.filter||{};archiveSort=s.archiveSort||archiveSort;archiveKind=s.archiveKind||'Tasks';render()}
  requestAnimationFrame(()=>{window.scrollTo(0,s.top);treeEl.scrollTop=s.tree;$('desk').scrollTop=s.desk||0;$('reader').scrollTop=s.reader;$('md').scrollTop=s.md;$('box').scrollTop=s.box})
 }
 return {clearSession,table,view,tree,resetTree,create,selection:()=>roots()[0],rename,renameFile,taken,start,resume,resumes,search}
})()
