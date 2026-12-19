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
let a=await start()
online=false
await a.run("replicaApp.notes([{path:'Q.md',text:'Saved offline',rev:null,needs:[]}])")
await a.run("todoState.items.push({id:'abc',text:'Offline item',children:[],done:false});replicaApp.save()")
let b=await start()
assert.equal(b.run("todoState.items[0].text"),'Offline item')
assert.equal((await b.run("replicaApp.notes()"))[0].text,'Saved offline')
online=true
cloud.data.db.tasks.push({id:'xyz',requester:'new',history:[],status:'Waiting',request:'test',updated:'2026-12-10',opened:'2026-12-01',parts:[]});cloud.rev='remote'
await b.run('replicaApp.sync()')
assert.equal(cloud.data.notes['Q.md'].text,'Saved offline')
assert.equal(cloud.data.db.tasks.length,1)
assert.equal(cloud.data.todoState.items.length,1)
await b.run("todoState.items[0].text='local version';replicaApp.save()")
cloud.data.todoState.items[0].text='remote version';cloud.rev='abc'
await b.run('replicaApp.sync()')
assert.equal(b.d.querySelector('#syncState').textContent,'Conflict')
console.log('offline restart, reconnect, nonoverlap merge, conflict passed')
process.exit(0)
