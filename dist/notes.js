const hub=$('notes'),disk=!!window.initialRelay||hub.dataset.mode==='disk',folderIcon='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"><path d="M2 6a2 2 0 012-2h6l3 3h7a2 2 0 012 2v10a1 1 0 01-1 1H3a1 1 0 01-1-1zm0 4h20"/></svg>'
const sampleNotes=[{"path": "00 Start here.md", "text": "# Engineering notebook\n\n**Antlered Task Demo** \u00b7 December 2026\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## This week\n\n| Customer | Topic | Status |\n| --- | --- | --- |\n| Matrox | [[FX23 connector]] | Waiting |\n| Kontron | [[Design review]] | To do |\n| OPAL-RT | [[Load bank]] | On hold |\n\n## Follow-ups\n\n- [x] Review [[2026-12-08 Technical review]]\n- [ ] Prepare [[Sample request]]\n- [ ] Read [[2026-12-17 Weekly recap]]\n\n> Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Reference\n\n[[Connector families]] \u00b7 [[Thermal management]] \u00b7 [[Power resistors]]\n", "rev": "sample"}, {"path": "Customers/Kontron/Design review.md", "text": "# Design review\n\n*Customers / Kontron*\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Related notes\n\n[[Gap pads]] \u00b7 [[Thermal management]]\n", "rev": "sample"}, {"path": "Customers/Matrox/FX23 connector.md", "text": "# FX23 connector\n\n*Customers / Matrox*\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Related notes\n\n[[Connector families]] \u00b7 [[Signal integrity]]\n", "rev": "sample"}, {"path": "Customers/Matrox/Signal integrity.md", "text": "# Signal integrity\n\n*Customers / Matrox*\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Design notes\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n1. **Lorem ipsum** \u2014 dolor sit amet.\n2. *Consectetur* adipiscing elit.\n3. Sed do eiusmod tempor.\n\n```text\nA = lorem\nB = ipsum\nC = A + B\n```\n\n## Observations\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Related notes\n\n[[PCB footprint]] \u00b7 [[FX23 connector]]\n", "rev": "sample"}, {"path": "Customers/OPAL-RT/Load bank.md", "text": "# Load bank\n\n*Customers / OPAL-RT*\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Related notes\n\n[[Power resistors]] \u00b7 [[Pre-charge resistors]]\n", "rev": "sample"}, {"path": "Engineering/Connectors/PCB footprint.md", "text": "# PCB footprint\n\n*Engineering / Connectors*\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Design notes\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n1. **Lorem ipsum** \u2014 dolor sit amet.\n2. *Consectetur* adipiscing elit.\n3. Sed do eiusmod tempor.\n\n```text\nA = lorem\nB = ipsum\nC = A + B\n```\n\n## Observations\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Related notes\n\n[[FX23 connector]] \u00b7 [[Signal integrity]]\n", "rev": "sample"}, {"path": "Engineering/Power/Pre-charge resistors.md", "text": "# Pre-charge resistors\n\n*Engineering / Power*\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Design notes\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n1. **Lorem ipsum** \u2014 dolor sit amet.\n2. *Consectetur* adipiscing elit.\n3. Sed do eiusmod tempor.\n\n```text\nA = lorem\nB = ipsum\nC = A + B\n```\n\n## Observations\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Related notes\n\n[[Load bank]] \u00b7 [[Power resistors]]\n", "rev": "sample"}, {"path": "Engineering/Power/Thermal management.md", "text": "# Thermal management\n\n*Engineering / Power*\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Design notes\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n1. **Lorem ipsum** \u2014 dolor sit amet.\n2. *Consectetur* adipiscing elit.\n3. Sed do eiusmod tempor.\n\n```text\nA = lorem\nB = ipsum\nC = A + B\n```\n\n## Observations\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Related notes\n\n[[Gap pads]] \u00b7 [[Design review]]\n", "rev": "sample"}, {"path": "Manufacturers/Fujipoly/Gap pads.md", "text": "# Gap pads\n\n*Manufacturers / Fujipoly*\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Related notes\n\n[[Thermal management]] \u00b7 [[Design review]]\n", "rev": "sample"}, {"path": "Manufacturers/Hirose/Connector families.md", "text": "# Connector families\n\n*Manufacturers / Hirose*\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Related notes\n\n[[FX23 connector]] \u00b7 [[PCB footprint]]\n", "rev": "sample"}, {"path": "Manufacturers/Ohmite/Power resistors.md", "text": "# Power resistors\n\n*Manufacturers / Ohmite*\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Overview\n\n**Lorem ipsum** dolor sit amet. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n| Item | Description | Status |\n| --- | --- | --- |\n| A | Lorem ipsum | Waiting |\n| B | Dolor sit amet | Open |\n| C | Adipiscing elit | Complete |\n\n> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Related notes\n\n[[Load bank]] \u00b7 [[Pre-charge resistors]]\n", "rev": "sample"}, {"path": "Meetings/2026-12-08 Technical review.md", "text": "# 2026-12-08 Technical review\n\n*Meetings*\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Discussion\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n- Lorem ipsum dolor sit amet\n- Consectetur adipiscing elit\n  - Sed do eiusmod tempor\n  - Ut labore et dolore\n\n## Next steps\n\n- [x] Lorem ipsum\n- [ ] Dolor sit amet\n- [ ] Consectetur adipiscing elit\n\n> Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Related notes\n\n[[Load bank]] \u00b7 [[Customer visit]]\n", "rev": "sample"}, {"path": "Meetings/2026-12-15 R\u00e9union de suivi.md", "text": "# 2026-12-15 R\u00e9union de suivi\n\n*Meetings*\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Discussion\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n- Lorem ipsum dolor sit amet\n- Consectetur adipiscing elit\n  - Sed do eiusmod tempor\n  - Ut labore et dolore\n\n## Next steps\n\n- [x] Lorem ipsum\n- [ ] Dolor sit amet\n- [ ] Consectetur adipiscing elit\n\n> Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Related notes\n\n[[FX23 connector]] \u00b7 [[Connector families]]\n", "rev": "sample"}, {"path": "Meetings/2026-12-17 Weekly recap.md", "text": "# 2026-12-17 Weekly recap\n\n*Meetings*\n\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Discussion\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n- Lorem ipsum dolor sit amet\n- Consectetur adipiscing elit\n  - Sed do eiusmod tempor\n  - Ut labore et dolore\n\n## Next steps\n\n- [x] Lorem ipsum\n- [ ] Dolor sit amet\n- [ ] Consectetur adipiscing elit\n\n> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n## Related notes\n\n[[Design review]] \u00b7 [[2026-12-15 R\u00e9union de suivi]]\n", "rev": "sample"}, {"path": "Templates/Customer visit.md", "text": "# Customer visit\n\n*Templates*\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Discussion\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n- Lorem ipsum dolor sit amet\n- Consectetur adipiscing elit\n  - Sed do eiusmod tempor\n  - Ut labore et dolore\n\n## Next steps\n\n- [x] Lorem ipsum\n- [ ] Dolor sit amet\n- [ ] Consectetur adipiscing elit\n\n> Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\n## Related notes\n\n[[Sample request]] \u00b7 [[2026-12-08 Technical review]]\n", "rev": "sample"}, {"path": "Templates/Sample request.md", "text": "# Sample request\n\n*Templates*\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.\n\n## Discussion\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n\n- Lorem ipsum dolor sit amet\n- Consectetur adipiscing elit\n  - Sed do eiusmod tempor\n  - Ut labore et dolore\n\n## Next steps\n\n- [x] Lorem ipsum\n- [ ] Dolor sit amet\n- [ ] Consectetur adipiscing elit\n\n> Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\n## Related notes\n\n[[Gap pads]] \u00b7 [[Customer visit]]\n", "rev": "sample"}]
let demo=false,notes=[],current=null,editing=false,dirty=false,busy=false,dbPromise,collapsed=new Set()
const glyph=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const paneIcon=glyph('M3 4h18v16H3zM10 4v16'),plus=glyph('M12 5v14M5 12h14'),docIcon=glyph('M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4')
function tool(id,title,icon){return '<button class="plain" id="'+id+'" aria-label="'+title+'" title="'+title+'">'+icon+'</button>'}
hub.innerHTML='<div id=workspace><aside id=shelf aria-label="Note navigator"><div class="row notebookBar"><select id=collection aria-label="Notebook"><option value=personal>My notes</option><option value=demo>Demo notebook</option></select>'+tool('createNote','New note',plus)+tool('hideTree','Hide sidebar',paneIcon)+'</div><div class=search>'+i('search')+'<input type=search id=findNotes aria-label="Search notes" placeholder="Search notes"></div><div class="row filesBar"><b>Files</b><span id=totalNotes></span><span class=grow></span>'+tool('foldAll','Collapse all folders','')+'</div><div id=tree></div><div class="row shelfFoot"><small id=locationNote class=mut>'+(replicaApp.local?'On this device':disk?'Server folder':'Saved in this browser')+'</small><span class=grow></span>'+tool('refreshNotes','Refresh notes',glyph('M20 10a8 8 0 1 0-1 7M20 4v6h-6'))+tool('importBtn','Import notes',glyph('M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6'))+tool('exportNotes','Export ZIP',glyph('M12 3v13m-5-5 5 5 5-5M4 14v6h16v-6'))+'</div></aside><div id=desk><div id=blank><div class=drop>'+folderIcon+'<h2>Drop a Markdown folder here</h2><p class=mut>Bring in your .md files and subfolders. Existing paths are skipped.</p><div class=row><button onclick="pick(true)">Choose folder</button><button onclick="pick(false)">Choose files</button></div></div></div><div id=paper hidden><div id=noteTools class=row><small class=mut id=crumb></small><input id=path placeholder="Folder/Note title.md" aria-label="Note path"><button id=noteMenu class=plain title="Note actions" aria-label="Note actions" hidden>•••</button><button id=cancelNote>Cancel</button>'+tool('downloadNote','Download Markdown',glyph('M12 3v13m-5-5 5 5 5-5M4 14v6h16v-6'))+'<button id=previewNote>Preview</button><button id=editNote>'+glyph('M4 16 16 4l4 4L8 20H4zM13 7l4 4')+'Edit</button><button id=saveNote class=primary>Save</button></div><textarea id=md aria-label="Markdown text" placeholder="Write in Markdown…"></textarea><article id=reader></article><div class=info id=noteInfo></div></div></div></div><input id=folderPick type=file webkitdirectory multiple hidden><input id=filePick type=file multiple accept=".md,.markdown" hidden>'
// Preserve the original bytes of the leading YAML block, including BOM and line endings.
function noteParts(text){
 const raw=String(text??'')
 const match=/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)(?:^---|^\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(raw)
 if(match&&match.index===0){
  try{
   const data=jsyaml.load(match[1],{schema:jsyaml.CORE_SCHEMA})
   if(data&&typeof data==='object'&&!Array.isArray(data))
    return {head:match[0],yaml:match[1],body:raw.slice(match[0].length)}
  }catch{}
 }
 return {head:raw.startsWith('\ufeff')?'\ufeff':'',yaml:'',body:raw.replace(/^\ufeff/,'')}
}
const noteBody=text=>noteParts(text).body
function joinNote(original,body){
 const {head}=noteParts(original)
 return head+(head.endsWith('---')||head.endsWith('...')?'\n':'')+body
}
const properties=document.createElement('details')
properties.id='properties'
properties.innerHTML='<summary>Properties</summary><pre></pre>'
$('noteTools').after(properties)
function showProperties(){
 const raw=noteParts(current.text).yaml
 properties.open=false;properties.hidden=!raw
 properties.querySelector('pre').textContent=raw
}
function restoreBook(entry){
 if(entry.folders)db.folders=[...new Set([...(db.folders||[]),...entry.folders])]
 db.notebooks=[...new Set([...(db.notebooks||[]),...(entry.removed||[])])]
 db.bookTrash=(db.bookTrash||[]).filter(v=>v!==entry)
 // An old note must not silently override work completed since deletion.
 for(const v of todos())if(v.source&&entry.paths.some(p=>N(p,false)===v.source.note)){
  const n=initialRelay.notes[v.source.note.slice(5)]
  const check=n&&checklist(n.text).find(m=>m.label===v.source.label&&m.index>=0)
  if(!check||check.done!==v.done){delete v.source;notify('Kept to-do status · checkbox sync detached')}
 }
}
function inNoteTrash(path){return (db.bookTrash||[]).some(b=>b.paths.includes(path))}
async function storeNotes(incoming,sample=demo){
 if(sample)return readWriteNotes(incoming,true)
 if(incoming){
  if(incoming.some(n=>inNoteTrash(n.path)))throw Error('This path belongs to a deleted notebook. Restore it or use another name.')
  return readWriteNotes(incoming,false)
 }
 const hidden=new Set((db.bookTrash||[]).flatMap(b=>b.paths))
 return (await readWriteNotes(undefined,false)).filter(n=>!hidden.has(n.path))
}
let selectedBook='',bookFolders=[]
async function newNotebook(){
 bookOptions()
 if(!await canSwitch())return
 const name=await relayDialog({title:'New notebook',field:'Notebook name',accept:'Create notebook',icon:'edit'})
 if(!name)return
 if(name.includes('/')||!validPath(name+'/a.md')||['My notes','Demo notebook',...bookFolders,...(db.bookTrash||[]).map(x=>x.name.replace(/\/$/,''))].some(x=>x.toLowerCase()===name.toLowerCase()))
  return relayNotice('Choose another name','Use a unique folder name without slashes, colons or a leading dot.')
 ;(db.notebooks??=[]).push(name)
 save('Notebook created');bookOptions()
 await switchBook('folder:'+name)
 history.replaceState(null,'',location.pathname+location.search+'#notes')
}
function bookOptions(){
 bookFolders=[...new Set([...(db.notebooks||[]),...(db.folders||[]).map(p=>p.split("/")[0]),...Object.keys(window.initialRelay?.notes||{}).filter(p=>p.includes('/')&&!inNoteTrash(p)).map(p=>p.split('/')[0])])].sort()
 if(!bookFolders.includes(selectedBook))selectedBook=''

 const picker=$('collection')
 picker.replaceChildren(new Option('My notes','personal'))
 if(inWork&&!db.demoDeleted)picker.add(new Option('Demo notebook','demo'))
 for(const name of bookFolders)picker.add(new Option(name,'folder:'+name))
 picker.add(new Option('＋ New notebook','new'))
 picker.value=demo?'demo':selectedBook?'folder:'+selectedBook:'personal'
}
function manageBooks(){
 if(busy||writeFailed)return relayNotice('Not ready','Finish saving or resolve the workspace conflict first.')
 if(editing&&dirty)return relayNotice('Unsaved note','Save or cancel your draft before managing notebooks.')
 show('Manage notebooks','<div id="bookRows"></div><small class="mut">Deleted notebooks can be restored here. Original Markdown files stay in storage.</small>')
 const host=$('bookRows')
 const row=(name,label,fn)=>{
  const el=document.createElement('div'),caption=document.createElement('span')
  el.className='vRow';caption.textContent=name
  const b=actionButton(label,fn,'plain')
  b.setAttribute('aria-label',label+' '+name)
  el.append(caption,b);host.append(el)
 }
 async function refreshBooks(message){
  closeDlg()
  if(demo&&db.demoDeleted){
   demo=false;history.replaceState(null,'',location.pathname+location.search+'#notes')
   $('locationNote').textContent=replicaApp.local?'On this device':disk?'Server folder':'Saved in this browser'
   $('importBtn').hidden=false
  }
  bookOptions();$('findNotes').value='';collapsed.clear()
  current=null;editing=dirty=false;notes=[];drawTree();displayNote();save(message)
  await runNotes(()=>reloadNotes())
 }
 if(inWork&&!db.demoDeleted)row('Demo notebook','Delete',async()=>{
  if(!await relayDialog({title:'Delete demo notebook?',message:'Remove the sample notes from Work. Your own notes, tasks and to-dos stay in place. Demo edits are temporary.',icon:'trash',danger:true,accept:'Delete notebook'}))return
  db.demoDeleted=true
  await refreshBooks('Demo notebook deleted')
 })
 host.append(actionButton('＋ New notebook',()=>{closeDlg();newNotebook()}))
 const personal=Object.keys(window.initialRelay?.notes||{}).filter(p=>!inNoteTrash(p))
 if(personal.length||bookFolders.length){
  for(const folder of [...(personal.length?[null]:[]),...bookFolders]){
   const paths=personal.filter(n=>folder?n.startsWith(folder+'/'):!n.includes('/'));if(!folder&&!paths.length)continue
   const name=folder?folder+'/':'Root notes only'
   row(name+' · '+paths.length,'Delete',async()=>{
    if(!await relayDialog({title:'Delete notebook?',detail:name,message:'Move '+paths.length+(paths.length===1?' note':' notes')+' to Deleted notebooks in Antlered Task. The original files stay in storage. Linked tasks and to-dos remain.',icon:'trash',danger:true,accept:'Delete notebook'}))return
    const removed=(db.notebooks||[]).filter(x=>folder?x===folder:paths.some(p=>p.startsWith(x+'/')))
    db.notebooks=(db.notebooks||[]).filter(x=>!removed.includes(x))
    const folders=(db.folders||[]).filter(f=>folder&&(f===folder||f.startsWith(folder+'/')));db.folders=(db.folders||[]).filter(f=>!folders.includes(f));(db.bookTrash??=[]).push({name,paths,removed,folders,at:date()})
    await refreshBooks('Notebook moved to trash')
   })
   if(folder)host.lastChild.insertBefore(actionButton('Rename',()=>renameBook(folder,paths),'plain'),host.lastChild.lastChild)
  }
 }
 if(db.demoDeleted||db.bookTrash?.length){
  const h=document.createElement('h3');h.textContent='Deleted notebooks';host.append(h)
  if(db.demoDeleted&&inWork)row('Demo notebook','Restore',()=>{delete db.demoDeleted;refreshBooks('Demo notebook restored')})
  for(const entry of db.bookTrash||[])row(entry.name+' · '+entry.paths.length,'Restore',()=>{
   restoreBook(entry);refreshBooks('Notebook restored')
  })
 }
 if(!host.childElementCount)host.textContent='No notebooks to delete.'
}

