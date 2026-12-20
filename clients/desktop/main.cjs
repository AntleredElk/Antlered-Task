const {app,BrowserWindow,protocol,ipcMain,session,shell,safeStorage}=require('electron')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
app.setName('Antlered Task')
app.setPath('userData', path.join(app.getPath('appData'),'Antlered Task'))
protocol.registerSchemesAsPrivileged([{scheme:'antlered',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}])
const base='antlered://app/'
function validOrigin(address){
 const u=new URL(address)
 return u.origin===address&&!u.username&&!u.password&&(u.protocol==='https:'||u.protocol==='http:'&&/^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(u.hostname)&&/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname))
}
const routes=/^\/(?:api\/vaults|sync\/(?:pull|push)|account\/(?:status|login|logout|pair|setup|profile|devices|revoke|issue))$/
async function server(_,origin,route,body){
 if(!_.senderFrame?.url.startsWith(base)||!validOrigin(origin)||!routes.test(route))throw Error('Invalid server or route')
 const filename=path.join(app.getPath('userData'),'session-'+crypto.createHash('sha256').update(origin).digest('hex'))
 let cookie=''
 if(fs.existsSync(filename)){
  const data=fs.readFileSync(filename)
  cookie=data[0]===1?safeStorage.decryptString(data.subarray(1)):data.subarray(1).toString()
 }
 const headers={'Content-Type':'application/json','X-Relay':'notes',Origin:origin}
 if(cookie)headers.Cookie=cookie
 const res=await fetch(origin+route,{method:body==null?'GET':'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(20000)})
 const updated=res.headers.get('set-cookie')?.split(';')[0]
 if(updated&&/^(?:__Host-)?relay=/.test(updated)){
  const encrypt=safeStorage.isEncryptionAvailable()
  fs.writeFileSync(filename,Buffer.concat([Buffer.from([+encrypt]),encrypt?safeStorage.encryptString(updated):Buffer.from(updated)]),{mode:0o600})
 }
 return {status:res.status,text:await res.text()}
}
if(process.platform==='win32'&&!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 protocol.handle('antlered',request=>{
  const u=new URL(request.url),name=u.pathname==='/'?'index.html':u.pathname.slice(1)
  const type={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png'}[name.split('.').pop()]
  if(u.host!=='app'||!type||!/^[-\w]+\.\w+$/.test(name))return new Response('Missing',{status:404})
  try{return new Response(fs.readFileSync(path.join(__dirname,'dist',name)),{headers:{'Content-Type':type,'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'; base-uri 'none'"}})}
  catch{return new Response('Missing',{status:404})}
 })
 ipcMain.handle('server',server)
 const win=new BrowserWindow({title:'Antlered Task',icon:path.join(__dirname,'dist','cut.png'),width:1380,height:890,minWidth:360,minHeight:420,autoHideMenuBar:true,backgroundColor:'#f5f7fa',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
 const external=url=>{if(/^https?:\/\//.test(url))shell.openExternal(url)}
 win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:'deny'}})
 win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith(base)){e.preventDefault();external(url)}})
 session.defaultSession.setPermissionRequestHandler((wc,perm,ok,detail)=>ok(wc===win.webContents&&wc.getURL().startsWith(base)&&perm==='media'&&detail.mediaTypes?.includes('video')&&!detail.mediaTypes?.includes('audio')))
 session.defaultSession.on('will-download',(_,item)=>item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))}))
 app.on('second-instance',()=>{if(win.isMinimized())win.restore();win.focus()})
 win.loadURL(base+'?launch=1')
})
app.on('window-all-closed',()=>app.quit())
