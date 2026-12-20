
// Comment posts are independent of the task form and progress snapshots.
function taskComments(t){
 const area=$('posts'),input=$('postText'),publish=$('postSave'),cancel=$('postStop')
 let editingId=null
 const posts=()=>t.comments||[]
 const draft=()=>input.value.trim()!==(posts().find(p=>p.id===editingId)?.text||'')
 area.oninput=e=>{e.stopPropagation();publish.disabled=!input.value.trim()||!draft()}
 area.onkeydown=e=>e.stopPropagation()
 input.onkeydown=e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();publish.click()}
  if(e.key==='Escape'&&editingId){e.preventDefault();cancel.click()}
 }
 area.hasDraft=draft
 function compose(p){
  editingId=p?.id||null;input.value=p?.text||''
  publish.textContent=p?'Save':'Post';publish.disabled=true;cancel.hidden=!p
  if(p){input.focus();input.setSelectionRange(input.value.length,input.value.length)}
 }
 cancel.onclick=()=>compose(null)
 function persist(){
  // Undo of an older task action must never roll back later comments.
  const old=previous?.tasks?.find(x=>x.id===t.id)
  if(old)old.comments=structuredClone(posts());else previous=null
  queueWorkspace();render();draw()
 }
 publish.onclick=()=>{
  const text=input.value.trim()
  if(!text||!draft())return
  if(editingId){
   const p=posts().find(x=>x.id===editingId)
   if(!p)return
   p.text=text;p.edited=date()
  }else{
   const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
   ;(t.comments??=[]).unshift({id,text,created:date()})
  }
  compose(null);persist();$('postList').scrollTop=0;input.focus()
 }
 function draw(){
  $('postCount').textContent=posts().length
  const list=$('postList')
  list.replaceChildren()
  for(const p of [...posts()].sort((a,b)=>b.created.localeCompare(a.created))){
   const article=document.createElement('article'),bar=document.createElement('div'),body=document.createElement('div')
   const actions=document.createElement('details'),menu=document.createElement('summary')
   bar.className='postMeta'
   bar.textContent=stamp(p.created)+(p.edited?' · Edited':'')
   menu.textContent='•••';menu.setAttribute('aria-label','Comment actions')
   actions.append(menu,actionButton('Edit',async()=>{
    actions.open=false
    if(draft()&&!await dropDraft())return
    compose(p)
   },'plain'),actionButton('Delete',async()=>{
    actions.open=false
    if(!await relayDialog({title:'Delete comment?',message:'This removes only this comment.',detail:p.text.slice(0,100),danger:true,accept:'Delete'}))return
    if(editingId===p.id)compose(null)
    t.comments=posts().filter(v=>v.id!==p.id);persist()
   },'plain danger'))
   bar.append(actions)
   body.className='postBody';renderMarkdown(p.text,body)
   article.append(bar,body);list.append(article)
  }
  list.hidden=!posts().length
 }
 compose(null);draw()
}
function dropDraft(){
 return relayDialog({title:'Discard unposted comment?',message:'Your draft has not been posted.',accept:'Discard',danger:true})
}
function pendingComment(){return $('posts')?.hasDraft?.()}

