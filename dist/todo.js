const todoRoot=$('todos'),todoKey='relay.todos.v1'+vaultSuffix
todoRoot.innerHTML=`<div id="listWrap"><div class="title"><h1>To-do</h1><span class="count" id="remaining" title="Open items"></span><span class="grow"></span><button class="plain" id="todoUndo" hidden>${i('undo')} Undo delete</button></div>
<form class="entry" id="quickAdd">${plus}<input id="todoInput" autocomplete="off" placeholder="Add a to-do" aria-label="Add a to-do"><button class="primary" disabled>Add</button></form>
<div class="tList" id="unfinished"></div>
<button class="plain" id="doneToggle"></button><div class="tList" id="finished"></div></div>`
let todoState=window.initialRelay?.todoState||JSON.parse(localStorage.getItem(todoKey)||'null')||{items:[],expanded:false},removed=null,adding=null
const chevron=glyph('M9 5l7 7-7 7'),bin=glyph('M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7')
async function openTodo(){if($('atlas')){leaveMap();render()}
 if(!enabled('todo')||todoOpen||(notesOpen&&!await leaveNotes()))return
 todoOpen=true
 document.querySelector('main').hidden=true
 todoRoot.hidden=false
 history.replaceState(null,'',location.pathname+location.search+'#todo')
 render();drawTodos()
 if(!todoState.items.length)$('todoInput').focus()
}
function leaveTodo(){
 todoOpen=false;todoRoot.hidden=true;document.querySelector('main').hidden=false
 if(location.hash==='#todo')history.replaceState(null,'',location.pathname+location.search)
}
function saveTodos(){
 queueWorkspace();
 drawTodos()
}
function walkItems(items,fn){for(let t of items){fn(t);walkItems(t.children,fn)}}
function newItem(text){return {text,id:crypto.randomUUID?.()||String(Math.random()),done:false,closed:false,children:[]}}
function parents(){
 function rec(t){if(t.children.length){t.children.forEach(rec);t.done=t.children.every(c=>c.done)}}
 todoState.items.forEach(rec)
}
function addForm(form,target){
 const input=form.querySelector('input'),submit=form.querySelector('button')
 input.oninput=()=>submit.disabled=!input.value.trim()
 form.onsubmit=e=>{
  e.preventDefault()
  if(!input.value.trim())return
  let item=newItem(input.value.trim())
  if(target){target.children.push(item);parents()}else todoState.items.push(item)
  input.value='';submit.disabled=true;saveTodos()
  if(!target)input.focus()
 }
 if(target)input.onkeydown=e=>{if(e.key==='Escape'){adding=null;drawTodos()}}
}
addForm($('quickAdd'),null)
function tButton(title,content,click,extra=''){
 const b=document.createElement('button');b.className='plain '+extra;b.title=title;b.setAttribute('aria-label',title);b.innerHTML=content;b.onclick=click;return b
}
function branch(t,list){
 const wrap=document.createElement('div'),row=document.createElement('div'),children=document.createElement('div')
 row.dataset.item=t.id;wrap.className='branch';children.className='tChildren';row.className='tLine'+(t.done?' checked':'')
 wrap.append(row)
 const has=t.children.length>0,entry=adding===t.id
 const arrow=tButton(t.closed?'Expand sub-items':'Collapse sub-items',chevron,()=>{
   t.closed=!t.closed;adding=null;saveTodos()
 },'caret')
 arrow.setAttribute('aria-expanded',String(!t.closed))
 if(!has&&!entry){arrow.style.visibility='hidden';arrow.disabled=true}
 let box=document.createElement('input');box.type='checkbox';box.checked=t.done;box.setAttribute('aria-label',t.text)
 if(!t.done)walkItems(t.children,n=>{if(n.done)box.indeterminate=true})
 box.onchange=()=>{
   const checked=box.checked
   checkedTodo(t,checked)
 }
 let label=tButton('Rename '+t.text,esc(t.text),()=>{
   let input=document.createElement('input');input.className='rename';input.value=t.text;input.setAttribute('aria-label','Rename item')
   label.replaceWith(input);input.select()
   input.onkeydown=e=>{if(e.key==='Escape')input.value=t.text;if(['Escape','Enter'].includes(e.key))input.blur()}
   input.onblur=()=>{if(input.value.trim())t.text=input.value.trim();label.textContent=t.text;label.title='Rename '+t.text;label.setAttribute('aria-label',label.title);box.setAttribute('aria-label',t.text);input.replaceWith(label);queueWorkspace()}
 },'label')
 row.append(arrow,box,label)
 if(has){let count=document.createElement('span');count.className='progress';count.textContent=t.children.filter(c=>c.done).length+'/'+t.children.length;row.append(count)}
 todoLinks(t,row)
 row.append(tButton(entry?'Close sub-item entry':'Add sub-item',entry?i('close'):plus,()=>{
   adding=entry?null:t.id;t.closed=false;saveTodos()
 }),tButton('Delete '+t.text,bin,async()=>{
   let count=-1,links=new Set()
   walkItems([t],item=>{count++;for(const key of adjacent(D(item)))links.add(key)})
   const parts=[]
   if(count)parts.push(count+' sub-item'+(count===1?'':'s'))
   if(links.size)parts.push(links.size+' link'+(links.size===1?'':'s'))
   if(parts.length&&!await relayDialog({title:'Delete to-do?',detail:t.text,icon:'trash',danger:true,accept:'Delete to-do',
    message:'This will also remove '+parts.join(' and ')+'.'+(links.size?' Linked tasks and notes will stay in Antlered Task.':'')}))return
   if(!list.includes(t))return
   let index=list.indexOf(t);removed={id:t.id,at:date(),parentId:todos().find(x=>x.children===list)?.id,index,t,edges:[],labels:{},steps:{}}
   walkItems([t],v=>{
    const k=D(v)
    removed.labels[k]=labels(k);delete graph().labels[k]
    for(const other of adjacent(k)){
     if(graph().steps?.[other]===k)removed.steps[other]=k
     removed.edges.push([k,other]);disconnect(k,other)
    }
   })
   previous=null;(db.todoTrash??=[]).push(removed);$('followPrompt')?.remove();list.splice(index,1);adding=null;parents();saveTodos();save()
 },'remove'))
 if(!t.closed&&(has||entry)){
   wrap.append(children)
   for(let sub of t.children)children.append(branch(sub,t.children))
   if(entry){
    let form=document.createElement('form');form.className='entry';form.innerHTML=plus+'<input autocomplete="off" placeholder="Add a sub-item" aria-label="Add a sub-item"><button class="primary" disabled>Add</button>'
    children.append(form);addForm(form,t)
   }
 }
 return wrap
}
function drawTodos(){
 let items=todoState.items,open=items.filter(t=>!t.done),done=items.filter(t=>t.done)
 $('remaining').textContent=open.length
 $('todoUndo').hidden=!removed
 $('unfinished').replaceChildren(...open.map(t=>branch(t,items)))
 let toggle=$('doneToggle');toggle.hidden=!done.length
 toggle.innerHTML=chevron+' Completed ('+done.length+')';toggle.setAttribute('aria-expanded',String(todoState.expanded))
 $('finished').hidden=!done.length||!todoState.expanded
 $('finished').replaceChildren(...(todoState.expanded?done.map(t=>branch(t,items)):[]))
 if(adding)todoRoot.querySelector('.tChildren form input')?.focus()
}
$('todoUndo').onclick=()=>{if(removed)restoreTodo(removed)}
function restoreTodo(entry){
 if(!entry||!db.todoTrash?.some(e=>e.id===entry.id)){removed=null;drawTodos();return}
 removed=entry
 let {parentId,index,t}=entry
 let list=parentId?todos().find(x=>x.id===parentId)?.children:todoState.items
 const keys=new Set(todos().map(v=>v.id))
 let clash=false;walkItems([t],v=>{if(keys.has(v.id))clash=true})
 if(!list){let recoverable=false;for(const other of db.todoTrash)walkItems([other.t],x=>{if(x.id===parentId)recoverable=true});if(recoverable){notify("Restore the parent first");return}list=todoState.items}
 if(clash){removed=null;drawTodos();notify('List changed · unable to undo safely');return}
 db.todoTrash=db.todoTrash.filter(e=>e.id!==t.id);previous=null
 list.splice(Math.min(index,list.length),0,t)
 for(const [a,b] of removed.edges)connect(a,b)
 Object.assign(graph().labels,removed.labels)
 for(const [key,value] of Object.entries(removed.steps))(graph().steps??={})[key]??=value
 removed=null;parents();saveTodos();save()}
$('doneToggle').onclick=()=>{todoState.expanded=!todoState.expanded;adding=null;saveTodos()}
window.addEventListener('storage',e=>{if(e.key===todoKey&&e.newValue){todoState=JSON.parse(e.newValue);removed=null;adding=null;if(todoOpen)drawTodos()}})
window.addEventListener('hashchange',()=>{if(location.hash==='#todo')openTodo()})
