
// Illustrated banners. Keep the elk and cabin at their native proportions.
// Crop uniformly around the elk on small displays.
let shoreButton,shoreObserver,shoreState,shoreKey,shoreFrame,shoreSerial=0,sampleSerial=0
const shoreImages=new Map()
function shoreArt(scene){
 const lake=scene.art==='lake'
 const file=lake?scene.season:scene.art==='ocean'?'Ocean':'Cyberpunk'
 if(scene.size==='Compact'){
  const sky=scene.art==='cyber'&&['Dusk','Rain'].includes(scene.sky)?'-'+scene.sky:''
  return {file:file+sky+'-Compact',row:lake?{Spring:0,Summer:1,Autumn:2,Winter:4}[scene.season]:0}
 }
 const row=lake?({Dawn:0,Day:1,Evening:2,Night:new Date().getDate()%3?4:3}[scene.time]):0
 return {file,row}
}
function shoreLoad(file){
 if(!shoreImages.has(file)){
  const ready=new Promise((resolve,reject)=>{
   const im=new Image()
   im.onload=()=>resolve(im)
   im.onerror=()=>{shoreImages.delete(file);reject(Error('Landscape unavailable'))}
   im.src=file+'.png'
  })
  shoreImages.set(file,ready)
  if(shoreImages.size>2)shoreImages.delete(shoreImages.keys().next().value)
 }
 return shoreImages.get(file)
}
function shoreCanvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h
 return el
}
function winterPlate(b,x,y){
 const sample=b.getImageData(x+36,y+6,62,42),patch=b.getImageData(x-27,y,62,42)
 for(let i=0;i<patch.data.length;i+=4){
  const dx=i/4%62,dy=Math.floor(i/248)
  const blend=Math.min(1,dx/3,Math.max(0,(1-((dx-27)/36)**2-((dy-24+dx*.12)/21)**2)*2.25))
  for(let k=0;k<3;k++)patch.data[i+k]+=(sample.data[i+k]-patch.data[i+k])*blend
 }
 b.putImageData(patch,x-27,y)
 b.drawImage(b.canvas,x-19,y+23,7,8,x-28,y+23,7,8)
}
function shorePlate(im,scene,row){
 const lake=scene.art==='lake',compact=scene.size==='Compact',atlas=lake&&!compact
 const h=atlas?200:im.height,src=shoreCanvas(im.width,h),b=src.getContext('2d',{willReadFrequently:true})
 const y=atlas?[2,207,412,617,822][row]:0
 b.drawImage(im,0,y,im.width,h,0,0,im.width,h)
 const winter=lake&&scene.season==='Winter'
 const mouth=compact?29:[80.5,80.5,82,79,82.45][row]
 if(winter&&atlas)winterPlate(b,448,Math.round(mouth)-23)
 if(winter&&compact){
  // Replace painted vapour with nearby sky so the breath toggle works.
  const patch=b.getImageData(348,12,52,33),sky=b.getImageData(407,12,52,33)
  for(let i=0;i<patch.data.length;i+=4){
   const x=(i/4)%52,y=Math.floor(i/208)
   const fade=Math.max(0,Math.min(1,x/3,(52-x)/7,y/8,(33-y)/7))
   for(let k=0;k<3;k++)patch.data[i+k]+=(sky.data[i+k]-patch.data[i+k])*fade
  }
  b.putImageData(patch,348,12)
 }
 return {src,winter,mouth}
}
function shoreFit(canvas,plate,scene){
 const w=canvas.width,h=canvas.height,base=shoreCanvas(w,h),c=base.getContext('2d'),src=plate.src
 c.imageSmoothingQuality='high'
 const compact=scene.size==='Compact',lake=scene.art==='lake'
 const focus=compact?(scene.art==='ocean'?255:320):(lake?365:scene.art==='ocean'?250:365)
 const scale=Math.max(h/src.height,Math.min(w/src.width,h/src.height*(compact?1:lake?1.1:1.03)))
 const width=src.width*scale,top=(h-src.height*scale)/2
 const left=width<=w?(w-width)/2:Math.min(0,Math.max(w-width,w*.26-focus*scale))
 // Restore the Beta 5 lake composition only where Full would add blurred margins.
 if(width<w-.5 && lake && scene.size==='Full'){
  const fit=h/src.height
  const a=Math.round(515*fit),b=w-Math.round((src.width-1140)*fit)
  c.drawImage(src,0,0,515,src.height,0,0,a,h)
  c.drawImage(src,515,0,625,src.height,a,0,b-a,h)
  c.drawImage(src,1140,0,src.width-1140,src.height,b,0,w-b,h)
  return {base,scale:fit,left:0,top:0}
 }
 if(width<w-.5){
  // Ultra-wide screens get softly blended margins behind the intact art.
  c.save()
  const zoom=w/src.width*1.08
  c.filter='blur('+Math.ceil(h*.09)+'px)'
  c.drawImage(src,-w*.04,(h-src.height*zoom)/2,w*1.08,src.height*zoom)
  c.restore()
  const fade=Math.min(width*.055,h*.55)
  const layer=shoreCanvas(w,h),ctx=layer.getContext('2d')
  ctx.drawImage(src,left,top,width,src.height*scale)
  const mask=ctx.createLinearGradient(left,0,left+width,0)
  mask.addColorStop(0,'transparent');mask.addColorStop(fade/width,'black')
  mask.addColorStop(1-fade/width,'black');mask.addColorStop(1,'transparent')
  ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,w,h)
  c.drawImage(layer,0,0)
 }else c.drawImage(src,left,top,width,src.height*scale)
 return {base,scale,left,top}
}
function drawSample(scene){
 const sample=$('sampleAT'),id=++sampleSerial,{file,row}=shoreArt(scene)
 sample.width=1200;sample.height=scene.size==='Compact'?60:scene.art==='lake'?156:116
 shoreLoad(file).then(im=>{
  if(id!==sampleSerial||!sample.isConnected)return
  const plate=shorePlate(im,scene,row)
  sample.getContext('2d').drawImage(shoreFit(sample,plate,scene).base,0,0)
 }).catch(()=>{sample.hidden=true})
}
function atmosphere(c,scene,w,h,seconds,row){
 const lake=scene.art==='lake',night=row>=3
 const snow=lake&&scene.season==='Winter',fall=lake&&scene.season==='Autumn',summer=lake&&scene.season==='Summer'
 const {sin,cos}=Math
 c.save()
 if(lake&&(!summer||night||row===2)){
  c.fillStyle=snow?'#ffffff':fall?'#ffc164':summer?'#fff8a3':'#ffe0ec'
  for(let j=1;j<w/8;j++){
   let x=(j*381.872+w*.04+sin(seconds*.8+j)*8)%w,y=((j*31.719+seconds*(8+6*(j%4)))/180%1)*h
   if(summer)y=h*(.74+.11*sin(j+seconds*.41))
   c.globalAlpha=summer?Math.max(0,sin(seconds*1.4+j)):.68
   c.beginPath();c.ellipse(x,y,summer?1.25:snow?1+j%3*.35:2.3,snow?1+j%3*.35:1,j+seconds,0,Math.PI*2);c.fill()
  }
 }
 if(scene.art==='cyber'){
  c.strokeStyle='#b9dfff';c.globalAlpha=.3
  c.beginPath()
  for(let j=0;j<w/9;j++){
   const y=(j*83.45+seconds*(167+30*(j%4)))%(h+12)-12,x=j*61.85%w
   c.moveTo(x,y);c.lineTo(x-2,y+8)
  }
  c.stroke()
 }
 c.globalCompositeOperation='screen'
 for(let j=0;j<95;j++){
  const x=w*(.04+.94*((j*.6337)%1))
  const y=h*((lake?.775:.877)+.102*sin(j*55)**2)
  if(x<w*.35||x>w*.78)continue
  c.globalAlpha=.45*Math.max(0,sin(seconds*1.7+j))**3
  c.fillStyle=scene.art==='cyber'?'#ff84db':'#e4feff'
  c.fillRect(x+sin(seconds+j)*4,y,1+8*(j%7)/7,1)
 }
 if(lake&&night){
  for(let j=0;j<50;j++){
   c.globalAlpha=.78*Math.max(0,cos(seconds*1.3+j))**5
   c.fillStyle='#fff'
   c.fillRect((j*.719%1)*w,(j*.819%1)*h*.21,1.3,1.3)
  }
  if(row===4){
   const x=w*(.46+.12*sin(seconds*.28)),g=c.createRadialGradient(x,0,0,x,0,w*.18)
   g.addColorStop(0,'#2beebc');g.addColorStop(1,'transparent')
   c.globalAlpha=.19+.085*sin(seconds);c.fillStyle=g;c.fillRect(0,0,w,h*.31)
  }
 }
 c.restore()
}
function renderShore(scene){
 const visible=['Compact','Full'].includes(scene.size)
 if(!visible&&!shoreButton)return
 if(!shoreButton){
  shoreButton=document.createElement('button');shoreButton.id='shore'
  shoreButton.innerHTML='<canvas aria-hidden="true"></canvas>'
  shoreButton.onclick=toggleShore;document.querySelector('header').after(shoreButton)
  shoreObserver=new ResizeObserver(()=>renderShore(shoreState));shoreObserver.observe(shoreButton)
 }
 shoreState=scene
 shoreButton.dataset.art=scene.art
 shoreButton.hidden=!visible;shoreButton.classList.toggle('wide',scene.size==='Full')
 const {file,row}=shoreArt(scene),w=shoreButton.clientWidth,h=shoreButton.clientHeight
 const key=JSON.stringify([scene,w,h,document.hidden,row])
 if(shoreKey===key)return
 shoreKey=key;cancelAnimationFrame(shoreFrame)
 const serial=++shoreSerial
 if(!visible||document.hidden||!w||!h)return
 const full=scene.size==='Full',label=scene.art==='lake'?scene.season+(full?' · '+scene.time:''):file
 shoreButton.setAttribute('aria-expanded',String(full))
 shoreButton.setAttribute('aria-label',(full?'Collapse':'Expand')+' landscape · '+label)
 const canvas=shoreButton.firstElementChild
 shoreLoad(file).then(im=>{
  if(serial!==shoreSerial)return
  const ratio=Math.min(2,window.devicePixelRatio||1)
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  const c=canvas.getContext('2d'),plate=shorePlate(im,scene,row),{base,scale,left,top}=shoreFit(canvas,plate,scene)
  let prev=-100
  function tick(now){
   if(serial!==shoreSerial)return
   if(now-prev>=40){
    c.drawImage(base,0,0);prev=now
    if(scene.moving){
     c.save();c.scale(ratio,ratio);atmosphere(c,scene,w,h,now/1000,row);c.restore()
     if(plate.winter&&scene.breath){
      c.save();c.translate(left+scale*(full?415.8:347),top+scale*plate.mouth)
      const unit=scale*(full?1:.82)
      c.scale(unit,unit);c.translate(-191.8,-76.45)
      winterBreath(c,Math.floor(now*.024)%120);c.restore()
     }
    }
   }
   if(scene.moving)shoreFrame=requestAnimationFrame(tick)
  }
  tick(performance.now())
 }).catch(e=>{if(serial===shoreSerial){shoreKey=null;shoreButton.hidden=true;console.warn(e.message)}})
}
document.addEventListener('visibilitychange',()=>{if(shoreState)renderShore(shoreState)})