$('collection').insertAdjacentHTML('afterend',tool('manageBooks','Manage notebooks',i('more')))
$('manageBooks').onclick=manageBooks
const phone=matchMedia('(max-width:560px)')
$('desk').prepend($('noteTools'))
$('noteTools').insertAdjacentHTML('afterbegin',tool('showTree','Show sidebar',paneIcon))
function sidebar(hide){
 hub.classList.toggle('folded',hide)
 $('shelf').inert=hide
 $('desk').inert=phone.matches&&!hide
 $('showTree').hidden=!hide
 if(!phone.matches)localStorage.setItem('relay.sidebar'+vaultSuffix,hide?'closed':'open')
}
$('hideTree').onclick=()=>sidebar(true)
$('showTree').onclick=()=>sidebar(false)
function layoutNotes(){sidebar(phone.matches?!!current:localStorage.getItem('relay.sidebar'+vaultSuffix)==='closed')}
phone.addEventListener('change',layoutNotes)
layoutNotes()
function foldLabel(){
 const list=$('tree').querySelectorAll('details'),open=$('tree').querySelector('details[open]'),btn=$('foldAll')
 btn.hidden=!list.length
 btn.title=open?'Collapse all folders':'Expand all folders'
 btn.setAttribute('aria-label',btn.title)
 btn.innerHTML=glyph(open?'M7 3l5 5 5-5M7 21l5-5 5 5':'M7 9l5-5 5 5M7 15l5 5 5-5')
}
$('foldAll').onclick=()=>{
 const expand=!$('tree').querySelector('details[open]')
 for(let d of $('tree').querySelectorAll('details'))d.open=expand
 foldLabel()
}
function revealNote(){
 if(!current)return
 let segments=current.path.split('/');segments.pop()
 while(segments.length){collapsed.delete(segments.join('/'));segments.pop()}
}
async function leaveNotes(){if(!await canSwitch())return false;if(location.hash)history.replaceState(null,'',location.pathname+location.search);notesOpen=false;hub.hidden=true;document.querySelector('main').hidden=false;editing=dirty=false;return true}
async function canSwitch(){if(dirty&&editing&&!demo)await flushDraft(false);return !busy&&(!dirty||await relayDialog({title:'Discard note changes?',detail:$('path').value||'Untitled note',message:'Unsaved changes to this note will be lost.',icon:'edit',danger:true,cancel:'Keep editing',accept:'Discard changes'}))}
function openNotes(){if($('atlas')){leaveMap();render()}if(!enabled('notes'))return;if(todoOpen)leaveTodo();if(notesOpen)return;notesOpen=true;hub.hidden=false;document.querySelector('main').hidden=true;render();refreshNotes()}
function validPath(p){return /\.(md|markdown)$/i.test(p)&&p.split('/').every(s=>s&&!s.startsWith('.')&&s===s.trim()&&!/[\\:\x00-\x1f]/.test(s))}
async function readWriteNotes(incoming,sample=demo){
if(sample){
 if(!incoming)return structuredClone(sampleNotes)
 for(let n of incoming){
 let pos=sampleNotes.findIndex(item=>item.path===n.path)
 if(pos>=0&&!n.rev)throw Error('This name is already in use.')
 sampleNotes[pos<0?sampleNotes.length:pos]={...n,rev:'sample'}
 }
 return
}
return replicaApp.notes(incoming)
}
async function reloadNotes(path=current?.path){
bookOptions()
notes=await storeNotes()
if(selectedBook&&!demo)notes=notes.filter(n=>n.path.startsWith(selectedBook+'/'))
notes.sort((a,b)=>a.path.localeCompare(b.path,undefined,{numeric:true,sensitivity:'base'}))
pullChecks();current=notes.find(n=>n.path===path)||notes[0]||null;editing=false;dirty=false;revealNote();drawTree();displayNote()
}
async function runNotes(fn){if(busy)return;busy=true;hub.inert=true;try{await fn()}catch(e){await relayNotice('Notes couldn’t finish that action',e.message)}finally{busy=false;hub.inert=false}}
async function refreshNotes(){if(await canSwitch())runNotes(()=>reloadNotes())}
function drawTree(){
$('totalNotes').textContent=notes.length;$('exportNotes').disabled=!notes.length
let query=$('findNotes').value.toLowerCase().trim(),root=new Map(),tree=$('tree');tree.replaceChildren()
if(!demo&&!query)for(const dir of [...(db.folders||[]),...(db.notebooks||[])]){
 if(selectedBook&&!dir.startsWith(selectedBook+'/'))continue
 let node=root
 for(const f of dir.split('/').slice(selectedBook?1:0)){if(!node.has(f))node.set(f,new Map());node=node.get(f)}
}
for(let n of notes){if(query&&!(n.path+' '+noteBody(n.text)).toLowerCase().includes(query))continue
let node=root,parts=n.path.split('/'),name=parts.pop()
if(selectedBook&&!demo)parts.shift()
for(let f of parts){if(!node.has(f))node.set(f,new Map());node=node.get(f)}node.set(name,n)}
function add(node,parent,prefix){
for(let [name,v] of [...node].sort((a,b)=>demo&&!prefix?0:Number(b[1] instanceof Map)-Number(a[1] instanceof Map))){
if(v instanceof Map){let d=document.createElement('details'),key=prefix+name;d.open=!!query||!collapsed.has(key);d.innerHTML='<summary>'+folderIcon+'<span>'+esc(name)+'</span>'+'</summary><div></div>';d.firstChild.title=name;d.firstChild.dataset.dir=key;d.ontoggle=()=>{foldLabel();if(!query&&d.isConnected){if(d.open)collapsed.delete(key);else collapsed.add(key)}};parent.append(d);add(v,d.lastChild,key+'/')}
else{let b=document.createElement('button');b.className=current===v?'selected':'';b.title=v.path;b.dataset.file=v.path;b.innerHTML=docIcon+'<span>'+esc(name.replace(/\.(md|markdown)$/i,''))+'</span>';b.onclick=()=>selectNote(v);parent.append(b)}
}}
add(root,tree,selectedBook&&!demo?selectedBook+'/':'');foldLabel();window.workflow?.tree();if(!root.size)tree.textContent=notes.length?'No matching notes':'No notes yet'
}
async function selectNote(n){if(!await canSwitch())return;current=n;editing=false;dirty=false;revealNote();drawTree();displayNote();$('tree').querySelector('.selected')?.scrollIntoView({block:'nearest'});if(phone.matches&&n)sidebar(true)}
function displayNote(){
if($('noteTags'))$('noteTags').hidden=!current||!editing||demo
updateNoteTools()
hub.classList.toggle('writing',editing)
$('blank').hidden=!!current;$('paper').hidden=!current
$('noteTools').classList.toggle('empty',!current)
if(!current)return
$('noteMenu').hidden=demo||!current.rev
$('path').value=current.path;$('crumb').title=current.path;$('crumb').textContent=current.path.replace(/\.(md|markdown)$/i,'').split('/').join('  /  ');showProperties();$('md').value=noteBody(current.text);$('path').hidden=!editing||!!current.rev;$('crumb').hidden=!$('path').hidden
for(let k of ['cancelNote','saveNote','previewNote'])$(k).hidden=!editing
$('downloadNote').hidden=$('editNote').hidden=editing
setPreview(!editing);window.trialDisplay?.()
}
function setPreview(v){
$('md').hidden=v;$('reader').hidden=!v;$('previewNote').textContent=v?'Write':'Preview'
if(v){try{renderMarkdown($('md').value)}catch{$('reader').textContent=$('md').value}$('reader').scrollTop=0}
$('noteInfo').textContent=editing?'Ctrl / ⌘ + S to save · Markdown':(demo?'Demo · Changes last until reload · ':disk?'Server folder · ':'Browser copy · ')+current.path
}
function renderMarkdown(text,target=$('reader')){
let template=document.createElement('template')
template.innerHTML=marked.parse(text.replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]+))?\]\]/g,(_,target,label)=>'['+(label||target)+'](wiki:'+encodeURIComponent(target)+')'))
let allowed=new Set('P H1 H2 H3 H4 H5 H6 STRONG EM DEL BLOCKQUOTE UL OL LI TABLE THEAD TBODY TR TH TD PRE CODE HR BR A INPUT IMG'.split(' '))
function clean(n){
if(n.nodeType===3)return document.createTextNode(n.data)
if(n.nodeType!==1||!allowed.has(n.tagName))return document.createTextNode(n.textContent)
if(n.tagName==='IMG')return document.createTextNode('[Image: '+(n.getAttribute('alt')||n.getAttribute('src')||'')+']')
let a=document.createElement(n.tagName)
if(n.tagName==='INPUT'){a.type='checkbox';a.checked=n.hasAttribute('checked');a.disabled=true}
if(n.tagName==='A'){let href=n.getAttribute('href')||''
if(/^https?:\/\//i.test(href)){a.href=href;a.target='_blank';a.rel='noopener noreferrer'}
else if(target===$('reader')){a.href='#';a.onclick=e=>{e.preventDefault();followNote(href)}}}
for(let child of n.childNodes)a.append(clean(child));return a
}
target.replaceChildren(...Array.from(template.content.childNodes,clean));if(target===$('reader'))bindReader()
}
function followNote(ref){
let path;try{path=decodeURIComponent(ref.replace(/^wiki:/,'')).split('#')[0]}catch{return}
const norm=s=>s.toLowerCase().replace(/\.(md|markdown)$/i,'')
let segments=path.startsWith('/')?[]:current.path.split('/').slice(0,-1)
for(let p of path.split('/'))if(p==='..')segments.pop();else if(p&&p!=='.')segments.push(p)
let found=notes.find(n=>norm(n.path)===norm(segments.join('/')))||notes.find(n=>norm(n.path)===norm(path))
if(!found){let matches=notes.filter(n=>norm(n.path).endsWith('/'+norm(path)));if(matches.length===1)found=matches[0]}
if(found)selectNote(found);else if(selectedBook&&Object.keys(window.initialRelay.notes).some(p=>norm(p)===norm(segments.join('/'))&&!inNoteTrash(p)))jump('note:'+Object.keys(window.initialRelay.notes).find(p=>norm(p)===norm(segments.join('/'))));else notify('Link missing or ambiguous')
}
$('findNotes').oninput=drawTree;$('refreshNotes').onclick=refreshNotes
$('createNote').onclick=async()=>{const picked=window.workflow?.selection()
if(!demo&&picked&&!Object.hasOwn(initialRelay.notes,picked))return workflow.create(picked)
if(!await canSwitch())return;let prefix=current?.path.split('/').slice(0,-1).join('/')||selectedBook;current={path:prefix?prefix+'/':'',text:'',rev:null};editing=true;dirty=false;if(phone.matches)sidebar(true);displayNote();$('path').focus()}
$('editNote').onclick=()=>{editing=true;displayNote();$('md').focus()}
$('cancelNote').onclick=()=>selectNote(current.rev?current:notes[0]||null)
$('previewNote').onclick=()=>setPreview(!$('md').hidden)
$('md').oninput=$('path').oninput=()=>{dirty=true;$('noteInfo').textContent='Unsaved changes · Ctrl / ⌘ + S to save'}
function saveNote(){return demo?saveSample():flushDraft(true)}
function saveSample(){
if(!editing||busy)return
let path=$('path').value.trim();if(!path.match(/\.(md|markdown)$/i))path+='.md'
if(!validPath(path))return relayNotice('Check the note name','Use a path like Projects/Meeting.md. Avoid hidden folders and empty names.').then(()=>$('path').focus())
let text=$('md').value
if(current.text.includes('\r\n'))text=text.replace(/\n/g,'\r\n')
text=joinNote(current.text,text)
runNotes(async()=>{await storeNotes([{path,text,rev:current.rev}]);$('findNotes').value='';await reloadNotes(path);notify('Note saved')})
}
$('saveNote').onclick=saveNote
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
window.addEventListener('keydown',e=>{if(!document.querySelector('dialog[open]')&&notesOpen&&editing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveNote()}})
function pick(folder){closeDlg();$(folder?'folderPick':'filePick').click()}
$('importBtn').onclick=()=>show('Import Markdown','<p>Drop files or folders into Notes, or choose them below. Existing files are skipped.</p><div class=row><button onclick="pick(true)">Choose folder</button><button onclick="pick(false)">Choose files</button></div>')
async function collect(entry,out){
if(!entry||entry.name.startsWith('.'))return
if(entry.isFile){if(/\.(md|markdown)$/i.test(entry.name))out.push([entry.fullPath.slice(1),await new Promise((ok,no)=>entry.file(ok,no))]);return}
let reader=entry.createReader();while(true){let batch=await new Promise((ok,no)=>reader.readEntries(ok,no));if(!batch.length)break;for(let item of batch)await collect(item,out)}
}
async function ingest(files){
let seen=new Set(notes.map(n=>n.path.toLowerCase())),added=[],skipped=0
for(let [path,file] of files){
if(selectedBook&&!path.startsWith(selectedBook+'/'))path=selectedBook+'/'+path
if(!/\.(md|markdown)$/i.test(path))continue
if(!validPath(path)||seen.has(path.toLowerCase())){skipped++;continue}
let text;try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer())}catch{skipped++;continue}
seen.add(path.toLowerCase());added.push({path,text,rev:null})
}
if(!added.length)return relayNotice('No new Markdown notes',skipped+' skipped. Existing notes are unchanged.','info')
if(!await relayDialog({title:'Import '+added.length+(added.length===1?' note?':' notes?'),message:'Add to '+(disk?'your server folder':'this browser')+'. Existing files will stay unchanged.'+(skipped?' '+skipped+' skipped.':''),icon:'import',accept:'Import'}))return
await storeNotes(added);$('findNotes').value='';await reloadNotes(added[0].path);notify(added.length+' notes imported')
}
for(let k of ['folderPick','filePick'])$(k).onchange=async e=>{let files=Array.from(e.target.files,f=>[f.webkitRelativePath||f.name,f]);e.target.value='';if(await canSwitch())runNotes(()=>ingest(files))}
window.addEventListener('dragover',e=>{if(notesOpen&&!demo&&e.dataTransfer.types.includes('Files')){e.preventDefault();hub.classList.add('drag')}})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)hub.classList.remove('drag')})
window.addEventListener('drop',async e=>{if(!notesOpen||!e.dataTransfer.types.includes('Files'))return;e.preventDefault();hub.classList.remove('drag');if(demo)return notify('Switch to My notes to import files')
let entries=Array.from(e.dataTransfer.items,x=>x.webkitGetAsEntry?.()).filter(Boolean),plain=Array.from(e.dataTransfer.files,f=>[f.name,f])
if(await canSwitch())runNotes(async()=>{let files=[];for(let entry of entries)await collect(entry,files);await ingest(entries.length?files:plain)})})
function saveBlob(blob,name){
 if(navigator.userAgent.includes('RelayAndroid/')){
  const reader=new FileReader()
  reader.onload=()=>{if(!window.prompt('RelaySave:'+encodeURIComponent(name),reader.result.split(',')[1]))notify('Export cancelled')}
  reader.readAsDataURL(blob);return
 }
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('downloadNote').onclick=()=>saveBlob(new Blob([current.text]),current.path.split('/').pop())
function notesZip(items){
let files=[],index=[],offset=0,size=0,encoder=new TextEncoder()
const table=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);return n})
const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
for(let note of items){
let name=encoder.encode(note.path),data=encoder.encode(note.text),crc=-1
for(let b of data)crc=(crc>>>8)^table[(crc^b)&255]
let fields=[20,0,0,8,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
let head=new Uint8Array([80,75,3,4,...fields]),entry=new Uint8Array([80,75,1,2,20,0,...fields,0,0,0,0,0,0,0,0,0,0,...u32(offset)])
files.push(head,name,data);index.push(entry,name);size+=entry.length+name.length;offset+=head.length+name.length+data.length
if(offset+size>=4294967295||name.length>65535||items.length>=65535)throw Error('Folder exceeds ZIP limits.')
}
return new Blob([...files,...index,new Uint8Array([80,75,5,6,0,0,0,0,...u16(items.length),...u16(items.length),...u32(size),...u32(offset),0,0])],{type:'application/zip'})
}
$('exportNotes').onclick=()=>runNotes(async()=>saveBlob(notesZip(notes),'Antlered Task-notes.zip'))

