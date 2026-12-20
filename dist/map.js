// Only people and organizations are vertices. Work records provide evidence.
const normal=s=>s.trim().normalize('NFC').toLowerCase()
const pairId=(a,b)=>JSON.stringify([a,b].sort())
const profileTypes=['Customer','Person','Supplier','Distributor']
const nameKey=name=>db.profileAliases?.['name:'+normal(name)]||'name:'+normal(name)
const topicKey=s=>normal(s).replace(/^#/,'').replace(/[\s_]+/g,'-')
const topicList=s=>[...new Set(s.split(/[,;\n]/).map(topicKey).filter(Boolean))]
const typeGroup=t=>['Company','OEM','CM'].includes(t)?'Customer':t
const roleName=t=>t==='Supplier'?'Supplier / principal':t
const sortedPeople=list=>[...list].sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'}))
// Orion RepTech, Eastern Canada line card, October 2026.
// https://orionreptech.ca/wp-content/uploads/2026/11/Orion-LineCard-26-10-07-ANG.pdf
// Distributor entries do not imply product authorization.
const lineCard=new Map(Object.entries(inWork?{
 'ADATA':'industrial-flash-storage industrial-ssd memory-cards dram-modules',
 'AiSHi':'capacitors aluminum-electrolytic-capacitors polymer-capacitors film-capacitors ac-film-capacitors dc-film-capacitors emi-film-capacitors',
 'Bluecore':'heatsinks custom-heatsinks liquid-cooling heat-pipes die-casting thermal-assemblies',
 'Delta':'power-supplies ac-dc dc-dc din-rail-power-supplies crps fans blowers heatsinks active-heatsinks passive-heatsinks dc-motors',
 'Fujipoly':'thermal-interface-materials thermal-pads gap-fillers thermal-putty zebra-connectors',
 'GlobTek':'power-supplies ac-dc desktop-adapters wall-adapters battery-packs battery-chargers power-cords cable-assemblies usb-cables',
 'Hirose':'connectors board-connectors wire-to-board high-speed-connectors power-connectors ethernet-connectors fpc-connectors cable-assemblies',
 'Johanson':'antennas capacitors inductors integrated-passives baluns rf-filters',
 'LeaderTech':'emi-shielding board-level-shields enclosure-shielding shielding-gaskets cable-ferrites microwave-absorbers',
 'Macronix':'flash-memory nor-flash slc-nand serial-flash parallel-flash emmc',
 'Miraco':'flex-circuits fpc ffc flat-flex-cables cable-assemblies',
 'Ohmite':'resistors power-resistors current-sense-resistors wirewound-resistors thick-film-resistors braking-resistors load-banks heatsinks',
 'Phoenix Mecano':'metal-enclosures plastic-enclosures automation terminal-blocks din-rail-terminal-blocks connectors switches',
 'XFMRS':'magnetics power-magnetics signal-magnetics transformers ethernet-magnetics rj45-magnetics poe-magnetics'
}:{}).map(([name,list])=>[nameKey(name),{name,tags:list.split(' ')}]))
const distyList=inWork?['Arrow','Avnet','DigiKey','E-Sonic','Future Electronics','Heilind','Mouser','Sager','TTI','UTech']:[]
const isPartner=n=>['Supplier','Distributor'].includes(n.type)
function partnerNames(type){
 return sortedPeople(mapIndex([]).nodes.values()).filter(n=>isPartner(n)&&(!type||type===n.type)).map(n=>n.name)
}
function mapIndex(files){
 const nodes=new Map(),bySource=new Map(),mentions=new Map()
 const profile=(name,type='Customer')=>{
  if(!name?.trim())return
  const id=nameKey(name)
  if(!nodes.has(id))nodes.set(id,{id,name:db.profileNames?.[id]||name.trim(),type,links:new Map(),sources:new Set(),needs:new Set(),offers:new Set(),topics:new Set()})
  const n=nodes.get(id)
  if(type==='Supplier'&&n.type==='Customer')n.type=type
  return n
 }
 function bind(v,key){
  if(!v)return
  v.sources.add(key)
  if(!bySource.has(key))bySource.set(key,new Set())
  bySource.get(key).add(v.id)
 }
 function connectPair(a,b,why,manual=false){
  if(!a||!b||a===b)return
  for(const [u,v] of [[a,b],[b,a]]){
   if(!u.links.has(v.id))u.links.set(v.id,{facts:new Set(),manual:''})
   const rel=u.links.get(v.id)
   if(manual)rel.manual=why
   else rel.facts.add(why)
  }
 }
 for(const x of db.mapThings||[])if(profileTypes.includes(typeGroup(x.type)))profile(x.name,typeGroup(x.type))
 if(enabled('tasks'))for(const t of all()){
  const a=profile(t.requester),b=profile(t.customer),c=profile(t.supplier,'Supplier')
  for(const v of [a,b,c])bind(v,T(t))
  connectPair(a,b,'Requester & end customer')
  connectPair(a,c,'Shared request')
  connectPair(b,c,'Shared request')
 }
 for(const {name,tags} of lineCard.values()){
  const n=profile(name,'Supplier')
  n.base=tags
 }
 for(const name of distyList)profile(name,'Distributor').type='Distributor'
 for(const x of db.network||[]){
  const v=profile(x.name,typeGroup(x.type))
  v.type=typeGroup(x.type)
  if(Array.isArray(x.offers)&&(!v.base||x.offers.length||x.catalogEdited))v.base=[]
  for(const k of ['needs','offers','topics'])for(const tag of x[k]||[])v[k].add(tag)
 }
 for(const n of nodes.values()){
  if(n.type==='Supplier')for(const tag of n.base||[])n.offers.add(tag)
  n.profileOffers=[...n.offers]
 }
 for(const e of db.mapEdges||[]){
  const a=nodes.get(e.a),b=nodes.get(e.b)
  if(a&&b)connectPair(a,b,e.why||'Connected',true)
  else if(a||b){
   const ref=a?e.b:e.a
   if(visibleRef(ref))bind(a||b,ref)
   else if(ref.startsWith('name:'))(a||b).topics.add(topicKey(ref.slice(5)))
  }
 }
 for(const [a,b] of graph().edges){
  if(a.startsWith('task:')&&b.startsWith('note:')||b.startsWith('task:')&&a.startsWith('note:')){
   const [taskKey,noteKey]=a.startsWith('task:')?[a,b]:[b,a]
   for(const id of bySource.get(taskKey)||[])bind(nodes.get(id),noteKey)
  }
 }
 const patterns=[...nodes.values()].map(n=>[n,new RegExp('(?:^|[^\\p{L}\\p{N}])'+normal(n.name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^\\p{L}\\p{N}])','u')])
 for(const file of files){
  const ref=N(file.path,false),associated=new Set(bySource.get(ref)||[])
  for(const item of file.needs||[]){const owner=profile(item.customer,item.role||'Customer');if(item.topic)owner[item.kind==='offer'?'offers':'needs'].add(topicKey(item.topic));bind(owner,ref)}
  const text=(noteBody(file.text)+'\n'+labels(ref).map(t=>t.startsWith('#')?t:'#'+t).join(' ')).replace(/```[\s\S]*?```/g,'')
  const named=patterns.filter(([n,re])=>re.test(normal(file.path+' '+text)))
  for(const [n] of named){
   associated.add(n.id)
   if(!n.sources.has(ref)){
    if(!mentions.has(n.id))mentions.set(n.id,new Set())
    mentions.get(n.id).add(ref)
   }
  }
  for(const line of text.split(/\r?\n/)){
   const tags=[...line.matchAll(/(?:^|\s)#(?:(needs|offers)\/)?([\p{L}\p{N}][\p{L}\p{N}_-]*)/giu)]
   // A pair chosen together is evidence of a shared note only.
   const pair=line.split(/\s+#/)[0].split(' · ')
   if(pair.length===2&&tags.every(t=>!t[1])){
    const [supplier,dist]=pair.map(part=>nodes.get(nameKey(part)))
    if(supplier?.type==='Supplier'&&dist?.type==='Distributor'){
     connectPair(supplier,dist,'Tagged together')
     for(const profile of [supplier,dist]){
      bind(profile,ref)
      for(const tag of tags)profile.topics.add(topicKey(tag[2]))
     }
     continue
    }
   }
   if(!tags.length)continue
   const onLine=named.filter(([,re])=>re.test(normal(line.replace(/#[^\s]+/g,'')))).map(([n])=>n.id)
   const exact=nameKey(line.slice(0,tags[0].index))
   const ids=nodes.has(exact)?[exact]:onLine.length?onLine:[...associated]
   if(!onLine.length&&tags.some(t=>t[1]))continue
   if(ids.length!==1)continue
   const n=nodes.get(ids[0])
   for(const m of tags)n[m[1]?.toLowerCase()||'topics'].add(topicKey(m[2]))
  }
 }
 for(const v of nodes.values())for(const key of v.sources){
  for(const tag of labels(key))if(tag.startsWith('#')&&!tag.includes('/'))v.topics.add(topicKey(tag))
 }
 return {nodes,bySource,mentions}
}
// Only match broad-to-specific. Two products in the same family need not substitute.
const families={
 'thermal-management':'thermal-interface-materials thermal-pads gap-fillers thermal-putty heatsinks custom-heatsinks active-heatsinks passive-heatsinks thermal-assemblies liquid-cooling heat-pipes fans blowers',
 'thermal-interface-materials':'thermal-pads gap-fillers thermal-putty',
 'cooling':'fans blowers liquid-cooling heatsinks active-heatsinks passive-heatsinks heat-pipes',
 'connectors':'board-connectors wire-to-board high-speed-connectors power-connectors ethernet-connectors fpc-connectors zebra-connectors',
 'power-supplies':'ac-dc dc-dc crps din-rail-power-supplies wall-adapters desktop-adapters',
 'memory':'flash-memory nor-flash slc-nand emmc serial-flash parallel-flash dram-modules industrial-flash-storage',
 'resistors':'power-resistors current-sense-resistors thick-film-resistors wirewound-resistors braking-resistors',
 'emi-shielding':'board-level-shields enclosure-shielding shielding-gaskets',
 'capacitors':'film-capacitors polymer-capacitors aluminum-electrolytic-capacitors',
 'magnetics':'power-magnetics signal-magnetics transformers ethernet-magnetics rj45-magnetics poe-magnetics',
 'cable-assemblies':'usb-cables flat-flex-cables'
}
const aliasesRelay=new Map(Object.entries({'heat-sink':'heatsink','tim':'thermal-interface-material','thermal-solution':'thermal-management','heat-management':'thermal-management','thermal':'thermal-management','thermal-gap-pad':'thermal-pad','psu':'power-supply','power-supplie':'power-supply','board-to-board-connector':'board-connector','emi-shield':'emi-shielding','emi':'emi-shielding','flash':'flash-memory','cable-assemblie':'cable-assembly'}))
function concept(value){
 const key=topicKey(value).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').replace(/-?s$/,'')
 return aliasesRelay.get(key)||key
}
const categories=new Map(Object.entries(families).map(([k,v])=>[concept(k),new Set(v.split(' ').map(concept))]))
function matchesFor(n,nodes){
 const result=[]
 for(const v of nodes.values()){
  if(v===n)continue
  const supplier=n.type==='Supplier'?n:v.type==='Supplier'?v:null
  if(!supplier)continue
  const buyer=supplier===n?v:n
  const hits=new Set();let exact=false
  for(const need of buyer.needs)for(const offer of supplier.offers){
   const a=concept(need),b=concept(offer)
   if(!a||!b)continue
   if(a===b)exact=true
   else if(!categories.get(a)?.has(b)&&!categories.get(b)?.has(a))continue
   hits.add((supplier===n?need:offer).replaceAll('-',' '))
  }
  if(hits.size)result.push({v,hits:[...hits],exact})
 }
 return result.sort((a,b)=>b.exact-a.exact||a.v.name.localeCompare(b.v.name))
}
function networkForm(title,body,action,commit){
 const d=document.createElement('dialog');d.className='compact netForm'
 d.innerHTML='<h2>'+esc(title)+'</h2>'+body+'<small role="status"></small><div class="row"><button class="plain">Cancel</button><div class="grow"></div><button class="primary">'+esc(action)+'</button></div>'
 document.body.append(d);d.showModal()
 let changed=false
 d.addEventListener('input',()=>{changed=true});d.addEventListener('change',()=>{changed=true})
 const dismiss=async()=>{if(!changed||await relayDialog({title:'Discard profile changes?',message:'Your edits have not been saved.',accept:'Discard',cancel:'Keep editing',danger:true}))d.close()}
 d.oncancel=e=>{e.preventDefault();dismiss()}
 d.querySelector('.plain').onclick=dismiss
 d.querySelector('.primary').onclick=()=>{
  const err=commit(d)
  if(err)d.querySelector('[role=status]').textContent=err
  else d.close()
 }
 d.onclose=()=>d.remove()
 return d
}
const optionNet=(id,label,selected)=>'<option value="'+esc(id)+'" '+(selected?'selected':'')+'>'+esc(label)+'</option>'
function roleOptions(selected){return profileTypes.map(k=>optionNet(k,roleName(k),k===selected)).join('')}
function profileForm(index,current,after,prefill='',source){
 const old=(db.network||[]).find(x=>nameKey(x.name)===current?.id)
 const d=networkForm(current?'Edit profile':'Add to map',
  '<label>Name<input maxlength="100" id="netName" value="'+esc(current?.name||prefill)+'" '+''+'></label>'+
  '<label>Role<select id="netRole">'+roleOptions(current?.type||'Customer')+'</select></label>'+
  '<label>Needs<input id="netNeeds" placeholder="Thermal pads, EMI shielding" value="'+esc(old?.needs?.join(', ')||'')+'"></label>'+
  '<label>Capabilities<input id="netOffers" placeholder="Board connectors, thermal pads" value="'+esc(current?.profileOffers?.join(', ')||'')+'"></label>'+
  '<p>Use commas to separate topics. Tags from notes are edited in the original note.</p>',
  current?'Save profile':'Add profile',()=>{
   const name=$('netName').value.trim(),type=$('netRole').value,id=nameKey(name)
   if(!name)return 'Enter a name.'
   if(current?.id!==id&&index.nodes.has(id))return 'This name exists. Open its profile to edit it.'
   const key=current?.id||id
   if(current){
    ;(db.profileAliases??={})['name:'+normal(name)]=key
    ;(db.profileNames??={})[key]=name
   }
   db.network=(db.network||[]).filter(x=>nameKey(x.name)!==key)
   db.network.push({name,type,catalogEdited:true,needs:topicList($('netNeeds').value),offers:topicList($('netOffers').value)})
   if(source)(db.mapEdges??=[]).push({a:id,b:source,why:'Source'})
   save();after(key)
  })
 if(!current)d.querySelector('input').focus()
}
function editConnection(index,n,after,source){
 const candidates=sortedPeople(index.nodes.values()).filter(x=>x!==n)
 const dialog=networkForm(source?'Attach to record':'Connect '+n.name,
  '<label>Find or add a name<input maxlength="100" id="netWho" autocomplete="off"></label>'+
  '<label id="netNewRole">Role for new name<select id="netKind">'+roleOptions('Person')+'</select></label>'+
  '<label>Relationship<input maxlength="90" id="netRelation" placeholder="Technical contact, represented by…"></label>',
  'Connect',()=>{
   const name=$('netWho').value.trim(),id=nameKey(name),a=source||n.id
   if(!name||id===a)return 'Enter a different name.'
   if(!index.nodes.has(id))(db.network??=[]).push({name,type:$('netKind').value})
   db.mapEdges=(db.mapEdges||[]).filter(e=>pairId(e.a,e.b)!==pairId(a,id))
   db.mapEdges.push({a,b:id,why:$('netRelation').value.trim()||'Connected'})
   save();after(source?id:a)
  })
 const who=dialog.querySelector('#netWho')
 const checkRole=()=>{$('netNewRole').hidden=index.nodes.has(nameKey(who.value))}
 who.addEventListener('input',checkRole)
 suggest(who,()=>candidates.map(v=>v.name),checkRole)
 who.parentElement.querySelector('button').setAttribute('aria-label','Show existing profiles')
 return dialog
}
function leaveMap(){
 const atlas=$('atlas')
 if(!atlas)return
 atlas.remove()
 document.body.classList.remove('mapping')
 vaultMapTab()
}
function vaultMapTab(){
 const tab=$('mapTab')
 if(!tab)return
 const on=!!$('atlas')
 if(on)for(const b of $('nav').children)b.classList.remove('on')
 tab.classList.toggle('on',on)
 if(on)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current')
}
async function openMap(start,selection,showNeedsPanel=false){
 if(!enabled('map')||$('atlas'))return
 if($('dlg').open){
  if($('dlg').dataset.changed==='yes'&&!await discardTask())return
  closeDlg()
 }
 if(editing&&dirty){await leaveDraft();if(dirty)return}
 if(document.querySelector('#box textarea'))return notify('Save or cancel the inline edit first')
 let files=[]
 if(enabled('notes'))try{files=await storeNotes(undefined,false)}catch(e){return relayNotice('Couldn’t load notes',e.message)}
 if($('atlas'))return
 const d=document.createElement('section')
 d.id='atlas';d.setAttribute('aria-label','Relationship map')
 d.innerHTML='<div class="netBar"><strong>Map</strong><button id="localView">Local</button><button id="globalView">Global</button><label class="productSwitch"><input type="checkbox" id="netProducts"> Products & tech</label><button class="plain" id="netBack" hidden>← Back</button><div class="grow"></div><button id="netAdd" class="primary">＋ Add profile</button></div><div class="netBody"><aside><input id="netSearch" type="search" aria-label="Search names or topics" placeholder="Find a name or topic"><select aria-label="Filter roles" id="netFilter"><option value="">All roles</option>'+roleOptions()+'</select><div id="netList"></div></aside><div id="netDetail"></div></div>'
 document.body.append(d);document.body.classList.add('mapping');vaultMapTab()
 const detail=$('netDetail'),list=$('netList'),search=$('netSearch'),filter=$('netFilter')
 let index=mapIndex(files),selected,trail=[]
 d.refreshData=async()=>{files=enabled('notes')?await storeNotes(undefined,false):[];index=mapIndex(files);draw()}
 const nsort=()=>sortedPeople(index.nodes.values())
 const pickDefault=()=>nsort().filter(n=>typeGroup(n.type)==='Customer').sort((a,b)=>b.links.size-a.links.size)[0]?.id||nsort()[0]?.id
 selected=index.nodes.has(start)?start:[...(index.bySource.get(start)||[])][0]||pickDefault()
 function refresh(id){
  globalView=false;topic=''
  index=mapIndex(files);selected=index.nodes.has(id)?id:pickDefault()
  search.value='';filter.value='';draw()
 }
 function select(id){
  globalView=false;topic=''
  if(selected&&id!==selected)trail.push(selected)
  selected=id;draw()
 }
 function heading(host,label){const h=document.createElement('h3');h.textContent=label;host.append(h)}
 function note(host,msg){const p=document.createElement('p');p.textContent=msg;host.append(p)}
 function card(n,sub,small=false){
  const el=actionButton('',()=>select(n.id),'netCard '+(small?'directory':''))
  el.dataset.type=typeGroup(n.type);el.mapActions=()=>[['Focus on profile',()=>select(n.id)],['Edit profile',()=>profileForm(index,n,refresh)],['Connect',()=>editConnection(index,n,refresh)]]
  el.innerHTML='<span class="netIcon">'+esc(n.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())+'</span><span><b>'+esc(n.name)+'</b><small>'+esc(sub)+'</small></span>'
  if(small)el.setAttribute('aria-current',String(n.id===selected))
  return el
 }
 function directory(){
  const q=topicKey(search.value)
  list.replaceChildren()
  for(const n of nsort()){
   if(filter.value&&filter.value!==n.type&&filter.value!==typeGroup(n.type))continue
   if(q&&![n.name,...n.needs,...n.offers,...n.topics].some(v=>topicKey(v).includes(q)))continue
   list.append(card(n,roleName(n.type),true))
  }
  if(!list.childElementCount)note(list,'No matching profiles.')
 }
 const block=(host,cls)=>{const el=document.createElement('div');el.className=cls;host.append(el);return el}
 const products=$('netProducts'),productKey='relay.products'+vaultSuffix
 products.checked=showNeedsPanel||localStorage.getItem(productKey)==='on'
 let globalView=false,topic='',fromGlobal=false
 const accepts=n=>!filter.value||filter.value===n.type
 const tagsOf=n=>[...new Set([...n.needs,...n.offers,...n.topics])]
 const found=n=>[n.name,...tagsOf(n)].some(s=>topicKey(s).includes(topicKey(search.value)))
 function openProduct(tag){
  fromGlobal=globalView;topic=tag;globalView=false;draw()
 }
 function tagNode(tag){
  const btn=actionButton(tag.replaceAll('-',' '),()=>openProduct(tag),'tagNode')
  btn.title='Explore '+tag
  return btn
 }
 function techRow(host,label,tags){
  if(!tags.length)return 0
  const row=block(host,'techRow')
  const caption=document.createElement('b')
  caption.textContent=label
  row.append(caption)
  for(const tag of tags)row.append(tagNode(tag))
  return tags.length
 }
 function productPage(){
  const bar=block(detail,'netTop')
  bar.innerHTML='<div><small>Product or technology</small><h2>'+esc(topic.replaceAll('-',' '))+'</h2></div>'
  const grid=block(detail,'productGrid')
  for(const [key,label] of [['needs','Needs'],['offers','Provides'],['topics','Mentioned']]){
   const group=block(grid,'')
   heading(group,label)
   const people=nsort().filter(n=>n[key].has(topic))
   if(!people.length)note(group,'None listed')
   for(const v of people)group.append(card(v,roleName(v.type)))
  }
 }
 function overview(){
  const nodes=nsort().filter(v=>accepts(v)&&found(v))
  heading(detail,'Network · '+nodes.length+' profiles')
  note(detail,'Solid lines show connections. Dotted lines suggest a match. Select any name to focus.')
  if(!nodes.length)note(detail,'No matching profiles.')
  if(products.checked){
   const topics=new Set()
   for(const v of nodes)for(const item of [v,...[...v.links.keys()].map(id=>index.nodes.get(id))])for(const t of tagsOf(item))topics.add(t)
   const summary=block(detail,'techPanel')
   heading(summary,'Products & tech · '+topics.size)
   note(summary,topics.size?'Select a product below to see who needs or offers it.':'No products listed yet. Add needs or capabilities in Edit profile.')
  }
  const pairs=new Set(),shown=new Set()
  for(const v of nodes){
   const row=block(detail,'networkRow'),left=block(row,'anchorProfile'),right=block(row,'connections')
   left.append(card(v,roleName(v.type)))
   if(products.checked)techRow(left,'Products & tech',tagsOf(v))
   const attach=(obj,dotted=false)=>{
    const slot=block(right,dotted?'wire dotted':'wire')
    slot.append(obj)
    return slot
   }
   const matched=new Map(matchesFor(v,index.nodes).map(m=>[m.v.id,m.hits]))
   for(const id of new Set([...v.links.keys(),...matched.keys()])){
    const pair=pairId(v.id,id)
    if(!filter.value&&pairs.has(pair))continue
    pairs.add(pair)
    const u=index.nodes.get(id),edge=v.links.get(id)

    const reason=edge?(edge.manual||[...edge.facts].join(', ')):'Potential fit'
    const wire=attach(card(u,reason+(matched.has(id)?' · '+matched.get(id).join(', '):'')),!edge)
    if(products.checked)techRow(wire,'Products & tech',tagsOf(u))
    shown.add(id)
   }

   if(!right.childElementCount){
    if(shown.has(v.id))row.remove()
    else note(right,'No connections yet')
   }
  }
 }
 products.onchange=()=>{if(topic)globalView=fromGlobal;localStorage.setItem(productKey,products.checked?'on':'off');topic='';draw()}
 $('globalView').onclick=()=>{globalView=true;topic='';draw()}
 $('localView').onclick=()=>{globalView=false;topic='';draw()}
 function draw(){
  directory()
  detail.replaceChildren();detail.scrollTop=0
  $('netBack').hidden=globalView||(!topic&&!trail.length)
  $('localView').setAttribute('aria-pressed',String(!globalView))
  $('globalView').setAttribute('aria-pressed',String(globalView))
  if(globalView)return overview()
  if(topic)return productPage()
  const n=index.nodes.get(selected)
  if(!n){
   if(products.checked)note(detail,'Products & tech is on. Select or add a profile to see its products.')
   if(filter.value){heading(detail,'No matching profiles');note(detail,'Choose All roles or add a profile.');return}
   heading(detail,'Start your relationship map')
   note(detail,'Add a customer and its needs, then a supplier with matching capabilities. You can connect people without creating notes.')
   detail.append(actionButton('Add profile',()=>profileForm(index,null,refresh),'primary'));return
  }

  const top=block(detail,'netTop')
  const title=block(top,'');title.tabIndex=0;title.mapActions=()=>[['Edit profile',()=>profileForm(index,n,refresh)],['Connect',()=>editConnection(index,n,refresh)]]
  title.innerHTML='<small>'+esc(roleName(n.type))+'</small><h2>'+esc(n.name)+'</h2>'
  top.append(actionButton('Edit profile',()=>profileForm(index,n,refresh)),actionButton('＋ Connect',()=>editConnection(index,n,refresh),'primary'))
  const related=sortedPeople([...n.links.keys()].map(k=>index.nodes.get(k)))
  if(products.checked){
   const box=block(detail,'techPanel')
   heading(box,'Products & tech')
   let count=0
   for(const [label,set] of [['Needs',n.needs],['Provides',n.offers],['Mentioned',[...n.topics].filter(t=>!n.needs.has(t)&&!n.offers.has(t))]]){
    count+=techRow(box,label,[...set])
   }
   for(const v of related){
    count+=techRow(box,v.name+' · provides',[...v.offers])
    count+=techRow(box,v.name+' · needs',[...v.needs])
    count+=techRow(box,v.name+' · mentioned',[...v.topics].filter(t=>!v.needs.has(t)&&!v.offers.has(t)))
   }
   if(!count)note(box,'No products listed for this profile or its connections. Use Edit profile to add needs or capabilities.')
  }
  const left=related.filter(v=>['Person','Distributor'].includes(v.type)),right=related.filter(v=>!left.includes(v))
  const diagram=block(detail,'netTree')
  function branch(arr,label){
   const wing=block(diagram,'netWing')
   heading(wing,label)
   const stack=block(wing,'netStack')
   for(const v of arr){
    const edge=n.links.get(v.id),slot=block(stack,'netSlot')
    slot.append(card(v,v.type+' · '+(edge.manual||[...edge.facts].join(', '))))
    if(edge.manual)slot.append(actionButton('Unlink',async()=>{
     if(!await relayDialog({title:'Remove manual connection?',detail:n.name+' ↔ '+v.name,message:'Connections from existing requests and paired note tags remain visible.',accept:'Unlink',icon:'link'}))return
     db.mapEdges=db.mapEdges.filter(e=>pairId(e.a,e.b)!==pairId(n.id,v.id));save();refresh(n.id)
    },'plain unlinkNet'))
   }
   if(!arr.length){
    const slot=block(stack,'netSlot')
    const contact=arr===left
    slot.append(actionButton(contact?'＋ Add contact':'＋ Add supplier',()=>{
     editConnection(index,n,refresh)
     $('netKind').value=contact?'Person':'Supplier'
    },'netEmpty'))
   }
  }
  branch(left,'People & distributors')
  const center=block(diagram,'netCenter')
  center.innerHTML='<small>'+esc(roleName(n.type))+'</small><strong>'+esc(n.name)+'</strong><small>'+related.length+' connection'+(related.length===1?'':'s')+'</small>'
  branch(right,'Customers & suppliers')
  const matches=matchesFor(n,index.nodes),opps=block(detail,'netOpportunities')
  heading(opps,(n.type==='Supplier'?'Potential customers':'Potential suppliers')+' · '+matches.length)
  if(!matches.length)note(opps,n.type==='Supplier'?(n.offers.size?'No customer needs match these capabilities yet.':'Add capabilities to match this principal with customer needs.'):(n.needs.size?'No matching supplier capability yet.':'Match needs to supplier capabilities. Try “thermal pads” on both profiles or use the Tags button in Notes.'))
  else{
   note(opps,'Direct matches first. Check related capabilities for technical fit.')
   for(const {v,hits,exact} of matches){
    const line=block(opps,'netMatch')
    line.append(card(v,(v.type==='Supplier'?'Provides ':'Needs ')+hits.slice(0,3).join(' · ')))
    const intro=[...n.links.keys()].filter(k=>v.links.has(k)&&['Person','Distributor'].includes(index.nodes.get(k).type)).map(k=>index.nodes.get(k).name)
    note(line,(intro.length?'Via '+intro.join(', '):n.links.has(v.id)?'Existing connection':'No shared contact')+' · '+(exact?'Direct match':'Related capability'))
   }
  }
  const paths=new Map()
  for(const via of related)for(const id of via.links.keys()){
   const target=index.nodes.get(id)
   if(id===n.id||n.links.has(id)||target.type!=='Person')continue
   if(!paths.has(target))paths.set(target,[])
   paths.get(target).push(via.name)
  }
  if(paths.size){
   const people=block(detail,'netOpportunities')
   heading(people,'People one step away · '+paths.size)
   for(const [person,via] of paths)people.append(card(person,'Via '+via.join(', ')))
  }
  const sources=block(detail,'netSources')
  const records=[...new Set([...n.sources,...(index.mentions.get(n.id)||[])])].filter(k=>visibleRef(k)&&(k.startsWith('note:')?files.some(f=>N(f.path,false)===k):titleOf(k)))
  const details=document.createElement('details')
  details.innerHTML='<summary>Sources · '+records.length+'</summary>'
  for(const key of records){
   const line=block(details,'netSource')
   line.append(actionButton((n.sources.has(key)?kind(key):'Mention')+' · '+titleOf(key),()=>{
    leaveMap();render();if(!($('dlg').open&&$('taskRefs')?.dataset.ref===key))jump(key)
   },'plain'))
   const manual=(db.mapEdges||[]).some(e=>pairId(e.a,e.b)===pairId(n.id,key))
   if(manual)line.append(actionButton('Detach',()=>{db.mapEdges=db.mapEdges.filter(e=>pairId(e.a,e.b)!==pairId(n.id,key));save();refresh(n.id)},'plain'))
  }
  sources.append(details)
  if(start&&visibleRef(start))sources.append(actionButton('Attach profile to '+kind(start).toLowerCase(),()=>editConnection(index,null,refresh,start),'plain'))
  const preset=lineCard.has(n.id)||distyList.includes(n.name)
  const created=(db.network||[]).some(v=>nameKey(v.name)===n.id)||(db.mapThings||[]).some(v=>nameKey(v.name)===n.id)
  if(preset&&created)sources.append(actionButton('Reset profile to line card',async()=>{
   if(!await relayDialog({title:'Reset profile?',detail:n.name,message:'Reset the role, needs and capabilities. Keep notes and connections.',accept:'Reset',icon:'undo'}))return
   db.network=(db.network||[]).filter(v=>nameKey(v.name)!==n.id)
   save();refresh(n.id)
  },'plain'))
  if(created&&!preset)sources.append(actionButton('Remove profile',async()=>{
   if(!await relayDialog({title:'Remove profile?',detail:n.name,message:'Manual links and profile fields will be removed. Names from existing requests will still appear.',danger:true,accept:'Remove',icon:'trash'}))return
   for(const key of ['network','mapThings'])db[key]=(db[key]||[]).filter(v=>nameKey(v.name)!==n.id)
   db.mapEdges=(db.mapEdges||[]).filter(e=>e.a!==n.id&&e.b!==n.id)
   if(db.profileNames)delete db.profileNames[n.id]
   for(const k of Object.keys(db.profileAliases||{}))if(db.profileAliases[k]===n.id)delete db.profileAliases[k]
   save();trail=[];refresh()
  },'plain'))
 }
 $('netBack').onclick=()=>{if(topic){topic='';globalView=fromGlobal}else selected=trail.pop();draw()}

 $('netAdd').onclick=()=>profileForm(index,null,refresh,'',visibleRef(start||'')?start:null)
 search.oninput=()=>globalView?draw():directory()
 filter.onchange=()=>{
  topic='';trail=[]
  const candidates=nsort().filter(accepts)
  if(!candidates.some(found))search.value=''
  if(!candidates.some(v=>v.id===selected&&found(v))){
   selected=candidates.filter(found).sort((a,b)=>b.links.size-a.links.size)[0]?.id
   trail=[]
  }
  draw()
 }
 draw()
 if(selection){
  const f=editConnection(index,null,refresh,start)
  f.querySelector('input').value=selection;f.querySelector('input').dispatchEvent(new Event('input'))
 }else if(start&&visibleRef(start)&&!index.bySource.has(start))editConnection(index,null,refresh,start)
}
if(enabled('notes')){
 const tagButton=actionButton('Tags',()=>{
  const editor=$('md'),pos=editor.selectionStart,end=editor.selectionEnd
  const path=$('path').value.trim()||current.path
  const idx=mapIndex([...notes.filter(n=>n.path!==current.path),{path,text:editor.value}])
  const entities=sortedPeople(idx.nodes.values())
  const ref=N(path,false)
  const customers=entities.filter(n=>n.type==='Customer')
  const folder=path.split('/').slice(0,-1).reverse().map(name=>idx.nodes.get(nameKey(name))).find(v=>v?.type==='Customer')
  const linked=customers.filter(n=>n.sources.has(ref))
  const mentioned=customers.filter(n=>idx.mentions.get(n.id)?.has(ref))
  const context=folder||(linked.length===1?linked[0]:!linked.length&&mentioned.length===1?mentioned[0]:null)
  let mode='mention'
  const options=type=>entities.filter(v=>v.type===type).map(v=>optionNet(v.name,v.name)).join('')
  const ownerOf=id=>idx.nodes.get(nameKey($(id).value))
  const menu=document.createElement('form')
  menu.popover='auto';menu.id='tagPalette'
  menu.innerHTML='<div class="row"><b class="grow">Tag note</b><button type="button" class="plain" aria-label="Close tags">'+i('close')+'</button></div>'+
   '<div class="tagModes" role="group" aria-label="Relationship"><button type="button" data-mode="mention">Mention</button><button type="button" data-mode="needs">Needs</button><button type="button" id="tagMore" aria-controls="tagExtra" aria-expanded="false">More ▾</button></div>'+
   '<div id="tagExtra" hidden><button type="button" data-mode="offers"><b>Provides</b><span>Record a supplier capability</span></button></div>'+
   '<select aria-label="Customer context" id="needOwner" hidden><option value="">Choose customer</option>'+options('Customer')+'</select>'+
   '<select aria-label="Supplier" id="tagOwner"><option value="">Choose supplier</option>'+options('Supplier')+'</select>'+
   '<select aria-label="Distributor" id="tagDist"><option value="">Distributor (optional)</option>'+options('Distributor')+'</select>'+
   '<input id="netTopic" aria-label="Find or add a tag" placeholder="Find or add a tag" maxlength="70"><div id="tagChoices"></div><small role="status"></small><button class="primary" type="submit">Insert tag</button>'
  document.body.append(menu)
  const supplier=$('tagOwner'),dist=$('tagDist'),customer=$('needOwner')
  if(context)customer.value=context.name
  dist.hidden=dist.options.length<2
  menu.addEventListener('beforetoggle',e=>{if(e.newState==='closed')queueMicrotask(()=>menu.remove())})
  menu.querySelector('button').onclick=()=>menu.hidePopover()
  menu.showPopover()
  const rect=tagButton.getBoundingClientRect()
  menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.right-menu.offsetWidth))+'px'
  menu.style.top=Math.max(8,Math.min(innerHeight-570,rect.bottom+6))+'px'
  const field=$('netTopic'),list=$('tagChoices'),status=menu.querySelector('small')
  field.value=editor.value.slice(pos,end).slice(0,70)
  const more=$('tagMore'),extra=$('tagExtra')
  function expandModes(open){
   more.setAttribute('aria-expanded',String(open))
   extra.hidden=!open
  }
  more.onclick=()=>expandModes(extra.hidden)
  function choices(){
   const partner=ownerOf('tagOwner')||(mode==='mention'&&ownerOf('tagDist'))
   more.textContent=mode==='offers'?'Provides ▾':'More ▾'
   more.classList.toggle('activeMode',mode==='offers')
   customer.hidden=mode!=='needs'
   supplier.hidden=supplier.options.length<2&&mode!=='offers'
   supplier.options[0].textContent=mode==='needs'?'Any supplier (optional)':mode==='offers'?'Supplier (required)':'Supplier (optional)'
   for(const b of menu.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
   const tags=new Set()
   if(partner){
    for(const t of [...partner.offers,...partner.topics])if(/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(t))tags.add(t)
   }else if(mode==='needs'){
    for(const n of entities)for(const t of [...n.needs,...(n.type==='Supplier'?n.offers:[])])if(/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(t))tags.add(t)
   }else if(mode==='mention'){
    for(const file of notes)for(const line of noteBody(file.text).split('\n')){
     if(entities.some(v=>isPartner(v)&&normal(line).startsWith(normal(v.name)+' ')))continue
     for(const m of line.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)(?![\p{L}\p{N}_/-])/gu))tags.add(topicKey(m[1]))
    }
   }
   list.replaceChildren();status.textContent=''
   for(const tag of [...tags].sort())if(tag.includes(topicKey(field.value))){
    list.append(actionButton(tag.replaceAll('-',' '),()=>{field.value=tag;menu.requestSubmit()},'tagNode'))
   }
   if(mode==='offers'&&!partner)list.textContent=supplier.options.length<2?'Add a supplier in Map first.':'Select a supplier to see its capabilities.'
   else if(mode==='needs'&&!customers.length)list.textContent='Add a customer in Map first.'
   else if(mode==='needs'&&!list.childElementCount)list.textContent='Enter a new product or technology.'
   else if(!list.childElementCount)list.textContent=field.value?'Press Enter to add a new tag.':partner?'Insert the name or add a topic.':entities.length?'Select a supplier for its capabilities.':'Your tags will appear here as you use them.'
   menu.querySelector('.primary').textContent=mode==='needs'?'Insert need':mode==='offers'?'Insert capability':partner&&!field.value.trim()?'Insert names':'Insert tag'
  }
  function insert(){
   const topic=topicKey(field.value),owners=[ownerOf('tagOwner'),ownerOf('tagDist')].filter(Boolean)
   const client=ownerOf('needOwner'),principal=ownerOf('tagOwner')
   if(mode==='needs'&&!client)return 'Choose the customer who needs this product.'
   if(mode==='offers'&&!principal)return 'Choose the supplier that provides this product.'
   if((mode!=='mention'||topic||!owners.length)&&!/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(topic))return 'Enter a topic using letters, digits, spaces or hyphens.'
   const tag=topic?'#'+topic:''
   const separate=owners.length||mode==='needs'
   const at=separate?editor.value.length:end
   const rows=[]
   if(mode==='needs')rows.push(client.name+' #needs/'+topic)
   if(mode==='offers')rows.push(principal.name+' #offers/'+topic)
   if(owners.length&&(mode!=='offers'||owners.length===2))rows.push(owners.map(v=>v.name).join(' · ')+(tag?' '+tag:''))
   const existing=new Set(editor.value.split('\n').map(normal))
   const entries=rows.filter(line=>!existing.has(normal(line)))
   if(separate&&!entries.length)return 'Already in this note.'
   const text=separate?(editor.value&&!editor.value.endsWith('\n')?'\n':'')+entries.join('\n'):(at&&!/\s/.test(editor.value[at-1])?' ':'')+tag+(editor.value[at]&&!/\s/.test(editor.value[at])?' ':'')
   if(editor.hidden)setPreview(false)
   editor.setRangeText(text,at,at,'end');editor.dispatchEvent(new Event('input',{bubbles:true}))
   menu.hidePopover();editor.focus()
  }
  menu.onsubmit=e=>{e.preventDefault();status.textContent=insert()||''}
  field.oninput=choices
  for(const btn of menu.querySelectorAll('[data-mode]'))btn.onclick=()=>{
   mode=btn.dataset.mode
   expandModes(false)
   choices()
   if(mode==='offers')supplier.focus()
  }
  menu.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!extra.hidden){e.preventDefault();e.stopPropagation();expandModes(false);more.focus()}
  })
  customer.onchange=choices
  supplier.onchange=()=>{field.value='';choices()}
  $('tagDist').onchange=()=>{if(mode==='mention'&&!supplier.value)field.value='';choices()}
  choices();field.focus()
 },'plain')
 tagButton.hidden=true;tagButton.id='noteTags';$('previewNote').before(tagButton)
}
if(vault.features.length===1&&enabled('map')){
 const welcome=actionButton('Open connection map',()=>openMap(),'primary')
 welcome.style.margin='auto';document.body.append(welcome);openMap()
}
