// Version beta de la refonte : le réseau d'abord, pour voir chaque nouveau lot dès qu'il est en ligne.
// Sans réseau (sur le parcours), on se sert de la dernière copie gardée. Ce service worker ne gère que beta/.
const C='tee-line-beta-v27';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tee-line-beta-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));}return res;})
    .catch(()=>caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'})));
});
