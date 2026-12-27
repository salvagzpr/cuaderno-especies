// Permite abrir el cuaderno sin cobertura. Primero la red; la copia guardada solo se usa si la red falla o tarda.
const C='cuaderno-app',CDN=/^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const EXTRA=['https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(C),r=await fetch('./',{cache:'reload'}),h=await r.clone().text();await c.put('./',r);const p=[...h.matchAll(/(?:<script src|stylesheet" href)="([^"]+)"/g)].map(m=>m[1]).concat('manifest.json','icono.svg','icono-192.png',EXTRA);await Promise.all(p.map(u=>c.add(u).catch(()=>{})))})())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function red(q,k){
  const c=await caches.open(C),r=fetch(q).then(async r=>{if(r.ok){await c.put(k,r.clone());
    if(k=='./'){const h=await r.clone().text(),v=new Set([...h.matchAll(/(?:<script src|stylesheet" href)="([^"]+)"/g)].map(m=>new URL(m[1],self.registration.scope).href));for(const x of await c.keys())if(x.url.startsWith(self.registration.scope)&&/\.(js|css)\?v=/.test(x.url)&&!v.has(x.url))await c.delete(x)}}return r});
  const g=await c.match(k);if(!g)return r;return Promise.race([r.catch(()=>g),new Promise(s=>setTimeout(()=>s(g),5000))]);
}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET')return;
  if(q.mode=='navigate'&&q.url.startsWith(self.registration.scope))return e.respondWith(red(q,'./'));
  if(u.origin==location.origin&&q.url.startsWith(self.registration.scope)&&q.cache!='no-store')return e.respondWith(red(q,q.url));
  if(CDN.test(q.url))e.respondWith(caches.open(C).then(async c=>await c.match(q.url)||fetch(q).then(r=>{if(r.ok||r.type=='opaque')c.put(q.url,r.clone());return r})));
});
