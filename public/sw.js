const CACHE='pour-duel-v2';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 const path=new URL(request.url).pathname;
 if(path.endsWith('.js')){
  event.respondWith(fetch(request,{cache:'no-store'}));
  return;
 }
 event.respondWith((async()=>{
  try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);cache.put(request,response.clone());}return response;}
  catch(error){const cached=await caches.match(request);if(cached)return cached;throw error;}
 })());
});