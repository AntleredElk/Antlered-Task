const replicaApp=(()=>{
 const el=id=>document.getElementById(id),copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const id=new URLSearchParams(location.search).get('vault')||'work'
 let cache,store,seq=0,inflight=false,ready=false,dirtyDisk=0,account={},camera,mode,paused=false,again=false
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})
 async function api(path,data={}){
  const r=await fetch(path,{method:'POST',headers:{'X-Relay':'notes','Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
  const json=await r.json()
  if(!r.ok)throw Object.assign(Error(json.error||'Server error'),{status:r.status})
  return json
 }
 const badge=t=>el('syncState').textContent=t
 const active=()=>store.v[id]
 const persist=()=>new Promise((resolve,reject)=>{
  dirtyDisk++
  const tx=cache.transaction('copy','readwrite')
  tx.objectStore('copy').put(store,'owner')
  tx.oncomplete=()=>{dirtyDisk--;if(ready)writing=!!dirtyDisk;resolve()}
  tx.onabort=()=>{dirtyDisk--;if(ready)writeFailed=true;badge('Storage full');reject(tx.error)}
 })
 const lastDone=new Map()
 function track(items){lastDone.clear();function visit(list){for(const t of list){lastDone.set(t.id,t.done);visit(t.children)}}visit(items)}
 function stampChecks(){
  const checked=[]
  // Compare with the last local save, including offline changes and nested checkboxes.
  walkItems(todoState.items,t=>{
   if(t.done&&lastDone.get(t.id)===false){t.completedAt=new Date().toISOString();checked.push(t.id)}
   if(!t.done)delete t.completedAt
   lastDone.set(t.id,t.done)
  })
  if(checked.length)completionEffect(checked,todoState.items.every(t=>t.done))
 }
 function save(){
  if(!ready)return
  const v=active()
  stampChecks()
  v.local.db=db;v.local.todoState=todoState
  v.pending=true;seq++;writing=true;badge('Pending')
  return persist()
 }
 async function noteStore(rows){
  const data=active().local.notes
  if(ready)initialRelay.notes=data
  if(!rows)return Object.entries(data).map(([path,n])=>({path,...copy(n),rev:JSON.stringify(n)}))
  const seen=new Set()
  for(const n of rows){
   if(seen.has(n.path)||(Object.hasOwn(data,n.path)?JSON.stringify(data[n.path]):null)!==n.rev)throw Error('Note changed. Copy your draft before refreshing.')
   seen.add(n.path)
  }
  for(const n of rows){
   data[n.path]={text:n.text,needs:copy(n.needs||[])}
   n.rev=JSON.stringify(data[n.path])
  }
  await save()
 }
 function latestLook(){
  const key='relay.selection.appearance.v1'
  let current=JSON.parse(localStorage.getItem(key)||'null'),modified=false
  for(const vault of [active(),...Object.values(store.v)]){
   const data=vault?.local?.db
   if(data&&(!current||(data.theme?.changedAt||0)>(current.theme?.changedAt||0))){
    current={dark:!!data.dark,theme:data.theme||{}};modified=true
   }
  }
  if(modified)localStorage.setItem(key,JSON.stringify(current))
  return modified
 }
 function apply(){
  const v=active()
  initialRelay.notes=v.local.notes;db=v.local.db;todoState=v.local.todoState;track(todoState.items)
  previous=null
  latestLook()
  render()
  if(todoOpen)drawTodos()
  el('atlas')?.refreshData?.()
  bookOptions();if(notesOpen&&!demo)reloadNotes()
 }
 function occupied(){return ready&&(busy||dirty||editing||inlineDraft||document.querySelector('#box textarea')||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select,[contenteditable]'))}
 async function sync(){
  if(inflight||paused)return
  inflight=true
  try{
   const known=Object.fromEntries(Object.entries(store.v).map(([k,v])=>[k,v.rev]))
   const result=await api('/sync/pull',{known})
   store.vaults=result.vaults
   if(ready)initialRelay.vaults=store.vaults
   let changed=false,refresh=false
   const live=new Set(['work',...store.vaults.filter(v=>!v.deleted).map(v=>v.id)])
   for(const [k,remote] of Object.entries(result.changed)){
    const v=store.v[k]
    if(k===id&&occupied()){again=true;continue}
    if(!v)store.v[k]={rev:remote.rev,base:remote.data,local:copy(remote.data)}
    else{
     const conflicts=[]
     const merged=blend(v.base,v.local,remote.data,'',conflicts)
     if(conflicts.length){v.conflict={remote,conflicts};changed=true;continue}
     const different=!eq(merged,v.local)
     delete v.conflict;v.rev=remote.rev;v.base=remote.data;v.local=copy(merged);v.pending=!eq(merged,v.base)
     if(k===id&&ready){initialRelay.notes=v.local.notes;if(different)refresh=true;else{v.local.db=db;v.local.todoState=todoState}}
    }
    changed=true
   }
   if(refresh)apply()
   else if(ready&&!occupied()&&latestLook()){readAppearance();paint(db.theme,localMode())}
   if(changed||!ready||!eq(store.savedList,store.vaults)){store.savedList=copy(store.vaults);await persist()}
   if(ready&&!live.has(id)&&!active().pending){location.replace('/');return}
   for(const [k,v] of Object.entries(store.v)){
    if(!v.pending||v.conflict||!live.has(k)||(k===id&&result.changed[k]&&occupied()))continue
    const sent=copy(v.local)
    const server=await api('/sync/push',{key:k,rev:v.rev,data:sent})
    v.base=server.data;v.rev=server.rev;v.pending=!eq(v.local,sent)
    if(!v.pending&&!eq(sent,server.data)){v.rev='';v.base=sent}
    await persist()
   }
   const all=Object.values(store.v)
   badge(all.some(v=>v.conflict)?'Conflict':all.some(v=>v.pending)?'Pending':again?'Update ready':'Synced')
   again=false
  }catch(e){
   badge(e.status===401?'Sign in':e.status?'Retry sync':'Offline')
   if(!ready)throw e
  }finally{inflight=false}
 }
 function stopCam(){camera?.getTracks().forEach(t=>t.stop());camera=null;el('camera').hidden=true}
 function gate(m){
  mode=m;stopCam()
  const pair=m==='pair',setup=m==='setup'
  el('tell').textContent=setup?'Create the owner account. Use the code from data/owner-setup.txt and a password of 12 or more characters.':pair?'Scan the QR from Devices or enter its code.':'Sign in to your server'
  el('credentials').hidden=pair;el('rememberLine').hidden=pair;el('passcode').hidden=m==='login'
  el('machine').hidden=el('proceed').hidden=false
  el('machine').value=/Android/.test(navigator.userAgent)?'Android':navigator.platform||'Browser'
  el('togglePair').hidden=setup;el('togglePair').textContent=pair?'Use password':'Pair device'
  el('proceed').textContent=pair?'Pair':setup?'Create account':'Sign in'
  el('scanQR').hidden=!pair||!navigator.mediaDevices?.getUserMedia
  el('passcode').placeholder=setup?'Setup code':'Pairing code'
  el('togglePair').onclick=()=>gate(pair?'login':'pair')
 }
 el('scanQR').onclick=async()=>{
  try{
   if(!window.jsQR)await load('jsQR.js')
   const video=el('camera'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
   camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})
   video.srcObject=camera;video.hidden=false;await video.play()
   function frame(){
    if(!camera)return
    canvas.width=video.videoWidth;canvas.height=video.videoHeight
    ctx.drawImage(video,0,0)
    const qr=jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
    if(qr?.data.startsWith(location.origin+'/#pair=')){el('passcode').value=qr.data.split('=')[1];stopCam();return}
    setTimeout(frame,220)
   }
   frame()
  }catch{stopCam();el('errorText').textContent='Camera unavailable. Enter the pairing code instead.'}
 }
 el('signin').onsubmit=async e=>{
  e.preventDefault();stopCam();el('proceed').disabled=true
  try{
   await api('/account/'+mode,{name:el('ownerName').value,password:el('ownerPassword').value,code:el('passcode').value.trim(),label:el('machine').value,remember:el('remember').checked})
   history.replaceState({},'',location.pathname+location.search);location.reload()
  }catch(e){el('errorText').textContent=e.message;el('proceed').disabled=false}
 }
 function add(tag,text,fn){
  const b=document.createElement(tag);b.textContent=text;if(fn)b.onclick=async()=>{try{await fn()}catch(e){add('p',e.message)}}
  el('devices').append(b);return b
 }
 async function devices(){
  const d=el('devices');d.replaceChildren();if(!d.open)d.showModal()
  add('button','Close',()=>d.close()).style.float='right';add('h2','Sync & devices')
  add('p',el('syncState').textContent+' · All vaults')
  if(el('syncState').textContent==='Sign in')add('button','Sign in again',()=>location.reload())
  add('button','Sync now',()=>{d.close();sync()})
  add('button','Export local copy',()=>{
   saveBlob(new Blob([JSON.stringify(store)],{type:'application/json'}),'Antlered Task-recovery.json')
  })
  for(const [k,v] of Object.entries(store.v))if(v.conflict){
   const {remote,conflicts}=v.conflict
   add('h3','Conflicts in '+(store.vaults.find(x=>x.id===k)?.name||'Work'))
   for(const item of conflicts)add('pre',item.path+'\nDevice: '+JSON.stringify(item.local)+'\nServer: '+JSON.stringify(item.remote))
   for(const local of [true,false])add('button',local?'Use device for conflicts':'Use server for conflicts',async()=>{
    if(inflight||dirty||editing)throw Error('Finish editing and retry.')
    store.recovery??=[];store.recovery.push(copy({k,v}))
    v.local=copy(blend(v.base,v.local,remote.data,'',[],local));v.base=remote.data;v.rev=remote.rev;v.pending=true;delete v.conflict
    if(k===id)apply();await persist();d.close();sync()
   })
  }
  try{
   if(account.owner){
    add('h3','Paired devices')
    for(const rec of await api('/account/devices')){
     add('p',rec.label+' · '+new Date(rec.seen*1000).toLocaleString()+(rec.current?' · This device':''))
     if(!rec.current)add('button','Revoke access',async()=>{await api('/account/revoke',{id:rec.id});devices()})
    }
    add('button','Pair new device',async()=>{
     const qr=await api('/account/issue')
     d.querySelector('#pairBlock')?.remove()
     const block=add('div','One use · 5 minutes · '+qr.code);block.id='pairBlock'
     const img=document.createElement('img');img.src='data:image/svg+xml;base64,'+qr.qr;block.append(img)
    }).className='primary'
   }
  }catch{add('p','Device management requires a connection.')}
  add('button','Sign out',signOut)
 }
 function showIdentity(){
  const name=(account.display||account.name||store.identity||'Account').trim()||'Account'
  const words=name.split(/\s+/)
  const btn=el('accountBtn')
  btn.textContent=(words.length>1?words[0][0]+words.at(-1)[0]:name.slice(0,2)).toUpperCase()
  btn.title=name
  btn.setAttribute('aria-label','Account · '+name)
 }
 function accountMenu(){
  const d=el('devices');d.replaceChildren()
  if(!d.open)d.showModal()
  add('button','Close',()=>d.close()).style.float='right'
  add('h2',account.display||account.name||store.identity||'Account')
  if(account.name)add('p','@'+account.name)
  add('button','Profile',profile)
  add('button','Devices',devices)
  add('button','Sign out',signOut).className='danger'
 }
 async function profile(){
  const fresh=await api('/account/status')
  if(!fresh.owner){
   add('p','Sign out and use your username and password to manage this account.');return
  }
  const d=el('devices')
  d.replaceChildren()
  add('button','Back',accountMenu).style.float='right'
  add('h2','Profile')
  const form=add('form','')
  d.oncancel=e=>{if(form.dataset.changed){e.preventDefault();cancelProfile()}}
  form.oninput=()=>form.dataset.changed='true'
  async function cancelProfile(){
   if(form.dataset.changed&&!await relayDialog({title:'Discard profile changes?',message:'These changes have not been saved.',accept:'Discard',cancel:'Keep editing',danger:true}))return
   d.oncancel=null;accountMenu()
  }
  d.querySelector('button').onclick=cancelProfile
  function field(label,key,value='',type='text',auto='off'){
   const l=document.createElement('label'),i=document.createElement('input')
   l.textContent=label;i.value=value;i.type=type;i.name=key;i.autocomplete=auto
   i.maxLength=type==='password'?256:key==='display'?80:64
   l.append(i);form.append(l);return i
  }
  field('Display name','display',fresh.display)
  const user=field('Username','name',fresh.name,'text','username');user.required=true
  const current=field('Current password','current','','password','current-password')
  const pw=field('New password (optional)','password','','password','new-password');pw.minLength=12
  const info=document.createElement('p')
  info.textContent='Changing your username or password requires your current password and signs out other devices. Sync them first.'
  const btn=document.createElement('button');btn.className='primary';btn.textContent='Save profile'
  form.append(info,btn)
  form.onsubmit=async e=>{
   e.preventDefault()
   if((user.value.trim()!==fresh.name||pw.value)&&!current.value){current.focus();info.textContent='Enter your current password.';return}
   btn.disabled=true
   try{
    Object.assign(account,await api('/account/profile',Object.fromEntries(new FormData(form))))
    store.identity=account.display||account.name
    await persist();showIdentity();d.oncancel=null;d.close();notify('Profile saved')
   }catch(e){info.textContent=e.message;btn.disabled=false}
  }
 }
 async function signOut(){
  const d=el('devices')
  if(!navigator.onLine)throw Error('Reconnect to sync and sign out safely.')
  if(!inflight&&Object.values(store.v).some(v=>v.pending))await sync()
  const blocked=()=>inlineDraft||dirty||busy||queued||writing||writeFailed||dirtyDisk||Object.values(store.v).some(v=>v.pending||v.conflict)||
    document.querySelector('#box textarea, #dlg[open], .netForm[open]')||[...document.querySelectorAll('#todos form input')].some(i=>i.value.trim())
  if(blocked())throw Error('Finish drafts, sync changes and resolve any conflicts before signing out.')
  if(!await relayDialog({title:'Sign out?',message:'This clears the offline copy for every vault on this device. Your synced data stays on the server.',accept:'Sign out',danger:true}))return
  if(inflight||blocked())throw Error('Wait for sync to finish and try again.')
  paused=true;d.inert=true;d.oncancel=e=>e.preventDefault()
  try{await api('/account/logout')}
  catch(e){paused=false;d.inert=false;d.oncancel=null;throw Error('Reconnect and try again. The offline copy is still here.')}
  store={}
  try{await persist();localStorage.removeItem(appearanceKey);for(const k of Object.keys(localStorage))if(k.startsWith('relay.todos.v1'))localStorage.removeItem(k);location.replace('/')}
  catch(e){d.inert=false;d.replaceChildren();add('p','Signed out on the server. Clear site data on this device to remove the offline copy.')}
 }
 async function boot(){
  if('serviceWorker' in navigator&&!navigator.userAgent.includes('RelayAndroid/'))navigator.serviceWorker.register('/sw.js').catch(()=>{})
  cache=await new Promise((res,rej)=>{const r=indexedDB.open('relay-device',1);r.onupgradeneeded=()=>r.result.createObjectStore('copy');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})
  store=await new Promise((res,rej)=>{const r=cache.transaction('copy').objectStore('copy').get('owner');r.onsuccess=()=>res(r.result||{});r.onerror=()=>rej(r.error)})
  store.v??={}
  try{
   if(active()&&!navigator.onLine)throw Error('Offline')
   account=await api('/account/status')
   if(!account.authenticated){
    const pair=location.hash.startsWith('#pair=')
    gate(account.setup?'setup':pair?'pair':'login')
    if(pair)el('passcode').value=location.hash.slice(6)
    return
   }
   store.identity=account.display||account.name
   await sync()
  }catch(e){if(e.status||!active())throw e;badge('Offline')}
  if(!active()){location.replace('/');return}
  track(active().local.todoState.items)
  window.initialRelay={...active().local,vaults:store.vaults}
  latestLook()
  for(const name of ['dialogs','vault','workspace','seed','scenery','appearance','comments','app','marked','notes','todo','links','export','map','trial','import'])await load(name+'.js')
  if(enabled('map')&&!enabled('tasks')&&!enabled('todo')&&!enabled('notes'))await openMap()
  ready=true;document.body.classList.remove('starting');el('gate').remove()
  showIdentity();el('accountBtn').onclick=accountMenu
  el('syncState').onclick=devices
  setInterval(()=>{if(!document.hidden)sync()},4000)
  window.addEventListener('online',sync);window.addEventListener('focus',sync)
  navigator.storage?.persist?.().catch(()=>{})
 }
 function start(){
  const fail=e=>{el('tell').textContent='Could not open Antlered Task. Check the connection and reload.';el('errorText').textContent=e.message}
  if(navigator.locks)navigator.locks.request('relay-main',{ifAvailable:true},async lock=>{
   if(!lock){el('tell').textContent='Antlered Task is already open in this browser. Close the other window and reload.';return}
   try{await boot()}catch(e){fail(e)}
   await new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true}))
  })
  else boot().catch(fail)
 }
 return {save,devices,notes:noteStore,start,flush:persist,stampChecks}
})()
replicaApp.start()
