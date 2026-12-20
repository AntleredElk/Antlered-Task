const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('antleredDevice',{request:(origin,route,body)=>ipcRenderer.invoke('server',origin,route,body)})
