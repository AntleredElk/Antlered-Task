// Launch the staged Linux application or simulate the Android asset origin in Chromium.
// Use a disposable app profile and block all server calls.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),pw=require('playwright')
;(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'antlered-test-'))
 let app
 try{
 let p
 if(process.env.BIN){
  app=await pw._electron.launch({executablePath:process.env.BIN,args:process.env.TEST_CONTAINER?['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']:[],env:{...process.env,XDG_CONFIG_HOME:root},timeout:30000})
  p=await app.firstWindow()
 }else{
  const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
  app=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
  p=await app.newPage({isMobile:true,viewport:{width:360,height:740},hasTouch:true})
  await p.addInitScript(()=>{window.AndroidLink={send(){throw Error('Unexpected server access')}}})
  await p.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!=='https://antlered.invalid'||!/^\/[\w.-]*$/.test(u.pathname))return route.abort()
   const file=path.join(process.env.ASSETS||'dist',u.pathname.slice(1)||'index.html')
   return fs.existsSync(file)?route.fulfill({path:file}):route.abort()
  })
  await p.goto('https://antlered.invalid/?launch=1')
 }
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
 const ev=f=>p.evaluate(f)
 await p.click('#standalone');await p.waitForSelector('#accountBtn')
 await ev(async()=>{await replicaApp.notes([{path:'Customer.md',text:'---\nsupplier: Fujipoly\n---\nHello',rev:null}]);openNotes()})
 if(!process.env.BIN)await p.click('#tree button')
 await p.waitForSelector('#reader')
 assert(!(await p.innerText('#reader')).includes('Fujipoly'))
 assert.equal(await ev(()=>mapIndex(notes).mentions.get(nameKey('Fujipoly'))?.size||0),0)
 await p.click('#properties summary')
 assert((await p.innerText('#properties')).includes('Fujipoly'))
 await p.click('#reader');assert.equal(await p.inputValue('#md'),'Hello')
 await p.fill('#md','Fujipoly');await p.press('#md','Control+s')
 await p.waitForFunction(()=>current.text.endsWith('Fujipoly'))
 await ev(()=>leaveDraft());await ev(()=>replicaApp.flush())
 assert.equal(await ev(()=>mapIndex(notes).mentions.get(nameKey('Fujipoly'))?.size||0),1)
 await p.click('#noteMenu');await p.click('#trashNote');await p.click('.decisionAccept')
 await p.waitForFunction(()=>!notes.length)
 await ev(()=>trashList());await p.click('#emptyTrash');await p.click('.decisionAccept')
 await p.waitForFunction(()=>$('emptyTrash').disabled)
 await ev(()=>replicaApp.flush());await p.reload();await p.waitForSelector('#accountBtn')
 assert.equal(await ev(async()=>(await replicaApp.notes()).length),0)
 assert.deepEqual(errors,[])
 console.log(process.env.BIN?'Linux Electron':'Chromium with mobile assets','standalone YAML, Map and purge passed')
 }finally{await app?.close();fs.rmSync(root,{recursive:true,force:true})}
})()
