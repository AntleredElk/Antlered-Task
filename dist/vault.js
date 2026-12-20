const workVault={id:'work',name:'Work',features:['tasks','notes','todo','map']}
const vaultListKey='relay.selection.vaults.v1'
function vaultRecords(){return window.initialRelay?.vaults||JSON.parse(localStorage.getItem(vaultListKey)||'[]')}
function knownVaults(){return [workVault,...vaultRecords().filter(v=>!v.deleted)]}
const appearanceKey='relay.selection.appearance.v1'
const modeKey='antlered.mode.local'
function localMode(){return localStorage.getItem(modeKey)==='dark'}
function setLocalMode(dark){localStorage.setItem(modeKey,dark?'dark':'light')}
function shareAppearance(stamp=true){
 if(stamp)db.theme={...db.theme,changedAt:Date.now()}
 localStorage.setItem(appearanceKey,JSON.stringify({dark:!!db.dark,theme:db.theme||{}}))
}
function readAppearance(){
 const shared=JSON.parse(localStorage.getItem(appearanceKey)||'null')
 if(!localStorage.getItem(modeKey))setLocalMode(shared?.dark??db.dark)
 if(shared){db.theme=shared.theme}
 else shareAppearance(false)
}
window.addEventListener('storage',e=>{
 if((e.key===appearanceKey||e.key===modeKey)&&e.newValue){readAppearance();render()}
})
window.addEventListener('pageshow',e=>{if(e.persisted){readAppearance();render()}})
const requestedVault=new URLSearchParams(location.search).get('vault')||'work'
const vault=knownVaults().find(v=>v.id===requestedVault)||workVault
const inWork=vault.id==='work',vaultSuffix=inWork?'':'.'+vault.id
const enabled=kind=>vault.features.includes(kind)
const vaultApi=path=>path+(inWork?'':'?vault='+encodeURIComponent(vault.id))
const palettes=[
 ['Lagoon','#00786b','#f6f8fa','#55d9be','#101720'],
 ['Ocean','#205ac1','#f1f6ff','#80b9ff','#101927'],
 ['Iris','#7146bb','#f8f6ff','#bcadff','#191627'],
 ['Olive','#526c33','#f6f8f1','#aecf80','#181f16'],
 ['Ember','#ae4823','#fcf6ef','#ffa680','#251915'],
 ['Rose','#ad385d','#fff5f8','#ff94b6','#25161e'],
 ['Graphite','#475569','#f6f6f7','#bbcadc','#18191c']
]
const tone=dark=>dark?'night':'day'
const defaultPaint=dark=>({accent:palettes[0][dark?3:1],bg:palettes[0][dark?4:2],paper:dark?'#182230':'#ffffff'})
function paint(theme,dark,override=db.sceneOverride){
 const target=document.body
 target.classList.toggle('dark',dark)
 const scene=sceneFor(theme,override),colors=resolvePalette(theme,dark,scene)
 const lum=hex=>[.2126,.7152,.0722].reduce((n,c,i)=>{
  const v=parseInt(hex.slice(1+i*2,3+i*2),16)/255
  return n+c*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 },0)
 const style=target.style
 for(const k of ['accent','paper','bg']){
  if(!/^#[0-9a-f]{6}$/i.test(colors[k]))colors[k]=defaultPaint(dark)[k]
  style.setProperty('--'+k,colors[k])
 }
 const {accent,paper,bg}=colors
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)
 const inkFor=c=>contrast(c,'#000000')>contrast(c,'#ffffff')?'#000000':'#ffffff'
 const on=inkFor(accent)
 const ink=dark?'#edf3f8':'#172436'
 for(const [name,c] of [['ink',paper],['bgInk',bg],['paperInk',paper]]){
  style.setProperty('--'+name,contrast(c,ink)>=4.5?ink:inkFor(c))
 }
 style.setProperty('--mut','color-mix(in srgb,var(--ink) 76%,var(--paper))')
 style.setProperty('--readAccent',contrast(accent,paper)>=4.5?accent:'var(--ink)')
 style.setProperty('--onPale',contrast(accent,paper)>=5.5?accent:'var(--ink)')
 style.setProperty('--onAccent',on)
 style.setProperty('--pale','color-mix(in srgb,var(--accent) 11%,var(--paper))')
 style.setProperty('--line','color-mix(in srgb,var(--ink) 14%,var(--paper))')
 style.setProperty('--hover','color-mix(in srgb,var(--accent) 6%,var(--paper))')
 applyLook(theme,dark,colors,scene,on)
 return [paper,bg].every(c=>contrast(c,dark?'#edf3f8':'#172436')>=5&&contrast(accent,c)>=3)
}
function vaultHeader(){
 readAppearance();paint(db.theme,localMode())
 const el=document.querySelector('.brand')
 el.title='Switch vault · '+vault.name
 el.setAttribute('aria-label',el.title)
 el.querySelector('span').innerHTML='Antlered <em>Task</em><small><b>'+esc(vault.name)+'</b><svg class="vaultCaret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg></small>'
 const nav=$('nav')
 ;[...nav.children].forEach((b,j)=>b.hidden=!enabled(['tasks','tasks','notes','todo'][j]))
 if(enabled('map'))nav.insertAdjacentHTML('beforeend','<button id="mapTab" onclick="openMap()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="10" r="3"/><circle cx="8" cy="19" r="3"/><path d="M9 7l6 2M7 9l1 7m3 1 5-5"/></svg>Map</button>')
 orderTabs(nav)
 window.vaultMapTab?.()
}
async function switchVault(id){
 if(id===vault.id)return closeDlg()
 if(inlineDraft||document.querySelector('#box textarea')?.changed)return relayNotice('Finish the inline edit','Save the row or use Escape to discard before switching vaults.');if(writing||queued||writeFailed||busy)return relayNotice('Vault is busy','Wait for pending saves or export a backup before switching.')
 if(notesOpen&&!await canSwitch())return
 if(writing||queued||writeFailed)return
 dirty=false
 await replicaApp.flush();location.assign(location.pathname+(id==='work'?'':'?vault='+encodeURIComponent(id)))
}
async function vaultMenu(){
 if(replicaApp.local||navigator.onLine)try{const r=await replicaApp.vaultRequest('/api/vaults');if(r.ok)initialRelay.vaults=await r.json()}catch{}
 show('Vaults','<div id="vaultList"></div><button id="addVault" class="primary">＋ New vault</button>')
 for(const v of knownVaults()){
  const b=actionButton('',()=>switchVault(v.id),'vaultChoice')
  const features=v.features.map(f=>({tasks:'Tasks & Archive',todo:'To-do',notes:'Notes',map:'Map'})[f])
  b.innerHTML='<span><b>'+esc(v.name)+'</b><small>'+features.join(' · ')+'</small></span>'+(v.id===vault.id?i('check'):'')
  const row=document.createElement('div');row.className='vRow vaultEntry'
  row.append(b)
  if(v.id!=='work'){
   row.append(actionButton('Edit',()=>newVault(v),'plain'))
   const del=actionButton('',()=>changeVault(v,true),'plain vaultDelete')
   del.innerHTML=i('trash');del.title='Delete '+v.name;del.setAttribute('aria-label',del.title)
   row.append(del)
  }
  $('vaultList').append(row)
 }
 const trash=vaultRecords().filter(v=>v.deleted)
 if(trash.length){
  const fold=document.createElement('details')
  fold.innerHTML='<summary>Deleted vaults ('+trash.length+')</summary>'
  for(const v of trash){
   const row=document.createElement('div');row.className='vRow'
   const name=document.createElement('b');name.textContent=v.name
   row.append(name,actionButton('Restore',()=>changeVault(v,false),'plain'),actionButton('Delete permanently',()=>purgeVault(v),'plain danger'))
   fold.append(row)
  }
  $('vaultList').append(fold)
 }
 $('addVault').onclick=()=>newVault()
}
function newVault(existing=null){
 show('New vault','<label>Vault name<input id="vaultName" maxlength="42" placeholder="Personal" autocomplete="off"></label><p>Include in this vault</p><div id="features"></div><small id="vaultIssue" role="status">Starts empty and uses your current theme.</small><div class="row"><button onclick="vaultMenu()">Back</button><div class="grow"></div><button class="primary" id="makeVault">Create vault</button></div>')
 for(const [v,label] of [['tasks','Tasks & Archive'],['notes','Notes'],['todo','To-do'],['map','Connection map']]){
  $('features').insertAdjacentHTML('beforeend','<label><input type="checkbox" value="'+v+'" checked> '+label+'</label>')
 }
 const make=$('makeVault')
 if(existing){
  $('dlg').querySelector('h2').textContent='Edit vault'
  make.textContent='Save changes';$('vaultName').value=existing.name
  $('vaultIssue').textContent='Hidden features keep their data and links.'
  for(const c of $('features').querySelectorAll('input'))c.checked=existing.features.includes(c.value)
 }
 make.onclick=async()=>{
  const name=$('vaultName').value.trim(),features=[...$('features').querySelectorAll(':checked')].map(c=>c.value)
  const list=knownVaults()
  if(!name||[workVault,...vaultRecords()].some(v=>v.id!==existing?.id&&v.name.toLowerCase()===name.toLowerCase()))return $('vaultIssue').textContent='Choose a unique vault name.'
  if(!features.length)return $('vaultIssue').textContent='Select at least one feature.'
  make.disabled=true
  try{
   let v={name,features,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
   if(window.initialRelay){
    const r=await replicaApp.vaultRequest('/api/vaults',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':'notes'},body:JSON.stringify(existing?{name,features,id:existing.id,action:'edit'}:{name,features})})
    if(!r.ok)throw Error(await r.text())
    v=await r.json()
   }else localStorage.setItem(vaultListKey,JSON.stringify([...vaultRecords(),v]))
   if(existing){
    if(v.id!==vault.id)return vaultMenu()
    await replicaApp.flush();location.reload();return
   }
   await switchVault(v.id)
  }catch(e){$('vaultIssue').textContent=e.message}
  finally{make.disabled=false}
 }
 $('vaultName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)make.click()}
 $('vaultName').focus()
}
function visibleRef(k){
 const prefix=k.split(':')[0]
 if(prefix==='note'&&inNoteTrash(k.slice(5)))return false
 return prefix==='demo'?inWork&&!db.demoDeleted&&enabled('notes'):enabled(({task:'tasks',note:'notes',todo:'todo'})[prefix])
}

async function purgeVault(v){
 if(v.id==='work'||!v.deleted)return
 if(replicaApp.pendingVault(v.id))return relayNotice('Unsynced vault','Restore and sync this vault before deleting it.')
 if(!await relayDialog({title:'Permanently delete this vault?',detail:v.name,message:'Every task, note, to-do and file in this vault will be removed. This cannot be undone. Sync other devices first.',danger:true,accept:'Delete permanently'}))return
 try{
  const r=await replicaApp.vaultRequest('/api/vaults',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':'notes'},body:JSON.stringify({action:'purge',id:v.id})})
  if(!r.ok)throw Error('Restore or refresh the vault list and retry.')
  await replicaApp.forgetVault(v.id);await vaultMenu()
 }catch(e){relayNotice('Could not delete vault',e.message)}
}
async function changeVault(v,remove){
 const here=v.id===vault.id
 if(here&&(dirty||busy||writing||queued||writeFailed))return relayNotice('Unsaved changes','Finish saving your work before deleting this vault.')
 if(remove&&!await relayDialog({title:'Delete vault?',detail:v.name,message:'This vault and its contents will move to Deleted vaults. You can restore them at any time.'+(here?' Antlered Task will switch to Work.':''),danger:true,icon:'trash',accept:'Delete vault'}))return
 try{
  if(window.initialRelay){
   const res=await replicaApp.vaultRequest('/api/vaults',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':'notes'},body:JSON.stringify({id:v.id,action:remove?'delete':'restore'})})
   if(!res.ok)throw Error(await res.text())
  }else{
   const list=vaultRecords(),record=list.find(x=>x.id===v.id)
   record.deleted=remove
   localStorage.setItem(vaultListKey,JSON.stringify(list))
  }
  if(here&&remove)location.replace(location.pathname)
  else await vaultMenu()
 }catch(e){relayNotice('Could not update vault',e.message)}
}

// Feature IDs stay stable even if a vault hides some tabs.
const tabKeys=['tasks','archive','notes','todo','map']
function orderTabs(nav){
 const nodes=[...nav.children]
 nodes.forEach((b,i)=>{
  b.dataset.tab=tabKeys[i]
  b.title='Drag to reorder · Alt + Left or Right'
  b.setAttribute('aria-keyshortcuts','Alt+ArrowLeft Alt+ArrowRight')
 })
 const order=Array.isArray(db.tabOrder)?db.tabOrder:[]
 for(const key of new Set([...order,...tabKeys])){
  const b=nodes[tabKeys.indexOf(key)]
  if(b)nav.append(b)
 }
 if(nav.dataset.ready)return
 nav.dataset.ready='yes'
 let drag=null,ignoreClick=false
 const visible=()=>[...nav.children].filter(b=>!b.hidden)
 function move(button,index){
  const tabs=visible(),from=tabs.indexOf(button)
  if(from<0||from===index||!tabs[index])return
  tabs.splice(from,1);tabs.splice(index,0,button)
  const ids=tabs.map(b=>b.dataset.tab)
  let i=0
  db.tabOrder=[...nav.children].map(b=>b.hidden?b.dataset.tab:ids[i++])
  save()
  const moved=[...nav.children].find(b=>b.dataset.tab===button.dataset.tab)
  moved?.focus({preventScroll:true})
 }
 nav.onkeydown=e=>{
  if(e.key==='Escape'&&drag){e.preventDefault();finish(false);return}
  const b=e.target.closest('button')
  if(!b||!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  move(b,visible().indexOf(b)+(e.key==='ArrowRight'?1:-1))
 }
 nav.addEventListener('click',e=>{
  if(ignoreClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignoreClick=false}
 },true)
 function start(){
  if(!drag||!drag.b.isConnected)return
  drag.active=true;ignoreClick=true
  drag.b.classList.add('lifting')
  nav.setPointerCapture(drag.id)
 }
 function finish(commit){
  if(!drag)return
  const d=drag;drag=null
  clearTimeout(d.timer)
  if(nav.hasPointerCapture(d.id))nav.releasePointerCapture(d.id)
  for(const b of nav.children)b.classList.remove('lifting','beforeTab','afterTab')
  if(commit&&d.active)move(d.b,d.index)
 }
 nav.onpointerdown=e=>{
  const b=e.target.closest('button')
  if(!b||e.button!==0||!e.isPrimary||drag)return
  ignoreClick=false
  drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',index:visible().indexOf(b)}
  if(drag.touch)drag.timer=setTimeout(start,350)
 }
 nav.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.active){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
   if(drag.touch){ignoreClick=true;finish(false);return}
   start()
  }
  const list=visible(),from=list.indexOf(drag.b)
  if(from<0)return finish(false)
  let dest=from
  list.forEach((b,i)=>{
   b.classList.remove('beforeTab','afterTab')
   const rect=b.getBoundingClientRect(),mid=rect.left+rect.width/2
   if(i<from&&e.clientX<mid)dest=Math.min(dest,i)
   if(i>from&&e.clientX>mid)dest=Math.max(dest,i)
  })
  drag.index=dest
  if(dest!==from)list[dest].classList.add(dest<from?'beforeTab':'afterTab')
 }
 nav.onpointerup=e=>{if(drag?.id===e.pointerId)finish(true)}
 nav.onpointercancel=nav.onlostpointercapture=e=>{if(drag?.id===e.pointerId)finish(false)}
 nav.oncontextmenu=e=>{if(drag)e.preventDefault()}
 window.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)finish(false)})
 window.addEventListener('blur',()=>finish(false))
}
function resetTabOrder(){
 delete db.tabOrder
 save('Tab order reset')
 closeDlg()
}