async function switchBook(value){if(!enabled('notes'))return;if(value==='demo'&&(!inWork||db.demoDeleted))value='personal';
 if(!await canSwitch()){bookOptions();return}
 selectedBook=value.startsWith('folder:')?value.slice(7):''
 demo=value==='demo'
 $('collection').value=value
 $('locationNote').textContent=demo?'Temporary edits':replicaApp.local?'On this device':disk?'Server folder':'Saved in this browser'
 $('importBtn').hidden=demo
 $('findNotes').value=''
 current=null;dirty=editing=false;collapsed.clear();window.workflow?.resetTree()
 if(demo)for(let name of ['Engineering','Manufacturers','Templates'])collapsed.add(name)
 if(phone.matches)sidebar(false);if(!notesOpen)openNotes();else refreshNotes()
}
$('collection').onchange=async e=>{if(e.target.value==="new")return newNotebook();await switchBook(e.target.value);history.replaceState(null,'',location.pathname+location.search+(demo?'#demo':'#notes'))}
function noteRoute(){if(location.hash==='#demo')switchBook('demo');else if(location.hash==='#notes')switchBook('personal')}
window.addEventListener('hashchange',noteRoute)
$('workspace').addEventListener('click',e=>{if(phone.matches&&e.target===$('workspace'))sidebar(true)})
window.addEventListener('keydown',e=>{if(notesOpen&&e.key==='Escape'&&!document.querySelector('dialog[open]')&&phone.matches)sidebar(true)})
