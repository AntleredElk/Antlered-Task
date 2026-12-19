const pw=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const chromium=process.env.TEST_SPARTICUZ?(await import('@sparticuz/chromium')).default:null
 const b=await pw.chromium.launch(chromium?{args:chromium.args,executablePath:await chromium.executablePath()}:{headless:true})
 try{
 const p=await b.newPage()
 p.setDefaultTimeout(4500);p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:8787/')
 await p.fill('#ownerName','Test');await p.fill('#ownerPassword','a-test-password');await p.fill('#passcode',fs.readFileSync(process.env.RELAY_DATA+'/owner-setup.txt','utf8').trim());await p.click('#proceed');await p.waitForSelector('#accountBtn:visible')
 const open=async()=>{await p.evaluate(()=>settings());await p.getByRole('button',{name:'Appearance',exact:true}).click()}
 await open()
 const results=await p.evaluate(()=>{
 const result=[]
 for(const preset of ['classic','trail','sticker','hours','ocean','cyber']){
 document.querySelector('[data-look='+preset+']').click()
 for(const mode of ['dayMode','nightMode']){
 document.getElementById(mode).click()
 const field=document.querySelector('#inks input')
 let blocked=0,mismatch=0,lost=0,switched=0
 for(let h=0;h<360;h++){
 const hex='#'+[0,8,4].map(offset=>{const k=(offset+h/30)%12;return Math.round(255*(.5-.5*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('')
 field.value=hex;field.dispatchEvent(new Event('input',{bubbles:true}))
 if(field.value!==hex||field.nextElementSibling.textContent!==hex)lost++
 if(document.getElementById('applyPaint').disabled)blocked++
 if(document.body.style.getPropertyValue('--accent')!==hex)mismatch++
 if(document.body.classList.contains('dark')!==(mode==='nightMode'))switched++
 }
 result.push({preset,mode,blocked,mismatch,lost,switched})
 }
 }
 return result
 })
 for(const r of results)assert.equal(r.blocked+r.mismatch+r.lost+r.switched,0,JSON.stringify(r))
 console.log(results.length*360,"hue checks passed")
 await p.click('[data-look=classic]')
 const state=()=>p.evaluate(()=>[document.body.style.getPropertyValue('--accent'),document.getElementById('applyPaint').disabled,document.body.classList.contains('dark')])
 const field=p.locator('#inks input').first()
 for(const mode of ['dayMode','nightMode']){
 await p.click('#'+mode)
 for(const color of ['#ffff00','#00ff00','#00ffff','#0000ff','#990033','#ffffff','#000000']){
 await field.fill(color);console.log(mode,color,await state())
 }
 }
 await p.click('#seasonColors');assert(await field.isDisabled());await p.click('#seasonColors');assert(await field.isEnabled())
 await p.click('#dayMode');await field.fill('#2459ad');await p.click('#cancelPaint');await p.waitForTimeout(100);console.log('cancel',await state())
 await open();await field.fill('#2459ad');await p.click('#applyPaint');await p.waitForTimeout(500);await p.reload();await p.waitForSelector('#accountBtn:visible');await open();console.log('reload',await state())
 await p.click('#nightMode');await field.fill('#0000ff');await p.click('#dayMode');await p.click('#applyPaint');await p.waitForTimeout(150);await p.evaluate(()=>dark());console.log('hidden invalid mode',await state())
 }finally{await b.close()}
})()
