import {Window} from 'happy-dom'
import {indexedDB} from 'fake-indexeddb'
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert'
const read=n=>fs.readFileSync('dist/'+n,'utf8')
let cloud={data:{db:{tasks:[],width:{},columns:['requester','supplier','action'],saved:[],sort:'default',dark:false},todoState:{items:[],expanded:false},notes:{}},rev:'a'}
let online=true
async function start(){
const w=new Window({url:'https://test.invalid/',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableJavaScriptEvaluation:true}})
const d=w.document
d.write(read('index.html').split('<script src="merge')[0].replaceAll(/<link[^>]*>/g,''))
const ctx=w
w.Option=function(t,v){return Object.assign(d.createElement('option'),{text:t,value:v})}
const run=s=>vm.runInContext(s,ctx)
w.indexedDB=indexedDB;w.structuredClone=structuredClone
w.fetch=async (path,opt)=>{
 if(!online)throw Error('Offline')
 const p=JSON.parse(opt.body)
 if(path.endsWith('push')){cloud={data:p.data,rev:cloud.rev+'x'}}
 const result=path.endsWith('status')?{authenticated:true,owner:true}:path.endsWith('push')?cloud:{vaults:[],changed:p.known.work===cloud.rev?{}:{work:cloud}}
 return {ok:true,json:()=>structuredClone(result)}
}
w.setInterval=()=>0
const orig=d.head.append.bind(d.head)
d.head.append=s=>{if(s.tagName!=='SCRIPT')return orig(s);try{run(read(new URL(s.src).pathname.slice(1)));s.onload()}catch(e){console.log(s.src,e);s.onerror(e)}}
run(read('merge.js'))
run(read('sync.js').replace('return {save,devices,notes:','return {sync,save,devices,notes:'))
for(let i=0;i<30&&d.querySelector('#gate');i++)await new Promise(r=>setTimeout(r,25))
if(d.querySelector('#gate'))throw Error(d.querySelector('#gate').textContent)
return {run,d,w}
}
const {run,d,w}=await start()
w.Worker=class{
 constructor(){
 const ctx=this.ctx=vm.createContext({TextDecoder,TextEncoder,console,importScripts:()=>vm.runInContext(read('sheetjs.js'),ctx),postMessage:m=>this.onmessage({data:m})})
 vm.runInContext(read('sheetreader.js'),ctx)
 }
 postMessage(data){
 if(data.bytes)data.bytes=Array.from(new Uint8Array(data.bytes));this.ctx.data=data
 vm.runInContext("if(data.bytes)data.bytes=new Uint8Array(data.bytes).buffer;onmessage({data})",this.ctx)
 }
 terminate(){}
}
const by=id=>d.getElementById(id)
async function open(file){
 run(by('importTaskBtn').getAttribute('onclick'))
 const drop=by('dropTasks')
 drop.ondrop({preventDefault(){},stopPropagation(){},dataTransfer:{files:[file]}})
 await new Promise(r=>setTimeout(r,100))
 console.log(by('totalIn').textContent,by('readIssue').textContent)
}
let file=new w.File([process.argv[2]?fs.readFileSync(process.argv[2]):await run("reportFile('ods',[['Requester','Request'],...Array.from({length:15},(_,i)=>['Client '+i,'Pads'])],[20,20])").arrayBuffer()],'test.ods')
await open(file)
assert(!by('applyIn').disabled)
assert.equal(run('all().length'),0)
by('applyIn').click()
await new Promise(r=>setTimeout(r,30))
assert.equal(run('all().length'),15)
await open(file)
assert(by('applyIn').disabled)
by('abortIn').click()
const undoImport=run('undo()')
await new Promise(r=>setTimeout(r,30))
w.document.querySelector('.decisionAccept').click()
await undoImport
assert.equal(run('all().length'),0)
for(const kind of ['xlsx','ods','csv']){
 const blob=run("reportFile('"+kind+"',[['Requester','Request','Supplier','Status'],['Éric','Pads','Fujipoly','Waiting']],[20,20,20,20])")
 await open(new w.File([await blob.arrayBuffer()],'roundtrip.'+kind))
 assert(!by('applyIn').disabled)
 by('applyIn').click()
 assert.equal(run('all()[0].requester'),'Éric')
 await run('undo()')
}
console.log('Import, duplicates, undo, export round trips passed')
process.exit()
