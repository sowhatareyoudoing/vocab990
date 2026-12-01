/* QA-02: immutable app shell. Bump RELEASE in all three files for any deployed asset change. */
const RELEASE='v3.4.0-data-safety-4',CACHE='vocab990-release-'+RELEASE;
const SCOPE=new URL(self.registration.scope),url=p=>new URL(p,SCOPE).href;
const ASSETS=[url('index.html'),url('data-safety.js?release='+RELEASE),url('manifest.webmanifest'),url('icon.svg')];
const scopedClient=c=>{const u=new URL(c.url);return u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname)};
async function complete(cache){for(const p of ASSETS)if(!await cache.match(p))return false;return true}
async function installRelease(){
 globalThis.__installPhase='fetching'; console.info('VOCAB install: fetching');
 const responses=[],bodies=[];
 for(let i=0;i<ASSETS.length;i++){
  globalThis.__installPhase='fetch-'+i;
  const r=await fetch(new Request(ASSETS[i],{cache:'reload',credentials:'same-origin'}));
  if(!r.ok||r.redirected||r.url!==ASSETS[i])throw Error('Incomplete or redirected release asset '+i);
  globalThis.__installPhase='read-'+i;
  const bytes=await r.arrayBuffer(),headers=new Headers(r.headers);
  headers.delete('content-encoding');headers.delete('content-length');
  bodies.push(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  responses.push(new Response(bytes,{status:r.status,statusText:r.statusText,headers}));
 }
 globalThis.__installPhase='validating';
 if(!bodies[0].includes('data-vocab-release="'+RELEASE+'"')||!bodies[0].includes('data-safety.js?release='+RELEASE)||!bodies[1].includes("RELEASE='"+RELEASE+"'"))throw Error('Release identity mismatch');
 JSON.parse(bodies[2]);if(!bodies[3].includes('<svg'))throw Error('Invalid SVG asset');
 globalThis.__installPhase='opening-cache';const existed=(await caches.keys()).includes(CACHE),cache=await caches.open(CACHE);
 if(existed){
  if(!await complete(cache))throw Error('Existing release cache is incomplete; bump release');
  for(let i=0;i<ASSETS.length;i++){const r=await cache.match(ASSETS[i]);if(await r.text()!==bodies[i])throw Error('Release reused with different content; bump release')}
  return
 }
 try{for(let i=0;i<ASSETS.length;i++){globalThis.__installPhase='put-'+i;console.info('VOCAB install: put '+i);await cache.put(ASSETS[i],responses[i]);console.info('VOCAB install: put complete '+i)}if(!await complete(cache))throw Error('Incomplete release cache')}
 catch(e){await caches.delete(CACHE);throw e}
}
self.addEventListener('install',event=>event.waitUntil(installRelease().then(()=>{globalThis.__installPhase='complete'}).catch(e=>{globalThis.__installPhase='error: '+e.message;console.error('VOCAB install failed',e);throw e}))); // no automatic skipWaiting
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);if(!await complete(cache))throw Error('Release cache is incomplete');
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k!==CACHE&&(k==='vocab990-v3-1'||k.startsWith('vocab990-release-'))).map(k=>caches.delete(k).catch(()=>false)));
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data?.type!=='VOCAB990_ACTIVATE_UPDATE'||!event.source)return;
 event.waitUntil((async()=>{const all=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(scopedClient);
  if(all.length!==1||all[0].id!==event.source.id){event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'다른 VOCAB 990 탭 또는 앱을 닫고 다시 시도하세요.'});return}
  event.source.postMessage({type:'VOCAB990_UPDATE_ACCEPTED',release:RELEASE});await self.skipWaiting()
 })().catch(()=>event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'업데이트 준비를 확인하지 못했습니다.'})))
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);if(u.origin!==SCOPE.origin)return;
 const navigation=event.request.mode==='navigate'&&(u.pathname===SCOPE.pathname||u.pathname===new URL(ASSETS[0]).pathname);
 const target=navigation?ASSETS[0]:ASSETS.includes(u.href)?u.href:null;
 if(!target)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),response=await cache.match(target);
  return response||new Response('VOCAB 990 release cache missing. Reconnect and update safely.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})
 })())
});
