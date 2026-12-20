const taskImport=(()=>{
 const fields={
  requester:['Requester','Customer','Client','Company','Requested by','Account','Demandeur'],
  supplier:['Supplier','Manufacturer','Principal','Fournisseur','Vendor'],
  customer:['End customer','End user','OEM','Client final'],
  request:['Request','Task','Title','Subject','Description','Demande','Objet','Task description'],
  action:['Action taken','Action','Last action','Actions taken','Last action taken'],
  next:['Next steps','Next step','Next action','Current Status/ Next Steps','Follow up','Prochaine étape'],
  status:['Status','Task status','State','Statut'],
  waiting:['Waiting','Waiting?','En attente'],
  opened:['Open date','Opened','Date opened','Created','Created date','Start date'],
  closedAt:['Closed','Closed at','Closed date','Date closed','Completed at','Completion date','Completed'],
  updated:['Last update date','Last update','Updated','Last updated','Update date'],
  rf:['RepFabric','RF type','RF','Rep Fabric type'],
  parts:['Part numbers','Part number','Parts','PN','P/N','Part #','Part no'],
  urgent:['Urgent','Urgency','Priority','Urgence'],
  samples:['Samples outstanding','Sample','Samples','Sample required','Samples required','Sample outstanding'],
  tags:['Tags','Labels','Tag'],
  rfPending:['RF pending']
 }
 const norm=x=>String(x??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
 const txt=x=>typeof x==='string'?x:''
 const auto=headers=>{
  const used=new Set(),hasRequester=headers.some(x=>norm(x)==='requester')
  return headers.map(h=>{
   const k=norm(h)==='customer'&&hasRequester?'customer':Object.keys(fields).find(k=>fields[k].some(a=>norm(a)===norm(h)))
   if(!k||used.has(k))return ''
   used.add(k);return k
  })
 }
 const findHeader=rows=>{
  let best=-1,score=-1
  rows.slice(0,40).forEach((r,i)=>{
   if(!r?.length)return
   const keys=auto(r),n=keys.filter(Boolean).length+3*Number(keys.includes('requester'))+3*Number(keys.includes('request'))
   if(n>score){score=n;best=i}
  })
  return best
 }
 function dateCell(s,order){
  if(!s)return ''
  const m=s.match(/^(\d{1,4})[-./](\d{1,2})[-./](\d{1,4})(?:[T ]\d\d?:\d\d(?::\d\d(?:\.\d+)?)?Z?)?$/)
  if(!m)throw Error('Check date “'+s.slice(0,35)+'”')
  let [y,mo,d]=m[1].length===4?[m[1],m[2],m[3]]:[m[3],m[order==='mdy'?1:2],m[order==='mdy'?2:1]]
  if(y.length===2)y=(+y<70?'20':'19')+y
  const value=y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0')
  const test=new Date(value+'T00:00:00Z')
  if(!Number.isFinite(+test)||test.toISOString().slice(0,10)!==value)throw Error('Check date “'+s.slice(0,35)+'”')
  return value
 }
 function choice(s,sets,def,label){
  if(!s)return def
  for(const [value,aliases] of Object.entries(sets))if([value,...aliases].map(norm).includes(norm(s)))return value
  throw Error('Check '+label+' “'+s.slice(0,32)+'”')
 }
 const flag=(s,label)=>choice(s,{yes:['true','1','y','oui','x','high','urgent','required','outstanding','on'],no:['false','0','n','non','normal','low','none','no','off','non urgent','-']},'no',label)==='yes'
 const statusesMap={'To do':['open','active','in progress','new','à faire','en cours'],'Waiting':['pending','en attente'],'On hold':['paused','hold'],'Completed':['closed','done','complete','terminé','archived'],'Cancelled':['canceled','annulé']}
 const types={'None':['no','n/a','-','aucun'],'Opportunity':['opp','opportunité'],'Quote':['quotation','devis'],'PO':['purchase order','order']}
 const split=s=>[...new Set(s.split(/[,;\n]+/).map(v=>v.trim()).filter(Boolean))]
 function convert(o,today,order){
  const {requester='',supplier='',customer='',request='',action='',next=''}=o
  if(!requester||!request)throw Error('Missing '+(!requester?'requester':'request'))
  const status=choice(o.status,statusesMap,'','status')||(flag(o.waiting,'waiting')?'Waiting':o.closedAt||(typeof archive!=='undefined'&&archive)?'Completed':'To do')
  const rf=choice(o.rf,types,'None','RF type')
  const updated=dateCell(o.updated,order),opened=dateCell(o.opened,order)||updated||today
  if(updated&&updated<opened)throw Error('Update precedes open date')
  let closedAt=''
  if(o.closedAt){
   if(!['Completed','Cancelled'].includes(status))throw Error('Closed date on an active task')
   if(/^\d{4}-\d{2}-\d{2}[T ]\d\d:/.test(o.closedAt)){
    dateCell(o.closedAt.slice(0,10),order)
    if(!Number.isFinite(Date.parse(o.closedAt)))throw Error('Invalid closure time')
    closedAt=new Date(o.closedAt).toISOString()
   }else {
    const time=o.closedAt.match(/[ T](\d\d?:\d\d(?::\d\d)?)$/)
    closedAt=dateCell(o.closedAt,order)
    if(time)closedAt=new Date(closedAt+'T'+time[1].replace(/^(\d):/,'0$1:')).toISOString()
   }
  }
  return {...(closedAt?{closedAt}:{}),requester,supplier,customer,request,action,next,status,rf,opened,updated,urgent:flag(o.urgent,'urgent'),samples:flag(o.samples,'samples'),parts:split(o.parts||''),history:[],confirmed:rf!=='None'&&o.rfPending&&!flag(o.rfPending,'RF pending')?updated||opened:''}
 }
 const signature=t=>JSON.stringify([t.requester,t.supplier,t.request,[...(t.parts||[])].map(x=>x.toLowerCase()).sort().join('|')].map(v=>(v||'').trim().replace(/\s+/g,' ').toLowerCase()))
 function plan(rows,h,mapping,existing,today,order){
  const known=new Set(existing.map(signature)),batch=[]
  rows.forEach((cells,i)=>{
   if(i<=h||!cells?.some(Boolean))return
   const o={},item={row:i+1,o};batch.push(item)
   try{
    mapping.forEach((k,j)=>{if(k){if(cells[j]?.error)throw Error('Invalid cell in '+fields[k][0]);o[k]=txt(cells[j])}})
    item.task=convert(o,today,order);item.tags=split(o.tags||'')
    const key=signature(item.task)
    item.dup=known.has(key);known.add(key)
    item.take=!item.dup
   }catch(e){item.error=e.message}
  })
  return batch
 }
 function launch(){
  if(!enabled('tasks'))return
  show('Import tasks',`<div id="inbox">
    <label id="dropTasks">Choose a spreadsheet or drop it here
    <small>Excel (.xlsx, .xls) · CSV · ODS · up to 10 MB</small>
    <input id="sourceTasks" type="file" accept=".xlsx,.xls,.csv,.ods"></label>
    <div id="sourceTitle" hidden><b id="fileTitle"></b><button id="changeSource" class="plain">Change file</button></div>
    <div class="importOptions"><label id="sheetBox" hidden>Sheet<select id="sheetChoice"></select></label>
    <label id="delimBox" hidden>Separator<select id="separator"><option value="">Automatic</option><option value=",">Comma</option><option value=";">Semicolon</option><option value="tab">Tab</option></select></label>
    <label id="headBox" hidden>Header row<input id="headerRow" type="number" min="1" step="1"></label>
    <label id="dateBox" hidden>Text dates<select id="dateOrder"><option value="mdy">Month / Day / Year</option><option value="dmy">Day / Month / Year</option></select></label></div>
    <p id="readIssue" role="status"></p>
    <details id="matchFields" hidden><summary id="matchTitle">Match columns</summary><div id="mapped"></div></details>
    <div id="reviewRows" hidden><div class="row wrap"><strong id="totalIn" class="grow"></strong><select id="showRows" aria-label="Review rows"><option value="all">All rows</option><option value="issues">Skipped</option><option value="chosen">Selected</option></select></div>
    <div id="sampleRows"></div><div class="row" id="flip"><button id="prevIn">Previous</button><small id="pageIn" class="grow"></small><button id="nextIn">Next</button></div>
    <small id="notesIn"></small></div>
    <div class="row foot"><button id="abortIn">Cancel</button><div class="grow"></div><button class="primary" disabled id="applyIn">Import</button></div></div>`,false)
  const dlg=$('dlg'),root=$('inbox'),pick=$('sourceTasks'),drop=$('dropTasks'),issue=$('readIssue'),sheet=$('sheetChoice'),head=$('headerRow'),details=$('matchFields'),preview=$('reviewRows'),apply=$('applyIn')
  let worker,timeout,source,rows=[],mapping=[],batch=[],page=0,generation=0
  const quit=()=>{clearTimeout(timeout);worker?.terminate();generation++}
  dlg.addEventListener('close',quit,{once:true})
  $('abortIn').onclick=closeDlg
  function reset(msg=''){
   apply.disabled=true;apply.textContent='Import';batch=[];page=0
   preview.hidden=details.hidden=$('dateBox').hidden=$('headBox').hidden=true
   issue.textContent=msg
  }
  function runReader(message){
   clearTimeout(timeout);timeout=setTimeout(()=>{quit();reset('This sheet took too long to read. Try a smaller file.')},25000)
   worker.postMessage(message,message.bytes?[message.bytes]:[])
  }
  function readSheet(){
   reset('Reading sheet…');runReader({index:sheet.selectedIndex})
  }
  async function readFile(file,keep=false){
   if(!file)return
   quit();const ticket=generation
   source=file;drop.hidden=true;$('sourceTitle').hidden=false;$('fileTitle').textContent=file.name
   reset('Reading spreadsheet…')
   $('sheetBox').hidden=true
   const ext=file.name.split('.').pop().toLowerCase()
   $('delimBox').hidden=ext!=='csv'
   if(!keep)$('separator').value=''
   if(!['csv','xls','xlsx','ods'].includes(ext))return reset('Choose an Excel, CSV or ODS file.')
   if(!file.size||file.size>10485760)return reset('Choose a nonempty file up to 10 MB.')
   try{
    const bytes=await file.arrayBuffer()
    if(ticket!==generation||!root.isConnected)return
    worker=new Worker('sheetreader.js')
    worker.onerror=()=>{quit();reset('Could not open the file reader. Try reloading Antlered Task.')}
    worker.onmessage=({data})=>{
     if(!root.isConnected||ticket!==generation)return
     clearTimeout(timeout)
     if(data.error)return reset(data.error)
     if(data.names){
      sheet.replaceChildren(...data.names.map((n,i)=>new Option(n,String(i))))
      $('sheetBox').hidden=data.names.length<2;sheet.selectedIndex=0;readSheet();return
     }
     rows=data.rows
     const h=findHeader(rows)
     if(h<0)return reset('This worksheet is empty. Try another sheet.')
     head.max=rows.length;head.value=h+1
     $('headBox').hidden=$('dateBox').hidden=false
     mapColumns()
    }
    const sep=$('separator').value
    runReader({bytes,ext,sep:sep==='tab'?'\t':sep})
   }catch{reset('Unable to open that file. Please try another copy.')}
  }
  function mapColumns(){
   const h=Number(head.value)-1
   if(!rows[h]?.length){reset('Select a nonempty header row.');$('headBox').hidden=false;return}
   const width=rows.slice(h).reduce((max,r)=>Math.max(max,r?.length||0),0)
   const headers=Array.from({length:width},(_,i)=>txt(rows[h][i])||'Column '+(i+1))
   mapping=auto(headers)
   details.hidden=false;details.open=false
   $('mapped').replaceChildren(...headers.map((v,i)=>{
    const l=document.createElement('label'),s=document.createElement('select')
    l.textContent=v
    s.add(new Option('Skip column',''))
    for(const [key,list] of Object.entries(fields))s.add(new Option(key==='rf'?'RepFabric':list[0],key))
    s.value=mapping[i];s.onchange=()=>{mapping[i]=s.value;calculate()}
    l.append(s);return l
   }))
   calculate()
  }
  function calculate(){
   page=0;$('showRows').value='all';apply.disabled=true;apply.textContent='Import'
   preview.hidden=true;issue.textContent=archive?'Blank statuses default to Completed unless marked Waiting.':''
   const keys=mapping.filter(Boolean)
   $('matchTitle').textContent='Match columns · '+keys.length+' of '+mapping.length
   if(!keys.includes('requester')||!keys.includes('request')||new Set(keys).size!==keys.length){
    details.open=true;issue.textContent='Map Requester and Request. Use each field only once.';return
   }
   batch=plan(rows,+head.value-1,mapping,all(),day(date()),$('dateOrder').value)
   if(!batch.length){issue.textContent='No rows below this header.';return}
   preview.hidden=false;review()
  }
  function review(){
   const chosen=batch.filter(x=>x.take),dups=batch.filter(x=>x.dup).length,bad=batch.filter(x=>x.error).length
   const count=chosen.length,closedCount=chosen.filter(x=>closed(x.task)).length
   $('totalIn').textContent=count+' selected · '+dups+' possible duplicates · '+bad+' invalid'
   apply.textContent='Import '+count+' task'+(count===1?'':'s');apply.disabled=!count
   $('notesIn').textContent=(count-closedCount)+' active · '+closedCount+' to Archive. Existing tasks stay unchanged.'+(dups?' Same requester, supplier and request? Select the row to keep another copy.':'')+(chosen.some(x=>!x.o.opened)?' Missing open dates use the last update or today.':'')
   const mode=$('showRows').value,filtered=batch.filter(x=>mode==='all'||(mode==='chosen'?x.take:!x.take))
   const size=25
   page=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1))
   const pos=page*size,shown=filtered.slice(pos,pos+size)
   $('prevIn').disabled=!page;$('nextIn').disabled=pos+size>=filtered.length
   $('flip').hidden=filtered.length<=size
   $('pageIn').textContent=(pos+1)+'–'+(pos+shown.length)+' of '+filtered.length
   const box=$('sampleRows')
   box.innerHTML=shown.map((x,j)=>{
    const t=x.task||x.o
    return '<div class="impRow"><input type="checkbox" aria-label="Include row '+x.row+'" '+(x.take?'checked':'')+(x.error?' disabled':'')+'><small>'+x.row+'</small><details><summary><b>'+esc(t.requester||'—')+'</b> '+esc(t.supplier||'')+'<span>'+esc(t.request||'—')+esc(Array.isArray(t.parts)&&t.parts.length?' · '+t.parts.join(', '):'')+'</span></summary>'+Object.entries(x.o).filter(([k,v])=>v).map(([k,v])=>'<p><b>'+esc(fields[k][0])+'</b> '+esc(v)+'</p>').join('')+'</details><small class="'+(x.dup||x.error?'attention':'')+'">'+esc(x.error||(x.dup?'Possible duplicate':t.status))+'<br>'+esc(t.updated||t.opened||'')+'</small></div>'
   }).join('')||'<p>No matching rows</p>'
   box.querySelectorAll('input').forEach((check,j)=>check.onchange=()=>{shown[j].take=check.checked;review()})
  }
  pick.onchange=()=>{readFile(pick.files[0]);pick.value=''}
  $('changeSource').onclick=()=>pick.click()
  drop.ondragover=e=>e.preventDefault()
  drop.ondrop=e=>{e.preventDefault();e.stopPropagation();readFile(e.dataTransfer.files[0])}
  head.onchange=mapColumns;sheet.onchange=readSheet
  $('separator').onchange=()=>readFile(source,true)
  $('dateOrder').onchange=calculate
  $('showRows').onchange=()=>{page=0;review()}
  $('prevIn').onclick=()=>{page--;review();$('sampleRows').scrollTop=0}
  $('nextIn').onclick=()=>{page++;review();$('sampleRows').scrollTop=0}
  apply.onclick=()=>{
   if(apply.disabled)return
   const list=batch.filter(x=>x.take&&!x.error)
   if(!list.length)return
   apply.disabled=true
   const snapshot=checkpoint()
   const importBatch=new Date().toISOString()
   for(const x of list){
    const t={...x.task,importBatch,id:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
    all().push(t)
    if(x.tags.length)graph().labels[T(t)]=x.tags
   }
   before(snapshot);closeDlg();filter={};$('q').value='';archive=list.every(x=>closed(x.task))
   if(typeof archiveKind!=='undefined')archiveKind='Tasks'
   save(list.length+' imported · Undo available')
  }
 }
 return {launch,auto,plan,findHeader}
})()
