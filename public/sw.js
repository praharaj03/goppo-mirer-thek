const CACHE="gmt-static-v2";
const OFFLINE="/offline.html";
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([OFFLINE,"/icon.svg","/manifest.webmanifest"])));self.skipWaiting();});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("gmt-static-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
 if(event.request.mode==="navigate"){event.respondWith(fetch(event.request).catch(()=>caches.match(OFFLINE)));return;}
 if(url.pathname.endsWith(".css")){
   event.respondWith((async()=>{
     const cache=await caches.open(CACHE);
     try {
       const response=await fetch(event.request,{cache:"no-cache"});
       if(response.ok) await cache.put(event.request,response.clone());
       return response;
     } catch(error) {
       const cached=await cache.match(event.request);
       if(cached)return cached;
       throw error;
     }
   })());
   return;
 }
 if(!/\.(?:woff2|css|svg|png|jpe?g|webp)$/.test(url.pathname))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match(event.request);if(cached)return cached;const response=await fetch(event.request);if(response.ok)cache.put(event.request,response.clone());return response;}));
});
