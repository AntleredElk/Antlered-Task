const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
 const b=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
 try{
 const p=await b.newPage({hasTouch:true,viewport:{width:1280,height:720}});const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.setDefaultTimeout(16000);p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:8787/')
 await p.fill('#ownerName','Test');await p.fill('#ownerPassword','a-test-password');await p.fill('#passcode',fs.readFileSync(process.env.RELAY_DATA+'/owner-setup.txt','utf8').trim());await p.click('#proceed');await p.waitForSelector('#accountBtn:visible')
 const ev=fn=>p.evaluate(fn),click=id=>p.click('#'+id)
 const wait=()=>p.waitForTimeout(230),ok=()=>p.click('.decisionAccept')
 const sync=async()=>{await wait();await ev(()=>{document.activeElement.blur();dispatchEvent(new Event('focus'))});await p.waitForFunction(()=>$('syncState').textContent==='Synced',null,{timeout:30000})}
 const times=await ev(()=>['2026-06-21T20:55Z','2026-12-21T20:55Z','2026-12-21T22:00Z'].map(s=>skyClock(new Date(s),placeAT)))
 console.log(times)
 assert.deepEqual(times.map(x=>x.time),['Day','Evening','Night'])
 assert.deepEqual(await ev(()=>[19,20,21,25].map(x=>inactiveDays('2026-12-18','2026-12-'+x,true))),[0,0,1,5])
 await ev(()=>settings());await p.selectOption('#idleMode','calendar');assert.equal(await ev(()=>weekdaysOn()),false);await ev(()=>closeDlg())
 await ev(()=>edit());await p.fill('#requester','Testing');await p.fill('#request','Parts')
 await p.click('#dateOptions summary');await p.fill('#openedOn','2026-01-01');await click('update')
 assert.equal(await ev(()=>all()[0].updated),'2026-01-01')
 await p.click('[data-task-id]',{button:'right'})
 const box=await p.locator('.context9').boundingBox();console.log(box);assert(box.height<420);await p.keyboard.press('Escape')
 const open=async()=>{await ev(()=>edit(all()[0].id));await p.click('#dateOptions summary')}
 await open();await p.fill('#action','Now');await p.fill('#logOn','2026-01-10');await click('update')
 await open();await p.fill('#action','Earlier');await p.fill('#logOn','2026-01-05');await click('update');await ok();await wait()
 assert.deepEqual(await ev(()=>[all()[0].action,all()[0].history.at(-1).action]),['Now','Earlier'])
 await open();await p.fill('#updatedOn','2026-01-09');await click('correct')
 assert.equal(await ev(()=>all()[0].updated),'2026-01-09')
 await open();await p.selectOption('#status','Completed');await p.fill('#closedOn','2026-01-15');await click('correct')
 assert.equal(await ev(()=>all()[0].closedAt),'2026-01-15')
 await open();await p.fill('#closedOn','2026-01-16');await click('correct')
 assert.equal(await ev(()=>all()[0].lifecycle.at(-1).at),'2026-01-16')
 await ev(()=>customize());await click('tabLandscape');await p.selectOption('#sizeAT','Compact')
 await p.selectOption('#placeAT','Custom');await p.fill('#latAT','98');assert(await p.isDisabled('#applyPaint'))
 await p.selectOption('#placeAT','Seoul');await p.selectOption('#timeAT','Aurora');await click('applyPaint');await wait()
 assert.equal(await ev(()=>placeAT[2]),'Asia/Seoul')
 await p.setViewportSize({width:1920,height:900})
 for(const season of ['Winter','Spring','Autumn','Summer','Ocean','Cyberpunk'])for(const size of ['Full','Compact']){
  for(const time of ['Dawn','Day','Evening','Night','Aurora']){
   const row=await p.evaluate(async({season,size,time})=>{
    const scene={season,size,time,art:season==='Ocean'?'ocean':season==='Cyberpunk'?'cyber':'lake',sky:'Rain',nightRow:3}
    renderShore(scene)
    const {file,row}=shoreArt(scene)
    await shoreLoad(file)
    if(shoreButton.hidden)throw Error('No banner')
    return row
   },{season,size,time})
   if(season!=='Cyberpunk')assert.equal(row,['Dawn','Day','Evening','Night','Aurora'].indexOf(time))
   if(process.env.SHOTS10&&size==='Compact'&&time==='Night')await p.locator('#shore').screenshot({path:process.env.SHOTS10+'/'+season+'.png'})
  }
 }
 assert.deepEqual(errors,[])
 console.log('Beta 10 passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
