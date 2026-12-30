const scope=self.registration.scope
const prefix='well365:'+scope
const version=prefix+'v1.0.0-release'
const files=['./','index.html','style.css','app.js','icons.js','model.js','files.js','manifest.webmanifest',
 ...['sunset.svg','mark.svg','icon-192.png','icon-512.png','DMSans_400Regular.ttf','DMSans_700Bold.ttf','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata'].map(s=>'assets/'+s)]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const store=await caches.open(version)
 await store.addAll(files.map(s=>new Request(new URL(s,scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  const cached=await cache.match(e.request.mode==='navigate'?scope:e.request,{ignoreSearch:true})
  return cached||fetch(e.request)
 })())
})
