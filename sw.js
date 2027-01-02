// Réseau d'abord, copie locale hors ligne. Les recherches d'adresse ne sont jamais mises en cache.
const C='tournee-22',F=['./','index.html','themes.css','fonts/fredoka.woff2','fonts/baloo-2.woff2','fonts/outfit.woff2','planner.js','nomenclature.js','actes.js','moteur.js','cotation.js','app.js','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('tournee-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
