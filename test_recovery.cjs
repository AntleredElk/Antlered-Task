const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
 const b=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
 try{
 const p=await b.newPage({hasTouch:true,viewport:{width:1280,height:720}});const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.setDefaultTimeout(4500);p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:8787/')
 await p.fill('#ownerName','Test');await p.fill('#ownerPassword','a-test-password');await p.fill('#passcode',fs.readFileSync(process.env.RELAY_DATA+'/owner-setup.txt','utf8').trim());await p.click('#proceed');await p.waitForSelector('#accountBtn:visible')
 const ev=fn=>p.evaluate(fn),click=id=>p.click('#'+id)
 const log=async(q,name)=>{
 await q.evaluate(()=>edit(db.tasks[0]?.id))
 if(name==='First'){await q.fill('#requester','Team');await q.fill('#request','Review')}
 await q.fill('#action',name);await q.click('#update')
 }
 const tick=async q=>{await q.evaluate(()=>{document.activeElement.blur();window.dispatchEvent(new Event('focus'))});await q.waitForTimeout(480)}
 const sync=async q=>{await tick(q);await q.waitForFunction(()=>$('syncState').textContent==='Synced',null,{timeout:13000})}
 for(const name of ['First','Second','Third'])await log(p,name)
 await sync(p)
 const other=await b.newPage();other.setDefaultTimeout(6000)
 await other.goto('http://127.0.0.1:8787/')
 await other.fill('#ownerName','Test');await other.fill('#ownerPassword','a-test-password');await other.click('#proceed')
 await other.waitForSelector('tbody tr')
 await other.context().setOffline(true)
 for(const name of ['Device','Device two'])await log(other,name)
 for(const name of ['Office','Office two'])await log(p,name)
 await sync(p);await other.context().setOffline(false);await tick(other)
 await other.waitForFunction(()=>$('syncState').textContent==='Conflict',null,{timeout:10000})
 await other.click('#syncState');await other.click('button:text("Use server for conflicts")')
 await sync(other);await sync(p)
 for(const q of [p,other])assert.deepEqual(await q.evaluate(()=>db.tasks[0].history.map(h=>h.action)),['First','Second','Third','Office'])
 console.log('Both sessions retain all four expected history entries')
 await other.close()
 await ev(async()=>{await replicaApp.notes([{path:'Test.md',text:'Pads',needs:[{customer:'Example',topic:'pads',kind:'need'}],rev:null}]);connect(T(db.tasks[0]),N('Test.md',false));save()})
 await sync(p)
 const dl=p.waitForEvent('download');await ev(()=>download());const file=await (await dl).path()
 await ev(()=>vaultMenu());await click('addVault');await p.fill('#vaultName','Blank');await click('makeVault');await p.waitForURL(/vault=/);await p.waitForSelector('#accountBtn:visible')
 await ev(()=>settings());await p.setInputFiles('#file',file);await p.click('button:text("Restore backup")');await p.click('.decisionAccept');await sync(p)
 await p.reload();await p.waitForSelector('#accountBtn:visible')
 assert.deepEqual(await ev(()=>[db.tasks[0].history.length,initialRelay.notes['Test.md'].needs[0].topic,adjacent(T(db.tasks[0]))]),[4,'pads',['note:Test.md']])
 await ev(()=>vaultMenu());await p.click('.vaultEntry button:text("Edit")');await p.fill('#vaultName','Restored');await p.uncheck('#features [value=map]');await click('makeVault')
 await p.waitForFunction(()=>typeof vault!=='undefined'&&vault.name==='Restored')
 await p.waitForSelector('#accountBtn:visible')
 assert.deepEqual(await ev(()=>[enabled('map'),db.tasks.length]),[false,1])
 console.log('New vault backup restore, link, highlights, edit modules and rename passed')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