function winterBreath(c,f){const tau=Math.PI*2
 c.globalCompositeOperation='screen'
 for(let n=0;n<94;n++){
 const s=n/93,t=(f/24-.4-s*1.06)/2.36
 if(t<=0||t>=1)continue
 const spread=1-Math.exp(-t*4)
 const d=60*(1-(1-t)**2.1)
 const x=191.8+d+spread*(2.1*Math.sin(n*4.9)+2.3*Math.cos(12*s+t*3))
 const y=76.45-6.2*spread-24*t**1.45+spread*(2.3*Math.sin(12*s-5*t)+Math.sin(1.37*n)*t*10+1.3*Math.cos(n*4.39))
 const size=.85+19*t**.78*(1+.24*Math.sin(2.54*n))
 const g=c.createRadialGradient(x,y,0,x,y,size)
 g.addColorStop(0,'#f4fbff');g.addColorStop(.39,'#cde6ff8a');g.addColorStop(.72,'#c3e6ff28');g.addColorStop(1,'#c3e6ff00')
 c.globalAlpha=.125*(1-t)**1.65*Math.min(1,t*80)*(1+.85*Math.exp(-t*10))*Math.sin(Math.PI*s)**.7*(.81+.19*Math.cos(tau*s*2))
 c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)
 }
}
