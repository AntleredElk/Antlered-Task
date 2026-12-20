// Three-way reconciliation. Treat objects in ID lists independently.
function blend(base,local,remote,path='',problems=[],preferLocal=true){
 if(path.endsWith("/comments")&&base===undefined&&Array.isArray(local)&&Array.isArray(remote))base=[]
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 if(same(local,base))return remote
 if(same(remote,base)||same(local,remote))return local
 const parts=[base,local,remote]
 if(parts.every(x=>x&&typeof x==='object'&&!Array.isArray(x))){
  const entries=[]
  for(const k of new Set(parts.flatMap(Object.keys))){
   const [a,b,c]=parts.map(o=>Object.hasOwn(o,k)?o[k]:undefined)
   const value=blend(a,b,c,path+'/'+k,problems,preferLocal)
   if(value!==undefined)entries.push([k,value])
  }
  return Object.fromEntries(entries)
 }
 // A snapshot inherits its parent's ID. Never index history by that ID.
 // Choose a whole ordered timeline when both branches changed it.
 if(path.endsWith('/history') && parts.every(Array.isArray)){
  problems.push({path,local,remote})
  return preferLocal?local:remote
 }
 if(parts.every(Array.isArray)&&parts.every(a=>new Set(a.map(i=>i?.id)).size===a.length)&&parts.every(a=>a.every(i=>i&&typeof i.id==='string'))){
  const [a,b,c]=parts.map(list=>Object.fromEntries(list.map(i=>[i.id,i])))
  return Object.values(blend(a,b,c,path,problems,preferLocal))
 }
 problems.push({path,local,remote})
 return preferLocal?local:remote
}
