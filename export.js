// Build a standalone values-only report locally, using the same ZIP writer as Notes.
const exportLabels={...names,closedAt:'Closed',customer:'End customer',urgent:'Urgent',samples:'Samples outstanding',idle:'Inactive (days)',age:'Age (days)',rfPending:'RF pending',tags:'Tags'}
function reportValue(t,k){
 if(k==='idle')return closed(t)?'':idle(t)
 if(k==='age')return age(t.opened)
 if(k==='updated'||k==='opened')return t[k]?day(t[k]):''
 if(k==='rfPending')return pending(t)?'Yes':'No'
 if(k==='tags')return labels(T(t)).join(', ')
 const v=t[k]
 if(typeof v==='boolean')return v?'Yes':'No'
 return Array.isArray(v)?v.join(', '):String(v??'')
}
function exportTasks(){
 const visible=db.columns.map(k=>archive&&k==='idle'?'closedAt':k)
 if(archive&&!visible.includes('closedAt'))visible.push('closedAt')
 const choices=[...new Set([...db.columns,...Object.keys(exportLabels)])].filter(k=>Object.hasOwn(exportLabels,k))
 const scopes=[['view','Current view',visibleTasks],['active','All active tasks',all().filter(t=>!closed(t))],['archive','Archive',all().filter(closed)],['all','All tasks including archive',all()]]
 show('Export tasks','<div class="exportBox"><div class="formats">'+['Excel','ODS','CSV'].map((n,j)=>'<button type="button" aria-pressed="'+(!j)+'" data-kind="'+['xlsx','ods','csv'][j]+'">'+n+'</button>').join('')+'</div><label>Include<select id="exportScope">'+scopes.map(([v,label,rows])=>'<option value="'+v+'">'+label+' ('+rows.length+')</option>').join('')+'</select></label><div class="exportHead">Columns <button class="plain" id="visibleCols">Visible</button><button class="plain" id="allCols">All</button><button class="plain" id="noCols">None</button></div><div class="exportCols">'+choices.map(k=>'<label><input type="checkbox" value="'+k+'" '+(visible.includes(k)?'checked':'')+'>'+exportLabels[k]+'</label>').join('')+'</div><small>Only selected fields are shared. Notes, to-dos and task history stay private.</small><div class="exportFoot"><small id="reportCount" role="status"></small><button class="primary" id="saveReport"></button></div></div>')
 const checks=[...document.querySelectorAll('.exportCols input')],formats=[...document.querySelectorAll('.formats button')]
 let kind='xlsx'
 const fields=()=>checks.filter(c=>c.checked).map(c=>c.value)
 const rows=()=>scopes[$('exportScope').selectedIndex][2]
 function update(){
  const n=rows().length,m=fields().length
  $('reportCount').textContent=n+' task'+(n===1?'':'s')+' · '+m+' column'+(m===1?'':'s')
  $('saveReport').disabled=!n||!m
  $('saveReport').textContent='Download .'+kind
 }
 for(const f of formats)f.onclick=()=>{kind=f.dataset.kind;for(const item of formats)item.setAttribute('aria-pressed',String(item===f));update()}
 for(const c of checks)c.onchange=update
 $('exportScope').onchange=update
 for(const id of ['visibleCols','allCols','noCols'])$(id).onclick=()=>{for(const c of checks)c.checked=id==='allCols'||id==='visibleCols'&&visible.includes(c.value);update()}
 $('saveReport').onclick=()=>{
  try{
   const keys=fields(),table=[keys.map(k=>exportLabels[k]),...rows().map(t=>keys.map(k=>reportValue(t,k)))]
   const widths=keys.map(k=>({request:44,action:45,next:42,parts:30,tags:26,requester:22,supplier:21,customer:24,samples:26,idle:20}[k]||18))
   saveBlob(reportFile(kind,table,widths),'Antlered Task-'+$('exportScope').value+'-'+day(date())+'.'+kind)
   closeDlg()
  }catch(e){relayNotice('Export failed',e.message)}
 }
 update()
}
function reportFile(kind,table,widths){
 if(kind==='csv'){
  const csvCell=v=>{
   let s=String(v)
   if(/^[\s\u0000-\u001f]*[=+@\-＝＋－＠]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s
   return '"'+s.replaceAll('"','""')+'"'
  }
  return new Blob(['\ufeff',table.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 }
 if(table.some(row=>row.some(v=>String(v).length>32767)))throw Error('A field exceeds the spreadsheet cell limit. Choose CSV to keep the full text.')
 const xml=s=>String(s).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const files=[],add=(path,text)=>files.push({path,text})
 const excel='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ods='application/vnd.oasis.opendocument.spreadsheet'
 if(kind==='ods'){
  add('mimetype',ods)
  add('styles.xml','<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:styles/></office:document-styles>')
  add('META-INF/manifest.xml','<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="'+ods+'"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>')
  const ns=['office','table','style','text'].map(n=>'xmlns:'+n+'="urn:oasis:names:tc:opendocument:xmlns:'+n+':1.0"').join(' ')
  const styles=widths.map((w,j)=>'<style:style style:name="w'+j+'" style:family="table-column"><style:table-column-properties style:column-width="'+(w*.19).toFixed(2)+'cm"/></style:style>').join('')+
   ['header','body','stripe'].map((n,j)=>'<style:style style:name="'+n+'" style:family="table-cell"><style:table-cell-properties fo:background-color="'+['#00786b','#ffffff','#eff7f6'][j]+'" fo:wrap-option="wrap" fo:padding="0.1cm" style:vertical-align="middle"/><style:text-properties fo:color="'+(j?'#172436':'#ffffff')+'" fo:font-weight="'+(j?'normal':'bold')+'"/></style:style>').join('')
  const body=table.map((r,j)=>'<table:table-row>'+r.map(v=>'<table:table-cell table:style-name="'+(!j?'header':j%2?'body':'stripe')+'" '+(typeof v==='number'?'office:value-type="float" office:value="'+v+'"':'office:value-type="string"')+'><text:p>'+xml(v).replace(/\r?\n/g,'<text:line-break/>').replace(/\t/g,'<text:tab/>').replace(/ {2,}/g,s=>'<text:s text:c="'+s.length+'"/>')+'</text:p></table:table-cell>').join('')+'</table:table-row>').join('')
  add('content.xml','<office:document-content '+ns+' xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2"><office:automatic-styles>'+styles+'</office:automatic-styles><office:body><office:spreadsheet><table:table table:name="Tasks">'+widths.map((_,j)=>'<table:table-column table:style-name="w'+j+'"/>').join('')+body+'</table:table></office:spreadsheet></office:body></office:document-content>')
 }else{
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const relationships=entries=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+entries.map(([type,target],j)=>'<Relationship Id="rId'+(j+1)+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>'
  add('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[['workbook','sheet.main'],['styles','styles'],['worksheets/sheet1','worksheet']].map(([name,type])=>'<Override PartName="/xl/'+name+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>').join('')+'</Types>')
  add('_rels/.rels',relationships([['officeDocument','xl/workbook.xml']]))
  add('xl/_rels/workbook.xml.rels',relationships([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]))
  add('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Tasks" sheetId="1" r:id="rId1"/></sheets></workbook>')
  add('xl/styles.xml','<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+['FF00786B','FFEFF7F6'].map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="'+c+'"/></patternFill></fill>').join('')+'</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3">'+[0,2,3].map((f,j)=>'<xf xfId="0" numFmtId="0" fontId="'+(j===1?1:0)+'" fillId="'+f+'" borderId="0" applyAlignment="1" applyFill="1" applyFont="1"><alignment vertical="center" wrapText="1"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')
  const col=j=>String.fromCharCode(65+j)
  const rows=table.map((r,n)=>'<row r="'+(n+1)+'" '+(!n?'ht="28" customHeight="1"':'')+'>'+r.map((v,j)=>'<c r="'+col(j)+(n+1)+'" s="'+(!n?1:n%2?0:2)+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+xml(v).replace(/_x([a-f0-9]{4})_/ig,'_x005F_x$1_')+'</t></is>')+'</c>').join('')+'</row>').join('')
  add('xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows+'</sheetData><autoFilter ref="A1:'+col(widths.length-1)+table.length+'"/></worksheet>')
 }
 return new Blob([notesZip(files)],{type:kind==='ods'?ods:excel})
}
