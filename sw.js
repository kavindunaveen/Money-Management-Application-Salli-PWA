'use strict';
const CACHE='salli-app-v3.6.0',ASSETS=['./index.html','./style-v2.css','./engine-v2.js','./storage-v2.js','./app-v2.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'}))))));
// Wait for existing clients to close before activating the new shell.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('salli-app-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;const url=new URL(e.request.url),scope=new URL(self.registration.scope);if(!url.pathname.startsWith(scope.pathname))return;if(e.request.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('./index.html',scope).href)).then(hit=>hit||fetch(e.request)));return;}if(ASSETS.some(a=>new URL(a,scope).pathname===url.pathname)){e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true})).then(hit=>hit||fetch(e.request)));}});

// Activate only after the user requests the update.
self.addEventListener('message',event=>{
 if(event.data?.type==='APPLY_UPDATE')event.waitUntil(self.skipWaiting());
});
