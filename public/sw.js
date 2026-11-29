const cacheName='kivorra-offline-v2';
const manualAssets=['/offline.html','/icons/mark.svg','/icons/icon-192.png'];
const practice=new Set(['/en/games/snake','/es/juegos/serpiente','/en/games/number-merge','/es/juegos/fusion-de-numeros']);

self.addEventListener('install',(event)=>{
  event.waitUntil(caches.open(cacheName).then((cache)=>cache.addAll(manualAssets)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',(event)=>{
  event.waitUntil(caches.keys().then((keys)=>Promise.all(keys.filter((key)=>key.startsWith('kivorra-offline-')&&key!==cacheName).map((key)=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});

async function asset(request) {
  const cache=await caches.open(cacheName);
  const stored=await cache.match(request);
  if(stored)return stored;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
}

async function navigate(request,url) {
  const cache=await caches.open(cacheName);
  const eligible=practice.has(url.pathname.replace(/\/$/, ''))&&!url.search;
  try{
    const response=await fetch(request);
    if(eligible&&response.ok&&!response.headers.get('cache-control')?.includes('private')){
      await cache.put(request,response.clone());
    }
    return response;
  }catch{
    return (eligible&&await cache.match(request))||(await cache.match('/offline.html'))||Response.error();
  }
}

self.addEventListener('fetch',(event)=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){event.respondWith(navigate(event.request,url));return;}
  if(url.pathname.startsWith('/_next/static/')||url.pathname.startsWith('/art/')||
    url.pathname==='/_next/image'&&url.searchParams.get('url')?.startsWith('/art/')||manualAssets.includes(url.pathname)){
    event.respondWith(asset(event.request));
  }
});
