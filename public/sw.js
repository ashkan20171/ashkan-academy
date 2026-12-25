const CACHE_NAME = 'ashkan-academy-shell-v2';
const OFFLINE_MEDIA_CACHE = 'ashkan-academy-offline-media-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/pwa-icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && key !== OFFLINE_MEDIA_CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/lesson-videos/')) {
    event.respondWith((async () => {
      const cache = await caches.open(OFFLINE_MEDIA_CACHE)
      const canonical = new Request(`${url.origin}${url.pathname}`)
      const cached = await cache.match(canonical)
      if (cached) {
        const range = request.headers.get('range')
        if (!range) return cached
        const match = /^bytes=(\d*)-(\d*)$/.exec(range)
        if (!match) return new Response(null,{status:416})
        const blob = await cached.blob()
        const start = match[1] ? Number(match[1]) : Math.max(0,blob.size-Number(match[2]||0))
        const end = match[1] ? (match[2] ? Math.min(blob.size-1,Number(match[2])) : blob.size-1) : blob.size-1
        if (!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=blob.size) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${blob.size}`}})
        const part = blob.slice(start,end+1)
        return new Response(part,{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'application/octet-stream','Content-Length':String(part.size),'Content-Range':`bytes ${start}-${end}/${blob.size}`,'Accept-Ranges':'bytes','Cache-Control':'private, no-store'}})
      }
      return fetch(request)
    })())
    return
  }
  if (url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('/index.html', copy)); return response;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy)); }
    return response;
  })));
});

self.addEventListener('push', event => {
  let payload={};try{payload=event.data?event.data.json():{}}catch{payload={body:event.data?.text()||''}}
  event.waitUntil(self.registration.showNotification(String(payload.title||'Ashkan Academy').slice(0,100),{body:String(payload.body||'یک اعلان جدید دارید.').slice(0,240),icon:'/pwa-icon.svg',badge:'/pwa-icon.svg',tag:String(payload.tag||'ashkan-academy-notification').slice(0,120),data:{url:/^\/(?!\/)/.test(String(payload.url||''))?payload.url:'/#dashboard'},renotify:false}))
})
self.addEventListener('notificationclick',event=>{event.notification.close();const target=new URL(event.notification.data?.url||'/#dashboard',self.location.origin).href;event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{const client=list.find(item=>item.url.startsWith(self.location.origin));if(client){client.navigate(target);return client.focus()}return clients.openWindow(target)}))})

const OFFLINE_DB='ashkan-academy-offline', OFFLINE_STORE='progress-queue';
function openOfflineDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open(OFFLINE_DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(OFFLINE_STORE))r.result.createObjectStore(OFFLINE_STORE,{keyPath:'key',autoIncrement:true})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function queueProgress(request){const url=new URL(request.url);if(!/^\/api\/lessons\/\d+\/progress$/.test(url.pathname))return false;let body;try{body=JSON.parse(await request.clone().text())}catch{return false};if(typeof body.completed!=='boolean'||!Number.isInteger(body.positionSeconds)||body.positionSeconds<0||body.positionSeconds>86400)return false;const db=await openOfflineDb();await new Promise((resolve,reject)=>{const tx=db.transaction(OFFLINE_STORE,'readwrite');tx.objectStore(OFFLINE_STORE).add({url:url.pathname,body,createdAt:Date.now()});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();try{await self.registration.sync.register('ashkan-progress-sync')}catch{};return true}
async function getQueue(){const db=await openOfflineDb();const rows=await new Promise((resolve,reject)=>{const tx=db.transaction(OFFLINE_STORE,'readonly'),r=tx.objectStore(OFFLINE_STORE).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return rows}
async function broadcastQueue(){const count=(await getQueue()).length;for(const client of await clients.matchAll({type:'window',includeUncontrolled:true}))client.postMessage({type:'AA_OFFLINE_QUEUE',count})}
async function replayProgress(){for(const item of await getQueue()){let response;try{response=await fetch(item.url,{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(item.body)})}catch{throw new Error('Offline')};if(!response.ok)continue;const db=await openOfflineDb();await new Promise((resolve,reject)=>{const tx=db.transaction(OFFLINE_STORE,'readwrite');tx.objectStore(OFFLINE_STORE).delete(item.key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}await broadcastQueue()}
self.addEventListener('sync',event=>{if(event.tag==='ashkan-progress-sync')event.waitUntil(replayProgress())});
self.addEventListener('message',event=>{if(event.data?.type==='AA_QUEUE_STATUS')event.waitUntil(broadcastQueue());if(event.data?.type==='AA_SYNC_NOW')event.waitUntil(replayProgress())});
self.addEventListener('fetch',event=>{const req=event.request,url=new URL(req.url);if(req.method!=='PUT'||url.origin!==self.location.origin||!/^\/api\/lessons\/\d+\/progress$/.test(url.pathname))return;event.respondWith((async()=>{try{return await fetch(req.clone())}catch{if(!await queueProgress(req))return new Response(JSON.stringify({error:'پیشرفت ذخیره نشد.'}),{status:400,headers:{'Content-Type':'application/json'}});await broadcastQueue();return new Response(JSON.stringify({queued:true,offline:true,message:'پیشرفت ذخیره شد و پس از اتصال همگام‌سازی می‌شود.'}),{status:202,headers:{'Content-Type':'application/json'}})}})())})
