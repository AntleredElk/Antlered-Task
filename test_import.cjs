const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const read=x=>fs.readFileSync('dist/'+x+'.js','utf8')
const ctx=vm.createContext({TextDecoder,TextEncoder,console,importScripts:()=>vm.runInContext(read('sheetjs'),ctx),postMessage:m=>ctx.message=m})
vm.runInContext(read('sheetreader'),ctx)
vm.runInContext(read('import')+';this.logic=taskImport',ctx)
const logic=ctx.logic
function check(ext,input,index=0){
 ctx.input=Array.from(input)
 vm.runInContext("onmessage({data:{bytes:new Uint8Array(input).buffer,ext:'"+ext+"'}})",ctx)
 if(ctx.message.error)throw Error(ctx.message.error)
 vm.runInContext('onmessage({data:{index:'+index+'}})',ctx)
 const {rows,error}=ctx.message
 if(error)throw Error(error)
 const h=logic.findHeader(rows),mapping=logic.auto(rows[h])
 const batch=logic.plan(rows,h,mapping,[],'2026-12-18','mdy')
 console.log(ext,batch.length,'rows',batch.filter(x=>x.error).map(x=>[x.row,x.error]),mapping.join(' '))
 return {batch,rows,h,mapping}
}
if(process.argv[2]){
 const {batch,rows,h,mapping}=check('ods',fs.readFileSync(process.argv[2]))
 assert.equal(batch.length,15)
 assert.equal(batch.filter(x=>x.take).length,15)
 assert.equal(batch[0].task.opened,'2026-12-02')
 assert.equal(batch[0].task.updated,'2026-12-17')
 assert.equal(batch[0].task.status,'Waiting')
 assert.equal(batch[5].task.rf,'PO')
 assert.equal(batch[11].task.updated,'')
 assert.equal(logic.plan(rows,h,mapping,batch.map(x=>x.task),'2026-12-18','mdy').filter(x=>x.take).length,0)
}
const csv=check('csv',Buffer.from('Requester;Supplier;Request;Status;Parts;Samples;Last update\r\nSociété;X;"First; line\nSecond";Done;00123;Yes;12/17/26\r\nSociété;X;"First; line\nSecond";Done;00123;Yes;12/17/26\r\n;X;Bad;Open;;;\r\nFoo;X;Fix date;Open;;;02/31/2026'))
assert.equal(csv.batch[0].task.requester,'Société')
assert.equal(csv.batch[0].task.parts[0],'00123')
assert.equal(csv.batch[0].task.status,'Completed')
assert.equal(csv.batch[0].task.samples,true)
assert.equal(csv.batch[1].dup,true);assert(csv.batch[2].error);assert(csv.batch[3].error)
for(const ext of ['xlsx','xls','ods']){
 const data=vm.runInContext(`(()=>{const b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['skip']]),'Intro');XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['Report'],['Requester','Request','Opened','RF','End customer','Urgent'],['TTI','Test','2026-03-22','Quote','Testco','Yes']]),'Work');return XLSX.write(b,{type:'array',bookType:'${ext}'})})()`,ctx)
 const {batch}=check(ext,new Uint8Array(data),1)
 assert.equal(batch[0].task.requester,'TTI');assert.equal(batch[0].task.customer,'Testco');assert(batch[0].task.urgent)
}
console.log('Passed')
ctx.archive=true
const history=check('csv',Buffer.from('Requester,Request,Status,Closed\nA,Old,,2024-01-02T09:30:00.000Z\nB,Missing,,\nC,Invalid,Waiting,2020-02-03\nD,Earlier,Cancelled,2023-01-01'))
assert.equal(history.batch[0].task.closedAt,'2024-01-02T09:30:00.000Z')
assert.equal(history.batch[1].task.status,'Completed')
assert.equal(history.batch[1].task.closedAt,undefined)
assert(history.batch[2].error)
assert.equal(history.batch[3].task.closedAt,'2023-01-01')
console.log('Archive timestamps and missing status passed')
