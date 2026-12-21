const version='relay-shell-1.0.0-beta10'
const files=['/navigation.js','/navigation.css','/yaml.js','/Autumn-Compact.png','/Cyberpunk-Compact.png','/Cyberpunk-Dusk-Compact.png','/Cyberpunk-Rain-Compact.png','/Ocean-Compact.png','/Spring-Compact.png','/Summer-Compact.png','/Winter-Compact.png','/compass.svg','/Spring.png','/Summer.png','/Autumn.png','/Winter.png','/Cyberpunk.png','/Ocean.png','/comments.js','/appearance.css','/appearance.js','/scenery.js','/cut.svg','/favicon.svg','/','/index.html','/jsQR.js','/import.js','/sheetreader.js','/sheetjs.js','/merge.js','/sync.js','/sync.css','/dialogs.js','/dialogs.css','/vault.js','/vault.css','/compact.css','/workspace.js','/seed.js','/app.js','/marked.js','/notes.js','/notes.css','/todo.js','/todo.css','/links.js','/links.css','/export.js','/map.js','/trial.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('relay-shell-')&&k!==version)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin===location.origin&&e.request.method==='GET'&&files.includes(url.pathname))
  e.respondWith(caches.open(version).then(async c=>await c.match(url.pathname)||fetch(e.request)))
})
