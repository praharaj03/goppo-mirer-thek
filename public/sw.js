const CACHE="gmt-static-v5";
const OFFLINE="/offline.html";
const OFFLINE_ART="/offline-lake.webp";
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.href || "/", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(self.clients.matchAll({type:"window"}).then(windows => {
    const existing = windows.find(client => client.url === target.href);
    return existing ? existing.focus() : self.clients.openWindow(target.href);
  }));
});
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([OFFLINE,OFFLINE_ART,"/manifest.webmanifest"])));self.skipWaiting();});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("gmt-static-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
 if(event.request.mode==="navigate"){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(cache=>cache.match(OFFLINE))));return;}
 if(url.search || event.request.headers.has("RSC"))return;
 if(url.pathname===OFFLINE_ART){
   event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(OFFLINE_ART)) || fetch(event.request)));
   return;
 }
 if(url.pathname==="/fonts/fonts.css"||/^\/_next\/static\/[\w./-]+\.css$/.test(url.pathname)){
   event.respondWith((async()=>{
     const cache=await caches.open(CACHE);
     try {
       const response=await fetch(event.request,{cache:"no-cache"});
       if(response.ok && !response.redirected && response.headers.get("Content-Type")?.startsWith("text/css")) await cache.put(event.request,response.clone());
       return response;
     } catch(error) {
       const cached=await cache.match(event.request);
       if(cached)return cached;
       throw error;
     }
   })());
   return;
 }
 if(!/^\/fonts\/[\w-]+\.woff2$/.test(url.pathname))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match(event.request);if(cached)return cached;const response=await fetch(event.request);if(response.ok&&!response.redirected&&response.headers.get("Content-Type")?.includes("woff2"))await cache.put(event.request,response.clone());return response;}));
});

self.addEventListener("push",event=>{
 if(!event.data)return;
 const {title,href}=event.data.json();
 if(typeof title!=="string"||typeof href!=="string"||new URL(href,self.location.origin).origin!==self.location.origin)return;
 event.waitUntil(self.registration.showNotification("Goppo Mir-er Thek",{body:title,tag:"gmt-release",data:{href}}));
});
