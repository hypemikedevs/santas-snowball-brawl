const cacheName='brawl-v1';
const files=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./engine.js','./game.js','./game.css','./nunito.ttf',
 ...['village','ice','candy','fort','crew','logo',...Array.from({length:6},(_,i)=>['front'+i,'back'+i,'icons'+i]).flat()].map(k=>'./art/'+k+'.webp'),
 ...['hit','throw','win','theme','spark','pop'].map(k=>'./audio/'+k+'.mp3')];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('brawl-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin||req.headers.has('Range'))return;
 e.respondWith(caches.open(cacheName).then(async c=>await c.match(req)||fetch(req).catch(()=>req.mode==='navigate'?c.match('./'):Response.error())));
});
