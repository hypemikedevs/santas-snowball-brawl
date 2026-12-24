const cacheName='brawl-piper-v2-20261224-1';
const files=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./engine.js','./progress.js','./world.js','./adventure.js','./trail.css','./game.js','./game.css','./nunito.ttf',
 ...['village','ice','candy','fort','crew','logo','summit','cavern','peppermint','factory','grove','star','props','bridge',...Array.from({length:4},(_,i)=>['front'+(i+6),'back'+(i+6)]).flat(),...Array.from({length:6},(_,i)=>['front'+i,'back'+i,'icons'+i]).flat()].map(k=>'./art/'+k+'.webp'),
 ...['hit','throw','win','theme','spark','pop'].map(k=>'./audio/'+k+'.mp3')];
// Populate a complete, fresh cache before taking over. If a download fails,
// the current worker and its offline bundle remain available for another try.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 const requests=files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}));
 await cache.addAll(requests);
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 const obsolete=(await caches.keys()).filter(name=>name==='brawl-v1'||(name.startsWith('brawl-piper-v2-')&&name!==cacheName));
 await Promise.all(obsolete.map(name=>caches.delete(name)))
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||req.headers.has('Range'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const hit=await cache.match(req);
  if(hit)return hit;
  try{return await fetch(req)}
  catch{return req.mode==='navigate'?await cache.match('./'):Response.error()}
 })())
});
