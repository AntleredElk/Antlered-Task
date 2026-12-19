const workVault={id:'work',name:'Work',features:['tasks','notes','todo','map']}
const vaultListKey='relay.selection.vaults.v1'
function vaultRecords(){return window.initialRelay?.vaults||JSON.parse(localStorage.getItem(vaultListKey)||'[]')}
function knownVaults(){return [workVault,...vaultRecords().filter(v=>!v.deleted)]}
const appearanceKey='relay.selection.appearance.v1'
function shareAppearance(){
 localStorage.setItem(appearanceKey,JSON.stringify({dark:!!db.dark,theme:db.theme||{}}))
}
function readAppearance(){
 const shared=JSON.parse(localStorage.getItem(appearanceKey)||'null')
 if(shared){db.dark=shared.dark;db.theme=shared.theme}
 else shareAppearance()
}
window.addEventListener('storage',e=>{
 if(e.key===appearanceKey&&e.newValue){readAppearance();render()}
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
function paint(theme,dark){
 const target=document.body
 target.classList.toggle('dark',dark)
 const colors={...defaultPaint(dark),...theme?.[tone(dark)]}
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
 const on=contrast(accent,'#080d14')>contrast(accent,'#ffffff')?'#080d14':'#ffffff'
 style.setProperty('--onAccent',on)
 style.setProperty('--pale','color-mix(in srgb,var(--accent) 11%,var(--paper))')
 style.setProperty('--line','color-mix(in srgb,var(--ink) 14%,var(--paper))')
 style.setProperty('--hover','color-mix(in srgb,var(--accent) 6%,var(--paper))')
 return [paper,bg].every(c=>contrast(c,dark?'#edf3f8':'#172436')>=5&&contrast(accent,c)>=3)
}
function vaultHeader(){
 readAppearance();paint(db.theme,db.dark)
 const el=document.querySelector('.brand')
 el.title='Switch vault · '+vault.name
 el.setAttribute('aria-label',el.title)
 el.querySelector('span').innerHTML='Antlered <em>Task</em><small><b>'+esc(vault.name)+'</b><svg class="vaultCaret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg></small>'
 const nav=$('nav')
 ;[...nav.children].forEach((b,j)=>b.hidden=!enabled(['tasks','tasks','notes','todo'][j]))
 if(enabled('map'))nav.insertAdjacentHTML('beforeend','<button id="mapTab" onclick="openMap()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="10" r="3"/><circle cx="8" cy="19" r="3"/><path d="M9 7l6 2M7 9l1 7m3 1 5-5"/></svg>Map</button>')
 window.vaultMapTab?.()
}
function customize(){
 const theme=structuredClone(db.theme||{})
 let night=!!db.dark,applied=false
 show('Appearance','<div id="paintBox"><div class="formats"><button id="dayMode">Light</button><button id="nightMode">Dark</button></div><p class="mut">Color palettes · All vaults</p><div id="palettes"></div><div id="inks"></div><div id="previewPaint"><span>Live preview</span><b>Next step</b></div><small id="paintIssue" role="status"></small><div class="row"><button class="plain" id="resetPaint">Reset</button><div class="grow"></div><button id="cancelPaint">Cancel</button><button id="applyPaint" class="primary">Apply</button></div></div>')
 const dialog=$('dlg')
 dialog.addEventListener('close',()=>{if(!applied)paint(db.theme,db.dark)},{once:true})
 function preview(){
  const good=paint(theme,night)
  if(!good)paint({},night)
  $('applyPaint').disabled=!good
  $('paintIssue').textContent=good?'Shared across all vaults in this browser.':'Try a stronger contrast between the accent and surfaces.'
  for(const b of $('palettes').children)b.setAttribute('aria-pressed',String(b.dataset.color===(theme[tone(night)]||defaultPaint(night)).accent))
 }
 function draw(){
  const key=tone(night),c=theme[key]??=defaultPaint(night)
  $('dayMode').setAttribute('aria-pressed',String(!night));$('nightMode').setAttribute('aria-pressed',String(night))
  $('palettes').replaceChildren()
  for(const p of palettes){
   const b=document.createElement('button')
   b.title=p[0];b.setAttribute('aria-label',p[0]);b.dataset.color=p[night?3:1];b.style.background=b.dataset.color
   b.onclick=()=>{theme[key]={...defaultPaint(night),accent:b.dataset.color,bg:p[night?4:2]};draw()}
   $('palettes').append(b)
  }
  $('inks').replaceChildren()
  for(const [k,label] of [['accent','Accent'],['bg','Background'],['paper','Surfaces']]){
   const l=document.createElement('label'),input=document.createElement('input'),code=document.createElement('small')
   input.type='color';input.value=c[k];l.append(input,label,code);code.textContent=input.value
   input.oninput=()=>{code.textContent=c[k]=input.value;preview()}
   $('inks').append(l)
  }
  preview()
 }
 $('dayMode').onclick=()=>{night=false;draw()}
 $('nightMode').onclick=()=>{night=true;draw()}
 $('cancelPaint').onclick=closeDlg
 $('resetPaint').onclick=()=>{delete theme[tone(night)];draw()}
 $('applyPaint').onclick=()=>{applied=true;db.dark=night;db.theme=theme;shareAppearance();closeDlg();save('Appearance saved')}
 draw()
}
async function switchVault(id){
 if(id===vault.id)return closeDlg()
 if(writing||queued||writeFailed||busy)return relayNotice('Vault is busy','Wait for pending saves or export a backup before switching.')
 if(notesOpen&&!await canSwitch())return
 if(writing||queued||writeFailed)return
 dirty=false
 await replicaApp.flush();location.assign(location.pathname+(id==='work'?'':'?vault='+encodeURIComponent(id)))
}
async function vaultMenu(){
 if(navigator.onLine)try{const r=await fetch('/api/vaults');if(r.ok)initialRelay.vaults=await r.json()}catch{}
 show('Vaults','<div id="vaultList"></div><button id="addVault" class="primary">＋ New vault</button>')
 for(const v of knownVaults()){
  const b=actionButton('',()=>switchVault(v.id),'vaultChoice')
  const features=v.features.map(f=>({tasks:'Tasks & Archive',todo:'To-do',notes:'Notes',map:'Map'})[f])
  b.innerHTML='<span><b>'+esc(v.name)+'</b><small>'+features.join(' · ')+'</small></span>'+(v.id===vault.id?i('check'):'')
  const row=document.createElement('div');row.className='vRow vaultEntry'
  row.append(b)
  if(v.id!=='work'){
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
   row.append(name,actionButton('Restore',()=>changeVault(v,false),'plain'))
   fold.append(row)
  }
  $('vaultList').append(fold)
 }
 $('addVault').onclick=newVault
}
function newVault(){
 show('New vault','<label>Vault name<input id="vaultName" maxlength="42" placeholder="Personal" autocomplete="off"></label><p>Include in this vault</p><div id="features"></div><small id="vaultIssue" role="status">Starts empty and uses your current theme.</small><div class="row"><button onclick="vaultMenu()">Back</button><div class="grow"></div><button class="primary" id="makeVault">Create vault</button></div>')
 for(const [v,label] of [['tasks','Tasks & Archive'],['notes','Notes'],['todo','To-do'],['map','Connection map']]){
  $('features').insertAdjacentHTML('beforeend','<label><input type="checkbox" value="'+v+'" checked> '+label+'</label>')
 }
 const make=$('makeVault')
 make.onclick=async()=>{
  const name=$('vaultName').value.trim(),features=[...$('features').querySelectorAll(':checked')].map(c=>c.value)
  const list=knownVaults()
  if(!name||[workVault,...vaultRecords()].some(v=>v.name.toLowerCase()===name.toLowerCase()))return $('vaultIssue').textContent='Choose a unique vault name.'
  if(!features.length)return $('vaultIssue').textContent='Select at least one feature.'
  make.disabled=true
  try{
   let v={name,features,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
   if(window.initialRelay){
    const r=await fetch('/api/vaults',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':'notes'},body:JSON.stringify({name,features})})
    if(!r.ok)throw Error(await r.text())
    v=await r.json()
   }else localStorage.setItem(vaultListKey,JSON.stringify([...vaultRecords(),v]))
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

async function changeVault(v,remove){
 const here=v.id===vault.id
 if(here&&(dirty||busy||writing||queued||writeFailed))return relayNotice('Unsaved changes','Finish saving your work before deleting this vault.')
 if(remove&&!await relayDialog({title:'Delete vault?',detail:v.name,message:'This vault and its contents will move to Deleted vaults. You can restore them at any time.'+(here?' Antlered Task will switch to Work.':''),danger:true,icon:'trash',accept:'Delete vault'}))return
 try{
  if(window.initialRelay){
   const res=await fetch('/api/vaults',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':'notes'},body:JSON.stringify({id:v.id,action:remove?'delete':'restore'})})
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
