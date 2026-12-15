const C='golf-phare-v53';
const FONTS=['Barlow-500','Barlow-600','Barlow-700','BarlowCondensed-600','BarlowCondensed-700','BarlowCondensed-700i','BarlowCondensed-800','BarlowCondensed-800i','IBMPlexMono-500','IBMPlexMono-600','IBMPlexSansCondensed-500','IBMPlexSansCondensed-600','IBMPlexSansCondensed-700'].map(f=>`fonts/${f}.woff2`);
const FILES=['./','index.html','nav.js','tuto.js','compte.js','clubs.js','parties.js','mesparties.js','statistiques.js','multi.js','vip.js','vendor/qrcode.js','parcours.js','vendor/supabase.js','config.js','confidentialite.html','traces/phare.svg','traces/ilbarritz.svg','traces/chiberta.svg','traces/imperatrice.svg','fonts/fonts.css',...FONTS,'data.json','data-imperatrice.json','data-ilbarritz.json','data-chiberta.json','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/BufferGeometryUtils.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  // seuls les fichiers de l'app sont mis en cache ; le serveur des comptes passe toujours par le réseau
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));}return res;})));
});
