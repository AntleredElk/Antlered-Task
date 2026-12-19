
// Paint the landscape once per size or lighting change. Only animate the foreground.
const shoreSky={
 Dawn:['#8378b7','#ffac9a','#ffebaf','#685987','#36436b','#192e48','#f59983'],
 Day:['#70bee2','#bae5ed','#fff5cf','#739eb3','#34687e','#14384a','#51adbc'],
 Evening:['#514182','#ef7e77','#ffcd72','#73547b','#453967','#24203e','#cf757a'],
 Night:['#0a1234','#144271','#6c9dae','#284568','#162e53','#091933','#23517e']
}
const shoreLeaf={Spring:['#863e60','#ed829d','#ffd3da'],Summer:['#13544a','#36855d','#96bc62'],Autumn:['#8e3526','#d95525','#ffa53b'],Winter:['#29506c','#8bb5d5','#eefaff']}
let shoreButton,shoreObserver,shoreKey,shoreFrame,shoreState,alertUntil=0
function elkLift(){alertUntil=performance.now()+2400}
function landscape(w,h,scene){
 const {season,time}=scene,[top,mid,light,far,back,near,water]=shoreSky[time],leaf=shoreLeaf[season],night=time==='Night',winter=season==='Winter'
 const layer=document.createElement('canvas');layer.width=w;layer.height=h
 const c=layer.getContext('2d'),line=Math.round(h*.65),sun=Math.round(w*(time==='Evening'?.64:.39)),ySun=Math.round(h*(time==='Day'?.19:night?.23:.45))
 let seed=1843
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 function box(x,y,width,height,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(width),Math.ceil(height))}
 function fade(y,end,...colors){const g=c.createLinearGradient(0,y,0,end);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));box(0,y,w,end-y,g)}
 function poly(col,...pts){c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(Math.round(pts[i]),Math.round(pts[i+1]));c.closePath();c.fill()}
 fade(0,line,top,mid,light)
 if(night||time==='Evening'){
  for(let i=0;i<w/4;i++)box(r()*w,r()*line*.69,1,1,r()>.4?'#ffffff99':'#ffffff44')
  if(night&&new Date().getDate()%3!==0){
   for(let x=0;x<w;x++){
    const y=h*(.25+.1*Math.sin(x*.025)+.04*Math.sin(x*.06))
    const g=c.createLinearGradient(0,0,0,y+5)
    g.addColorStop(0,'#31ffc000');g.addColorStop(.8,'#55ffcc55');g.addColorStop(1,'#3fffd400')
    box(x,0,1,y+5,g)
   }
  }
 }
 const rad=h*.086
 for(let i=4;i>=1;i--){c.fillStyle=i===1?'#fffbce':'#ffedbc19';c.beginPath();c.arc(sun,ySun,rad*i,0,7);c.fill()}
 if(!night)for(let i=0;i<w/26;i++)box(r()*w,r()*line*.75,w*r()*.07+3,1+r()*h*.025,'#fff7e64a')
 // Snow-capped ridges with a clear central valley
 for(let j=0;j<2;j++){
  for(let x=-.05*w;x<w*1.12;x+=w*(.055+r()*.085)){
   const a=w*(.08+r()*.1),y=Math.round(h*(.07+j*.13+r()*.18+.29*Math.exp(-Math.pow((x-sun)/(w*.13),2))))
   poly(j?back:far,x-a,line,x,y,x+a,line)
   poly('#11173944',x,y,x+a,line,x+a*.19,line,x+a*.05,y+(line-y)*.47)
   const v=(line-y)*(winter?.5:.34)
   if(v>3)poly(night?'#81a8c7':time==='Day'?'#f2ffff':'#ffddd2',x,y,x+a*.33,y+v,x+a*.08,y+v*.55,x,y+v*.83,x-a*.065,y+v*.52,x-a*.35,y+v)
  }
 }
 function tree(x,y,z,col,bright){
  box(x,y-z,Math.max(1,z*.04),z,col)
  for(let k=0;k<5;k++){
   const a=z*(.077+k*.026),b=y-z+z*.14*k
   poly(col,x,b,x-a,b+z*.32,x,b+z*.29,x+a,b+z*.32)
   if(bright)poly(bright,x,b,x-a,b+z*.31,x-a*.24,b+z*.2,x+a*.4,b+z*.25)
  }
 }
 for(let x=0;x<w;x+=2){
  const z=h*(.06+.09*Math.abs(Math.sin(x/w*8))+.07*r())
  tree(x,line,z,back)
 }
 if(season==='Spring')fade(line-h*.09,line,'#fff7ff00','#fff7ff70')
 fade(line,h,water,back)
 for(let y=line;y<h;y++){
  const dx=Math.sin(y*5)*1.7
  c.globalAlpha=.45;c.drawImage(layer,0,Math.max(0,line-1-(y-line)),w,1,dx,y,w,1);c.globalAlpha=1
  const len=r()*h*.38
  box(sun-len/2+dx,y,len,1,'#fff7ca88')
 }
 for(let i=0;i<w*.7;i++)box(r()*w,line+r()*(h-line),r()*9,1,'#d8faff33')
 for(const side of [0,1]){
  c.save();if(side){c.translate(w,0);c.scale(-1,1)}
  poly(near,0,h*.49,w*(side ? .33:.16),h*.78,0,h*.89)
  for(let x=0;x<w*(side ? .32:.15);x+=2)tree(x,h*(.72+.056*x/(w*(side ? .32:.15))),(1-x/(w*(side ? .32:.15)))*h*(.18+.52*r())+3,near)
  for(let i=0;i<w*.05;i++){
   const x=w*r()*(side ? .24:.14),z=(1-x/(w*.28))*h*(.2+.63*r())
   tree(x,h*.8,z,leaf[0],leaf[1])
   if(!winter&&season!=='Summer')for(let j=0;j<z*.6;j++)box(x+(r()-.5)*z*.34,h*.77-r()*z*.72,2,2,leaf[1+Math.round(r())])
  }
  c.restore()
 }
 // Gabled cabin and lit windows
 const u=Math.min(h/55,w/225),cx=w*.835,cy=h*.79
 c.save();c.translate(Math.round(cx),Math.round(cy));c.scale(u,u)
 box(-13,-11,24,11,'#713c33');box(-12,-11,10,11,'#a15b38');box(5,-19,3,8,near)
 poly(near,-15,-10,-7,-19,7,-19,14,-10)
 poly('#ab6039',-13,-10,-7,-17,-1,-10)
 poly(winter?'#e3faff':'#ce7041',-15,-10,-7,-20,7,-20,14,-10,12,-11,6,-18,-7,-18,-14,-10)
 box(-9,-7,4,7,near)
 for(const x of [-12,-3,2,7])box(x,-7,2,3,time==='Day'?'#9bddea':'#ffda69')
 c.restore()
 if(night)box(0,0,w,h,'#0a14434a')
 for(const i of [0,1]){
  c.save();if(i){c.translate(w,0);c.scale(-1,1)}
  poly(near,0,h*.73,w*.12,h*.82,w*.24,h*.85,w*.36,h,0,h)
  if(winter)poly('#c3deeb',0,h*.72,w*.24,h*.84,w*.33,h*.97,w*.24,h*.89,0,h*.8)
  for(let j=0;j<6;j++)tree(r()*w*.12,h,h*(.49+r()*.61),near,winter?'#8bb5c6':back)
  c.restore()
 }
 return layer
}
function shoreDraw(canvas,bg,scene,t){
 const {width:w,height:h}=bg,c=canvas.getContext('2d')
 c.drawImage(bg,0,0)
 const activity=scene.elk&&scene.moving,travel=activity?t%32:13,walk=activity&&travel>7&&travel<15,step=!activity?0:Math.max(0,Math.min(1,(travel-7)/8)),sleep=scene.time==='Night'&&travel>16
 const scale=Math.min(h/58,w/245),x=w*(.202+.036*(1-Math.cos(step*Math.PI*2))*.5)
 c.save();c.translate(x,h*.85);c.scale(scale,scale)
 c.shadowColor='#ffe3a5';c.shadowBlur=1.6;c.fillStyle='#180f1c'
 if(step>0&&step<1)for(let i=0;i<5;i++){c.fillStyle=scene.season==='Winter'?'#293342':'#caa78a';c.fillRect((step>.5?1:-1)*(10+i*3),1+i%2,2,1);c.fillStyle='#180f1c'}
 if(step>.5&&step<1)c.scale(-1,1)
 if(sleep&&performance.now()>alertUntil){c.translate(0,1);c.scale(1,.56)}
 const line=(pts,width)=>{c.lineWidth=width;c.strokeStyle='#1b1120';c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke()}
 for(const a of [-8,-5,4,7]){
  const z=walk?Math.sin(t*6+a)*2:0
  line([a,-10,a+z*.5,-5,a+z,0],1.55)
 }
 c.beginPath();c.ellipse(0,-12,10,5,0,0,7);c.fill()
 c.shadowBlur=.8;c.translate(6,-13);c.rotate(!activity?-.18:performance.now()<alertUntil?-.4:!t?-.18:travel<7||sleep?1.47:walk?.2:-.3+.07*Math.sin(t*2))
 line([0,0,4,-9],6);line([3,-9,10,-11],4);line([4,-10,-3,-18,-8,-19,-11,-23],1.4)
 line([3,-11,1,-18,-3,-23],1.2);line([-3,-18,-4,-22,-4,-24],1);line([-7,-19,-8,-23],1)
 c.restore()
 const summer=scene.season==='Summer'
 if(summer&&scene.time==='Day')return
 c.fillStyle=summer?'#ffff89':shoreLeaf[scene.season][2]
 for(let i=1;i<w/10;i++){
  c.globalAlpha=.65+.35*Math.cos(i+t*2)
  const px=(i*137.4+Math.sin(t+i)*5)%w,py=summer?h*(.79+.1*Math.sin(i+t)):((i*29.3+t*6)%h)
  c.fillRect(Math.round(px),Math.round(py),summer?1:2,scene.season==='Autumn'?2:1)
 }
 c.globalAlpha=1
}
function drawSample(scene){
 const canvas=$('sampleAT')
 canvas.width=340;canvas.height=68;shoreDraw(canvas,landscape(340,68,scene),scene,0)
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
 shoreButton.hidden=!visible;shoreButton.classList.toggle('wide',scene.size==='Full')
 const key=JSON.stringify([scene,shoreButton.clientWidth,shoreButton.clientHeight,document.hidden,new Date().getDate()])
 if(shoreKey===key)return
 shoreKey=key;cancelAnimationFrame(shoreFrame)
 if(!visible||document.hidden||!shoreButton.clientWidth)return
 const full=scene.size==='Full'
 shoreButton.setAttribute('aria-expanded',String(full))
 shoreButton.setAttribute('aria-label',(full?'Collapse':'Expand')+' landscape · '+scene.season+' · '+scene.time)
 const canvas=shoreButton.firstElementChild
 canvas.width=Math.round(shoreButton.clientWidth*.8);canvas.height=Math.round(shoreButton.clientHeight*.8)
 const bg=landscape(canvas.width,canvas.height,scene)
 let prev=-100
 function tick(now){
  if(now-prev>=80){
   shoreDraw(canvas,bg,scene,scene.moving?now/1000:0);prev=now
  }
  if(scene.moving)shoreFrame=requestAnimationFrame(tick)
 }
 tick(performance.now())
}
document.addEventListener('visibilitychange',()=>{if(shoreState)renderShore(shoreState)})

