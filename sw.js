'use strict';
// Cache only known public application files, never imported private data.
const CACHE='kowtow-pwa-v2-20261221-01';
const FILES=['index.html','ritual.html','style.css','script.js','ritual.css','ritual-core.js','ritual-templates.js','ritual.js','muyu.mp3','bells.mp3','muyu_image.png','qing_image.png','icon-192.png','icon-512.png','manifest.webmanifest','pwa.js'];
const url=name=>new URL(name,self.registration.scope).href;
const allowed=new Set(FILES.map(url));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(FILES.map(url));
 // Original background can be large; optional, not a blocker for offline practice.
 try{await cache.add(url('kowtow_background.png'));}catch{}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('kowtow-pwa-')&&key!==CACHE) await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(u.origin!==self.location.origin)return;
 if(req.mode==='navigate'&&(u.href===self.registration.scope||allowed.has(u.href))){
   event.respondWith((async()=>{try{return await fetch(req)}catch{return (await caches.match(u.href===self.registration.scope?url('ritual.html'):u.href))||Response.error()}})());
 }else if(allowed.has(u.href)||u.href===url('kowtow_background.png')||['muyu.mp3','bells.mp3'].some(n=>u.origin+u.pathname===url(n))){
   event.respondWith((async()=>{const hit=await caches.match(req,{ignoreSearch:true,ignoreVary:true});return hit||fetch(req)})());
 }
});
