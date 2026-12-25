// Keeps the last copy of the page and prices, so a list still opens with poor signal in a store.
// The network always comes first. A saved copy is used only when it fails or takes over 6 seconds.
const store='market-list-v1'
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||(url.origin!==location.origin&&url.hostname!=='raw.githubusercontent.com'))return
 e.respondWith((async()=>{
  const cache=await caches.open(store),live=fetch(e.request).then(r=>{
   if(r.ok)cache.put(e.request,r.clone()).catch(()=>{})
   return r
  })
  live.catch(()=>{})
  const saved=await cache.match(e.request)
  if(!saved)return live
  return Promise.race([live.then(r=>r.ok?r:saved,()=>saved),new Promise(r=>setTimeout(()=>r(saved),6000))])
 })())
})
