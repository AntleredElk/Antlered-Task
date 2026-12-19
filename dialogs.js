// Keep the requesting panel open and restore its focus when a decision is made.
const relayDialog=(()=>{
 const icons={
  trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  warning:'M12 4 2 20h20L12 4ZM12 10v4m0 3v.1',
  edit:'M4 16 16 4l4 4L8 20H4v-4ZM14 6l4 4',
  link:'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2',
  import:'M12 3v11m-4-4 4 4 4-4M4 15v5h16v-5',
  undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12',
  check:'M4 12l5 5L20 6',
  filter:'M3 5h18l-7 8v5l-4 2v-7Z',
  info:'M12 11v6m0-10v.1M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'
 }
 let serial=0
 function show({title,message,detail,icon='info',danger=false,accept='Continue',cancel='Cancel',alternate,field}){
  return new Promise(resolve=>{
   const id='decision-'+(++serial), prior=document.activeElement
   const d=document.createElement('dialog')
   d.className='decision'+(danger?' destructive':'')
   d.setAttribute('aria-labelledby',id)
   d.setAttribute('aria-describedby',id+'-description')
   function node(parent,kind,cls,text){
    const el=document.createElement(kind);el.className=cls
    if(text!=null)el.textContent=text
    parent.append(el);return el
   }
   const top=node(d,'div','decisionTitle')
   const symbol=node(top,'span','decisionIcon')
   symbol.setAttribute('aria-hidden','true')
   symbol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[icon]+'"/></svg>'
   node(top,'h2','',title).id=id
   const close=node(top,'button','decisionX')
   close.setAttribute('aria-label','Close dialog')
   close.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M6 18 18 6"/></svg>'
   const content=node(d,'div','decisionBody');content.id=id+'-description'
   if(detail)node(content,'div','decisionDetail',detail)
   if(message)node(content,'p','',message)
   let input
   if(field){
    const label=node(content,'label','',field)
    input=node(label,'input','');input.autocomplete='off';input.maxLength=100
   }
   const foot=node(d,'div','decisionActions')
   let value=false
   function finish(v){if(d.open){value=v;d.close()}}
   close.onclick=()=>finish(false)
   const back=cancel&&node(foot,'button','decisionCancel',cancel)
   if(back)back.onclick=close.onclick
   if(alternate)node(foot,'button','decisionAlt',alternate).onclick=()=>finish('alternate')
   const ok=node(foot,'button','decisionAccept',accept)
   ok.onclick=()=>finish(input?input.value.trim():true)
   if(input){
    ok.disabled=true;input.oninput=()=>ok.disabled=!input.value.trim()
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ok.click()}}
   }
   d.oncancel=e=>{e.preventDefault();finish(false)}
   let outside=false
   const beyond=e=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom}
   d.onpointerdown=e=>outside=e.target===d&&beyond(e)
   d.onclick=e=>{if(outside&&e.target===d&&beyond(e))finish(false)}
   d.onclose=()=>{
    d.remove()
    if(prior?.isConnected&&!prior.closest('[inert]'))prior.focus({preventScroll:true})
    resolve(value)
   }
   const start=input||back||ok
   start.autofocus=true;document.body.append(d);d.showModal();start.focus({preventScroll:true})
  })
 }
 return show
})()
const relayNotice=(title,message,icon='warning')=>relayDialog({title,message,icon,cancel:null,accept:'Got it'})
const discardTask=()=>relayDialog({title:'Discard task changes?',message:'Your unsaved edits will be lost.',icon:'edit',danger:true,cancel:'Keep editing',accept:'Discard changes'})
const stopSync=label=>relayDialog({title:'Stop syncing this checkbox?',detail:label,message:'The note and to-do will stay in Antlered Task. Checking one will no longer change the other.',icon:'link',accept:'Unlink'})
