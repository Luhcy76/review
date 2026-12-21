'use strict';
const name='review-assets-1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const cache=await caches.open(name),hit=await cache.match(e.request);
  const book=/\/(?:book|directory)\.bin$/.test(new URL(e.request.url).pathname);
  if(hit&&!book&&/\.(woff2|bin|png)$/.test(e.request.url))return hit;
  try{const r=await fetch(e.request,book?{cache:"no-cache"}:undefined);if(r.ok&&r.status===200){await cache.put(e.request,r.clone()).catch(()=>{});return r}return hit||r}
  catch(err){if(hit)return hit;throw err}
 })())
});
