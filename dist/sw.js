/* Service worker for The Comeback Blueprint (installed only when the app is served over http/https, e.g. GitHub Pages).
   Build stamp: 0dd4f8a618c4 — build.py replaces it with a hash of the app, manifest, icons and this file, so any change
   to any of them installs a fresh worker and cache.
   Page strategy: network first, bypassing the HTTP cache, with a 3.5-second budget. If the network is slow, fails or
   answers with an error (404/503), the cached app is served instead; a late network answer still refreshes the cache.
   Icons and the manifest are cache-first. Google Fonts are cached separately (stale-while-revalidate) so the typography survives offline; other cross-origin requests are left alone. */
const CACHE="comeback-0dd4f8a618c4";
const APP="./ComebackBlueprint.html";
const CORE=[APP,"./manifest.webmanifest","./icon-192.png","./icon-512.png","./maskable-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("comeback-")&&k!==CACHE&&k!==FONTS&&k!==CLIPS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const FONTS="comeback-fonts",CLIPS="comeback-clips";
self.addEventListener("fetch",e=>{const req=e.request;if(req.method!=="GET")return;const url=new URL(req.url);
  // Google Fonts: stale-while-revalidate in their own long-lived cache, so the installed app keeps its typography offline.
  if(url.hostname==="fonts.googleapis.com"||url.hostname==="fonts.gstatic.com"){e.respondWith(caches.open(FONTS).then(c=>c.match(req).then(hit=>{const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==="opaque"))c.put(req,r.clone());return r;}).catch(()=>hit||Response.error());return hit||net;})));return;}
  // Other apps can share this origin. Only read our own cache and leave their paths alone.
  if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  // The 3D exercise clips keep their own cache across builds: an opened movement stays offline. Their address carries a version; a new version drops the old one's files.
  // An address without the version (the page's second try, the licence file) goes straight to the network and is never stored.
  if(req.mode!=="navigate"&&url.pathname.indexOf("/demo3d/")>=0){if(url.search.indexOf("?v=")!==0)return;e.respondWith(caches.open(CLIPS).then(c=>c.match(req).then(hit=>hit||fetch(req).then(r=>{if(r&&r.ok){const cp=r.clone();e.waitUntil(c.put(req,cp).then(()=>c.keys()).then(ks=>Promise.all(ks.filter(k=>new URL(k.url).search!==url.search).map(k=>c.delete(k)))).catch(()=>{}));}return r;}))));return;}
  // Only the app's own response is ever stored under the app key (a cached root redirect once caused an offline reload loop).
  const isApp=url.pathname.endsWith("/ComebackBlueprint.html");
  if(req.mode==="navigate"||isApp){
    const net=fetch(new Request(req.url,{cache:"no-cache",credentials:"same-origin"})).then(r=>{if(isApp&&r&&r.ok&&r.type==="basic"){const cp=r.clone();caches.open(CACHE).then(c=>c.put(APP,cp));}return r;});
    e.waitUntil(net.then(()=>{},()=>{}));
    e.respondWith((async()=>{const cached=await caches.match(APP,{cacheName:CACHE});if(!cached)return net;
      const late=new Promise(res=>setTimeout(()=>res(null),3500));
      try{const r=await Promise.race([net,late]);return (r&&r.ok)?r:cached;}catch(err){return cached;}})());
    return;}
  e.respondWith(caches.match(req,{cacheName:CACHE}).then(m=>m||fetch(req).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;})));});
