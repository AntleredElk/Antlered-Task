// Spreadsheet parsing runs off the UI thread. Return plain values only.
importScripts('sheetjs.js')
let book
function decodeCSV(data){
 const b=new Uint8Array(data)
 if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b)
 if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b)
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}
 catch{return new TextDecoder('windows-1252').decode(b)}
}
onmessage=({data:p})=>{
 try{
  if(p.bytes){
   const csv=p.ext==='csv',b=new Uint8Array(p.bytes)
   if(!csv&&p.ext!=='xls'&&(b[0]!==80||b[1]!==75))throw Error('Choose a valid Excel or ODS workbook.')
   if(csv&&(b[0]===80&&b[1]===75||b[0]===208&&b[1]===207))throw Error('Use the original spreadsheet extension.')
   const opts={type:csv?'string':'array',raw:true,cellDates:true,cellFormula:true,cellHTML:false,sheetRows:10002,bookVBA:false}
   if(csv&&p.sep)opts.FS=p.sep
   try{book=XLSX.read(csv?decodeCSV(p.bytes):p.bytes,opts)}catch(e){
    // Beta 1 ODS exports used inline styles without a separate styles.xml.
    if(p.ext!=='ods'||!String(e).includes('styles.xml'))throw Error('Unable to read this file. Save an unprotected copy as XLSX, ODS or CSV.')
    const archive=XLSX.CFB.read(b,{type:'array'})
    XLSX.CFB.utils.cfb_add(archive,'styles.xml',new TextEncoder().encode('<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:styles/></office:document-styles>'))
    book=XLSX.read(XLSX.CFB.write(archive,{fileType:'zip',type:'array'}),opts)
   }
   if(!book.SheetNames.length)throw Error('No worksheets found.')
   postMessage({names:book.SheetNames});return
  }
  const s=book.Sheets[book.SheetNames[p.index]]
  if(!s?.['!ref']){postMessage({rows:[]});return}
  const range=XLSX.utils.decode_range(s['!fullref']||s['!ref'])
  if(range.e.r>=10001||range.e.c>=256)throw Error('Limit the sheet to 10,001 rows including headers and 256 columns. Remove unused formatted rows or columns.')
  const rows=[]
  let chars=0
  for(const addr of Object.keys(s)){
   if(addr.startsWith('!'))continue
   const c=s[addr],{r,c:j}=XLSX.utils.decode_cell(addr)
   if(r>10000||j>255||r<0||j<0)continue
   if(c.v==null&&!c.f)continue
   const value=c.t==='d'&&c.v instanceof Date?c.v.toISOString().replace(/T00:00:00[.]000Z$/,''):c.t==='e'||c.v==null?{error:true}:String(c.t==='n'&&c.w&&/^0\d+$/.test(c.w)?c.w:c.v).trim()
   if(value==='')continue
   chars+=value.length||1
   if(chars>6000000)throw Error('Split the worksheet into smaller files.')
   ;(rows[r]??=[])[j]=value
  }
  postMessage({rows})
 }catch(err){postMessage({error:err.message})}
}
