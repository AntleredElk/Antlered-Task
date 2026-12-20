let queued=false,writing=false,writeFailed=false
function queueWorkspace(){
 if(queued)return
 queued=true
 queueMicrotask(()=>{queued=false;replicaApp.save()})
}
addEventListener('beforeunload',e=>{if(writing||queued||writeFailed||window.document.querySelector('#box textarea')?.changed||inlineDraft){e.preventDefault();e.returnValue=true}})
