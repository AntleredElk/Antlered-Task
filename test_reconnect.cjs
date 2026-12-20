const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
 const b=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
 try{
 const p=await b.newPage({hasTouch:true,viewport:{width:1280,height:720}});const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:8787/')
 await p.fill('#ownerName','Test');await p.fill('#ownerPassword','a-test-password');await p.fill('#passcode',fs.readFileSync(process.env.RELAY_DATA+'/owner-setup.txt','utf8').trim());await p.click('#proceed');await p.waitForSelector('#accountBtn:visible')
 const ev=fn=>p.evaluate(fn),click=id=>p.click('#'+id)
 const sync=async q=>{
  await q.evaluate(()=>{document.activeElement.blur();dispatchEvent(new Event('focus'))})
  await q.waitForFunction(()=>$('syncState').textContent==='Synced',null,{timeout:30000})
 }
 const path='Remove.md'
 for(const conflict of [false,true]){
  await p.evaluate(path=>replicaApp.notes([{path,text:'Saved',rev:null}]),path)
  await sync(p)
  const q=await b.newPage()
  q.setDefaultTimeout(20000)
  await q.goto('http://127.0.0.1:8787/')
  await q.fill('#ownerName','Test');await q.fill('#ownerPassword','a-test-password');await q.click('#proceed')
  await q.waitForSelector('#accountBtn')
  await q.context().setOffline(true)
  await q.evaluate(async conflict=>{
   const [note]=await replicaApp.notes()
   if(!note)throw Error('Missing local copy')
   if(conflict)await replicaApp.notes([{...note,text:'Offline changes'}])
   else{todoState.items.push(newItem('Unrelated'));await replicaApp.save()}
  },conflict)
  await p.evaluate(async path=>{
   db.bookTrash=[{name:path,paths:[path],single:true,at:date()}];await replicaApp.save();trashList()
  },path)
  await p.click('#emptyTrash');await p.click('.decisionAccept')
  await p.waitForFunction(()=>$('emptyTrash').disabled)
  await p.evaluate(()=>closeDlg());await sync(p)
  assert(!fs.existsSync(process.env.RELAY_NOTES+'/'+path))
  await q.context().setOffline(false)
  if(conflict){
   await q.waitForFunction(()=>$('syncState').textContent==='Conflict',null,{timeout:30000})
   assert(!fs.existsSync(process.env.RELAY_NOTES+'/'+path))
   await q.click('#syncState')
   assert((await q.innerText('#devices')).includes('Offline changes'))
   await q.click('button:text("Use server for conflicts")')
  }
  await sync(q);await sync(p)
  assert.equal(await q.evaluate(async()=>(await replicaApp.notes()).length),0)
  assert(!fs.existsSync(process.env.RELAY_NOTES+'/'+path))
  assert.equal(await q.evaluate(()=>todoState.items[0].text),'Unrelated')
  await q.close()
  console.log(conflict?'Offline note edit flagged before resolving in favor of deletion':'Unrelated offline edit synced without resurrecting purged note')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
