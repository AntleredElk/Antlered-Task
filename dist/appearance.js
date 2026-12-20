
const stylesAT={
 classic:['Classic'],
 trail:['Trailhead','#206348','#f6f2e6','#fffdf5','#8ad6a8','#101e1a','#1a3027'],
 sticker:['Sticker Club','#7041b2','#f2ecff','#fffbff','#d4abff','#201832','#312344'],
 cyber:['Cyberpunk','#006378','#eaf2ff','#fafbff','#24f1f4','#080e20','#111a30'],
 ocean:['Admiralty','#104763','#f1e7d0','#fff8e8','#f3cb83','#0b1c2a','#142c3c'],
 hours:['After Hours','#006c71','#e9f3fb','#f7fcff','#60f4ca','#080f22','#101d37']
}
const seasonAccents={Spring:['#a73d69','#ffa6ce'],Summer:['#007152','#72e8ba'],Autumn:['#a44314','#ffae68'],Winter:['#285eac','#8ecfff']}
const reducedAT=window.matchMedia?.('(prefers-reduced-motion: reduce)')
function sceneFor(theme,override){
 const d=new Date(),h=d.getHours(),s=theme?.scene||{},season=s.season in seasonAccents?s.season:['Winter','Spring','Summer','Autumn'][Math.floor((d.getMonth()+1)%12/3)]
 return {sky:s.sky,art:['cyber','ocean'].includes(theme?.styleId)?theme.styleId:'lake',size:override??s.size??'Off',season,time:['Dawn','Day','Evening','Night'].includes(s.time)?s.time:h<5||h>=21?'Night':h<8?'Dawn':h<17?'Day':'Evening',moving:!!theme?.motion?.on&&!reducedAT?.matches,breath:theme?.motion?.breath!==false}
}
function resolvePalette(theme,dark,scene){
 const key=tone(dark),id=theme?.styleId,p=stylesAT[id],i=dark?4:1
 const c=p?.length===7?{accent:p[i],bg:p[i+1],paper:p[i+2],...theme.variants?.[id]?.[key]}:{...defaultPaint(dark),...theme?.[key]}
 if(theme?.seasonal)c.accent=seasonAccents[scene.season][+!!dark]
 return c
}
const cutArt="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 104\">\n<title>Antlered Task \u00b7 Cut</title>\n<path fill=\"#23b67e\" d=\"M1 40 12 46 26 46 39 38 23 34 10 15 27 28 49 32 68 25 46 19 34 2 53 14 85 21 96 18 84 30 56 35 28 51 9 50Z\"/>\n<path fill=\"#ffd588\" d=\"M1 40 12 46 9 50ZM10 15 27 28 20 29ZM34 2 53 14 44 15Z\"/>\n<path fill=\"#074b37\" d=\"M12 101 21 71 31 60 78 44 88 26 116 10 123 21 111 34 107 63 101 56 94 101Z\"/>\n<path fill=\"#13885a\" d=\"M12 101 20 77 59 58 89 25 105 23 74 63 49 66 34 101Z\"/>\n<path fill=\"#42d695\" d=\"M20 77 31 60 81 41 55 57Z\"/>\n<path fill=\"#65e6a5\" d=\"M56 40 84 26 94 16 105 15 119 7 124 8 127 12 125 20 124 12Q116 14 118 22L125 20Q129 25 123 28L115 31 107 47 107 63 101 55 94 101 96 59 112 31 76 63 102 24 76 42Z\"/>\n<path fill=\"#22aa72\" d=\"M56 40 102 24 76 43Z\"/>\n<path fill=\"#062f26\" d=\"M90 24 96 18 104 18ZM118 10 122 8 124 11Z\"/>\n<path fill=\"#fff9ed\" d=\"M51 80 59 72 68 81 106 42 69 97Z\"/>\n</svg>\n",tabArt="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\">\n<title>Antlered Task</title><rect width=\"32\" height=\"32\" rx=\"7\" fill=\"#073b30\"/>\n<path fill=\"#7cf4b4\" d=\"M2 10 9 12 13 10 8 4 15 8 21 8 28 4 30 7 27 10 30 9 27 13 22 16 13 16 20 11 9 15 4 14Z\"/>\n<path fill=\"#1bb278\" d=\"M4 28 9 19 23 13 22 28Z\"/>\n<path fill=\"white\" d=\"M10 22 13 19 16 22 26 12 16 27Z\"/></svg>\n"
let lastLogo,previewAT
function applyLook(theme,dark,{accent},scene,on){
 document.body.dataset.style=theme?.styleId||'classic'
 document.body.dataset.motion=scene.moving&&theme?.motion?.checks?'on':'off'
 if(lastLogo!==accent){
  const mix=(n)=>'#'+accent.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*(1-Math.abs(n))+(n>0?255*n:0)).toString(16).padStart(2,'0')).join('')
  const tints={'#23b67e':mix(.19),'#074b37':mix(-.54),'#13885a':accent,'#42d695':mix(.42),'#65e6a5':mix(.54),'#22aa72':mix(.12),'#062f26':mix(-.78),'#fff9ed':on,'#073b30':mix(-.65),'#7cf4b4':mix(.55),'#1bb278':accent}
  function url(svg){return 'data:image/svg+xml,'+encodeURIComponent(accent==='#00786b'?svg:svg.replace(/#[a-f0-9]{6}/gi,k=>tints[k]||k).replace('fill="white"',`fill="${on}"`))}
  const brand=document.querySelector('.brand img'),icon=document.querySelector('link[rel=icon]')
  if(brand)brand.src=url(cutArt)
  if(icon)icon.href=url(tabArt)
  lastLogo=accent
 }
 renderShore(scene)
}
function toggleShore(){
 const next=sceneFor(db.theme,db.sceneOverride).size==='Full'?'Compact':'Full'
 if(db.sceneOverride)db.sceneOverride=next
 else {db.theme={...db.theme,scene:{...db.theme?.scene,size:next}};shareAppearance()}
 save()
}
function completionEffect(ids,last){
 if(document.body.dataset.motion!=='on')return
 requestAnimationFrame(()=>{
  if(reducedAT?.matches)return
  const nodes=[...document.querySelectorAll('.checked[data-item]')].filter(n=>ids.includes(n.dataset.item))
  for(const n of nodes.length?nodes:[$('doneToggle')])n?.querySelector('input,svg')?.animate?.([{transform:'scale(.6)'},{transform:'scale(1.3)'},{transform:'scale(1)'}],290)
  if(last&&typeof todoOpen!=='undefined'&&todoOpen)$('remaining')?.animate?.([{boxShadow:'0 0 0 0 var(--accent)',transform:'scale(1)'},{boxShadow:'0 0 0 14px transparent',transform:'scale(1.25)'},{transform:'scale(1)'}],620)
 })
}
function refreshAT(){if(previewAT)previewAT();else if(typeof db!=='undefined'&&db.theme?.scene)paint(db.theme,localMode())}
reducedAT?.addEventListener?.('change',()=>{if(previewAT)previewAT();else paint(db.theme,localMode())})
if(typeof ResizeObserver!=='undefined')setInterval(refreshAT,60000)
function customize(){
 const theme=structuredClone(db.theme||{}),s=theme.scene??={},motion=theme.motion??={}
 const initial=JSON.stringify(theme)
 let night=localMode(),override=db.sceneOverride
 const choices=(id,label,vals)=>`<label>${label}<select id="${id}">${vals.map(v=>`<option>${v}</option>`).join('')}</select></label>`
 const flag=(id,label)=>`<label>${label}<input type="checkbox" id="${id}"></label>`
 const pair=(id,label)=>`<button id="${id}">${label}</button>`
 show('Appearance',`<div id="paintBox">
 <div class="formats">${['Style','Landscape','Motion'].map(n=>pair('tab'+n,n)).join('')}</div>
 <section id="panelStyle">
 <div id="looks">${Object.entries(stylesAT).map(([k,p])=>`<button data-look="${k}">${p[0]}</button>`).join('')}</div>
 <div class="formats">${pair('dayMode','Light')}${pair('nightMode','Dark')}</div>
 <div class="atOptions">${flag('seasonColors','Seasonal accent')}</div>
 <div id="palettes"></div><div id="inks"></div></section>
 <section class="atOptions" id="panelLandscape" hidden>
 ${choices('sizeAT','All vaults',['Off','Compact','Full'])}${choices('overrideAT','This vault',['Inherit','Off','Compact','Full'])}
 <div id="sceneAT">${choices('seasonAT','Season',['Automatic',...Object.keys(seasonAccents)])}${choices('timeAT','Time',['Automatic','Dawn','Day','Evening','Night'])}
 ${choices('skyAT','Skyline',['Violet','Dusk','Rain'])}<canvas id="sampleAT"></canvas></div></section>
 <section class="atOptions" id="panelMotion" hidden>
 ${flag('movingAT','Enable motion')}${flag('elkAT','Winter breath')}${flag('checkAT','Completion effects')}
 <p class="mut">${reducedAT?.matches?'Your device has reduced motion enabled. Animations are paused.':'Breath appears only in winter lake scenes. All effects are silent.'}</p></section>
 <div id="previewPaint"><span>Live preview</span><b>Next step</b></div><small id="paintIssue" role="status"></small>
 <div class="row">${pair('resetPaint','Reset colors')}<div class="grow"></div>${pair('cancelPaint','Cancel')}<button id="applyPaint" class="primary">Apply</button></div></div>`)
 $('dlg').addEventListener('close',()=>{previewAT=null;paint(db.theme,localMode())},{once:true})
 function preview(){
  const scene=sceneFor(theme,override),good=paint(theme,night,override)
  $('applyPaint').disabled=false
  $('paintIssue').textContent=good?'':'Low contrast. Text colours adapt automatically.'
  const c=resolvePalette(theme,night,scene)
  for(const b of $('palettes').children)b.setAttribute('aria-pressed',String(b.dataset.color===c.accent))
  $('sceneAT').hidden=scene.size==='Off'
  $('timeAT').parentElement.hidden=scene.art!=='lake'||scene.size==='Compact'
  $('skyAT').parentElement.hidden=scene.art!=='cyber'||scene.size!=='Compact'
  $('seasonAT').parentElement.hidden=scene.art!=='lake'&&!theme.seasonal
  if(!$('sceneAT').hidden&&!$('panelLandscape').hidden)drawSample(scene)
  $('elkAT').disabled=$('checkAT').disabled=!motion.on
 }

 previewAT=preview
 for(const b of $('paintBox').firstElementChild.children)b.onclick=()=>{
  for(const tab of b.parentElement.children){
   tab.setAttribute('aria-pressed',String(tab===b));$('panel'+tab.textContent).hidden=tab!==b
  }
  preview()
 }
 function draw(){
  const id=theme.styleId||'classic',key=tone(night)
  const area=id==='classic'?theme:(theme.variants?.[id]||{})
  const c=resolvePalette(theme,night,sceneFor(theme,override))
  for(const b of $('looks').children){
   b.setAttribute('aria-pressed',String(b.dataset.look===id))
   b.onclick=()=>{theme.styleId=b.dataset.look;night=['hours','cyber'].includes(theme.styleId);draw()}
  }
  $('seasonColors').checked=!!theme.seasonal
  $('dayMode').setAttribute('aria-pressed',String(!night));$('nightMode').setAttribute('aria-pressed',String(night))
  $('palettes').replaceChildren()
  $('palettes').hidden=id!=='classic'||theme.seasonal===true
  for(const p of palettes){
   const b=document.createElement('button')
   b.title=p[0];b.setAttribute('aria-label',p[0]);b.dataset.color=p[night?3:1];b.style.background=b.dataset.color
   b.onclick=()=>{area[key]={...defaultPaint(night),accent:b.dataset.color,bg:p[night?4:2]};draw()}
   $('palettes').append(b)
  }
  $('inks').replaceChildren()
  for(const [k,label] of [['accent','Accent'],['bg','Background'],['paper','Surfaces']]){
   const l=document.createElement('label'),input=document.createElement('input'),code=document.createElement('small')
   input.type='color';input.value=c[k];l.append(input,label,code);code.textContent=input.value
   input.disabled=k==='accent'&&!!theme.seasonal
   input.oninput=()=>{if(id!=='classic')(theme.variants??={})[id]=area;code.textContent=(area[key]??={})[k]=input.value;preview()}
   $('inks').append(l)
  }
  $('resetPaint').onclick=()=>{delete area[key];theme.seasonal=false;draw()}
  preview()
 }
 for(const [id,k] of [['sizeAT','size'],['seasonAT','season'],['timeAT','time'],['skyAT','sky']]){
  const el=$(id);el.value=s[k]||el.options[0].value;el.onchange=()=>{s[k]=el.value;draw()}
 }
 $('overrideAT').value=override||'Inherit'
 $('overrideAT').onchange=e=>{override=e.target.selectedIndex?e.target.value:undefined;draw()}
 for(const [id,k] of [['movingAT','on'],['elkAT','breath'],['checkAT','checks']]){
  $(id).checked=k==='breath'?motion[k]!==false:!!motion[k];$(id).onchange=e=>{motion[k]=e.target.checked;preview()}
 }
 $('seasonColors').onchange=e=>{theme.seasonal=e.target.checked;draw()}
 $('dayMode').onclick=()=>{night=false;draw()}
 $('nightMode').onclick=()=>{night=true;draw()}
 $('cancelPaint').onclick=closeDlg
 $('applyPaint').onclick=()=>{
  setLocalMode(night)
  const changed=initial!==JSON.stringify(theme)||db.sceneOverride!==override
  if(!changed){closeDlg();render();return}
  db.theme=theme
  if(override)db.sceneOverride=override;else delete db.sceneOverride
  shareAppearance();closeDlg();save('Appearance saved')
 }
 draw();$('tabStyle').click()
}

