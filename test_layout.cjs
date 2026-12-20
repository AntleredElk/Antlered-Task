const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
 const b=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
 try{
 const modes=[[[760,700],[761,700],[820,900],[1024,768],[1130,720],[1131,720],[1200,720],[1280,720],[1366,768],[1440,900],[1536,864],[1680,1050],[1920,1080],[2560,1440],[3440,1440],[3840,2160]],[[320,568],[360,640],[390,844],[412,915],[600,960],[768,1024],[800,360],[915,412],[360,330]]]
 const failures=[]
 for(const [touch,sizes] of modes.entries()){
 const p=await b.newPage(touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 14; Mobile; wv) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 RelayAndroid/1'}:{})
 if(touch&&process.env.ASSETS)await p.route('http://127.0.0.1:8787/**',r=>{
 const path=process.env.ASSETS+'/'+(new URL(r.request().url()).pathname.slice(1)||'index.html')
 return fs.existsSync(path)&&r.request().method()==='GET'?r.fulfill({path}):r.continue()
 })
 p.on('pageerror',e=>failures.push(e.message))
 await p.goto('http://127.0.0.1:8787/')
 await p.fill('#ownerName','Test');await p.fill('#ownerPassword','a-test-password')
 if(!touch)await p.fill('#passcode',fs.readFileSync(process.env.RELAY_DATA+'/owner-setup.txt','utf8').trim())
 await p.click('#proceed');await p.waitForSelector('#accountBtn:visible')
 await p.evaluate(()=>{
 const base={customer:'Acme Systems',supplier:'Northline',requester:'Meridian',request:'Confirm whether the prototype can be delivered by January',action:'Sent the specifications to the supplier',next:'Confirm lead time and samples with the customer',rf:'Opportunity',parts:['ABC-123'],history:[],urgent:false,samples:true,opened:date(),updated:date(),confirmed:''}
 db.width.status=60
 db.tasks=['Completed','Cancelled','Waiting','To do','On hold'].map((status,i)=>({...base,status,id:crypto.randomUUID(),closedAt:i<2?date():undefined}))
 todoState.items=[newItem('Follow up on sample delivery'),newItem('Confirm receipt with the customer')]
 render()
 })
 const stages={archive:()=>page(true),tasks:()=>page(false),task:()=>edit(db.tasks[2].id),settings:()=>{closeDlg();settings()},appearance:()=>customize(),view:()=>{closeDlg();view()},filters:()=>{closeDlg();filters()},export:()=>{closeDlg();exportTasks()},import:()=>{closeDlg();$('importTaskBtn').click()},todo:()=>{closeDlg();openTodo()},notes:()=>openNotes(),map:async()=>{await openMap()}}
 for(const [stage,fn] of Object.entries(stages)){
 await p.evaluate(fn);await p.waitForTimeout(90)
 for(const [width,height] of sizes){
 await p.setViewportSize({width,height})
 const issues=await p.evaluate(async stage=>{
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 const issues=[]
 for(const q of ['html','nav','header','dialog[open]',...(['tasks','archive'].includes(stage)?['#box']:[])]){
 const n=document.querySelector(q);if(n&&n.scrollWidth>n.clientWidth+1)issues.push([q,n.scrollWidth-n.clientWidth])
 }
 if(['archive','tasks'].includes(stage)){
 const pills=document.querySelectorAll('td .pill')
 if(!pills.length)issues.push('missing rows')
 for(const n of pills)if(n.offsetHeight>34||n.offsetWidth>n.parentElement.offsetWidth)issues.push([n.innerText,n.offsetHeight,n.offsetWidth,n.parentElement.offsetWidth])
 }
 return issues
 },stage)
 if(issues.length)failures.push({stage,width,height,issues})
 if(process.env.SHOTS&&[320,390,1280,1024].includes(width)&&['tasks','archive','task','notes'].includes(stage))await p.screenshot({path:process.env.SHOTS+'/'+stage+width+'.png',scale:'css'})
 }
 }
 await p.close()
 }
 console.log('300 layout checks',JSON.stringify(failures));assert.equal(failures.length,0)
 }finally{await b.close()}
})()
