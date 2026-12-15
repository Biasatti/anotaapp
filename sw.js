'use strict';
const PREFIX='anota:'+self.registration.scope+':';
const CACHE=PREFIX+'v3.1';
const STATIC=['./index.html','./style.css?v=3','./parser.js?v=3.1','./app.js?v=3','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable.png','./icons/apple-touch-icon.png'];
const entries=STATIC.map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(entries.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 if(req.mode==='navigate'){
   if(u.pathname===new URL(self.registration.scope).pathname || u.pathname===new URL('./index.html',self.registration.scope).pathname){
     e.respondWith(fetch(req).catch(async()=> (await (await caches.open(CACHE)).match(entries[0])) || Response.error()));
   }
 }else if(entries.includes(u.href)){
   e.respondWith(caches.open(CACHE).then(async c=>(await c.match(req))||fetch(req)));
 }
});
