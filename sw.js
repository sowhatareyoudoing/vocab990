/* ADR-003: verified immutable release shell. Bump RELEASE and regenerate exact SHA-256 digests together. */
const RELEASE='v3.4.1-stability-1',CACHE='vocab990-release-'+RELEASE;
const ASSET_HASHES={"index.html":"99d1935528539758b17012a5f142e2dfe835860390a42004f6b7f74ae4a1d148","data-safety.js":"542ec004103483b06fbc5ae66689fee5f4ceddd0a3893db808c5b2b7ca378e9e","manifest.webmanifest":"24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7","icon.svg":"5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8"};
const SCOPE=new URL(self.registration.scope),url=p=>new URL(p,SCOPE).href;
const ASSETS=[
 {file:'index.html',url:url('./'),type:'text/html; charset=utf-8'},
 {file:'data-safety.js',url:url('data-safety.js?release='+RELEASE),type:'application/javascript; charset=utf-8'},
 {file:'manifest.webmanifest',url:url('manifest.webmanifest'),type:'application/manifest+json; charset=utf-8'},
 {file:'icon.svg',url:url('icon.svg'),type:'image/svg+xml; charset=utf-8'}
];
const scopedClient=c=>{const u=new URL(c.url);return u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname)};
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const response=(a,bytes)=>new Response(bytes,{status:200,headers:{'Content-Type':a.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function validated(a,bytes){
 if(await sha(bytes)!==ASSET_HASHES[a.file])throw Error('Release asset digest mismatch: '+a.file);
 const body=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 if(a.file==='index.html'&&(!body.includes('data-vocab-release="'+RELEASE+'"')||!body.includes('data-safety.js?release='+RELEASE)))throw Error('HTML release identity mismatch');
 if(a.file==='data-safety.js'&&!body.includes("RELEASE='"+RELEASE+"'"))throw Error('Module release identity mismatch');
 if(a.file==='manifest.webmanifest')JSON.parse(body);
 if(a.file==='icon.svg'&&!body.includes('<svg'))throw Error('Invalid icon');
 return bytes
}
// A response deadline is not cancellation of CacheStorage or crypto operations.
// Keep the underlying task single-flight until it actually settles; fence every late continuation.
const guard=t=>{if(t.cancelled)throw Error('Cancelled release operation')};
const deadline=(t,p,ms=18000)=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>{t.cancelled=true;reject(Error('Release operation timeout'))},ms)})]).finally(()=>clearTimeout(timer))};
async function download(t,assets){
 const out=new Map(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{for(const a of assets){
  guard(t);globalThis.__installPhase='fetch:'+a.file;
  const r=await fetch(new Request(a.url,{cache:'reload',credentials:'same-origin',redirect:'error',signal:controller.signal}));guard(t);
  if(r.status!==200||r.redirected||r.url!==a.url)throw Error('Incomplete or redirected asset: '+a.file);
  globalThis.__installPhase='read:'+a.file;
  const bytes=await r.arrayBuffer();guard(t);out.set(a.file,await validated(a,bytes));guard(t)
 }return out}finally{clearTimeout(timer)}
}
async function cached(t,cache){
 const result=new Map();
 for(const a of ASSETS){guard(t);const r=await cache.match(a.url);guard(t);if(!r)continue;try{const bytes=await r.arrayBuffer();guard(t);result.set(a.file,await validated(a,bytes));guard(t)}catch(e){guard(t);console.warn('VOCAB cached asset invalid: '+a.file)}}
 return result
}
async function installRelease(t){
 const all=await download(t,ASSETS);guard(t);const existed=(await caches.keys()).includes(CACHE);guard(t);const cache=await caches.open(CACHE);guard(t);
 try{const have=await cached(t,cache);guard(t);
  for(const a of ASSETS)if(!have.has(a.file)){guard(t);await cache.put(a.url,response(a,all.get(a.file)));guard(t)}
  if((await cached(t,cache)).size!==ASSETS.length)throw Error('Release cache verification failed');guard(t);globalThis.__installPhase='complete'
 }catch(e){if(!t.cancelled&&!existed){await caches.delete(CACHE)}throw e}
}
let repairTask=null;
function ensureShell(){
 if(repairTask)return repairTask.response;
 const t={cancelled:false};const task={token:t};repairTask=task;
 const actual=(async()=>{
  const cache=await caches.open(CACHE);guard(t);const have=await cached(t,cache);guard(t);const missing=ASSETS.filter(a=>!have.has(a.file));
  if(!missing.length)return have;
  const repaired=await download(t,missing);guard(t);
  for(const a of missing){guard(t);await cache.put(a.url,response(a,repaired.get(a.file)));guard(t)}
  const verified=await cached(t,cache);guard(t);if(verified.size!==ASSETS.length)throw Error('Incomplete repaired shell');return verified
 })();
 task.response=deadline(t,actual);
 actual.then(()=>{if(repairTask===task)repairTask=null},()=>{if(repairTask===task)repairTask=null});
 return task.response
}
self.addEventListener('install',event=>{const t={cancelled:false};event.waitUntil(deadline(t,installRelease(t)).catch(e=>{globalThis.__installPhase='error: '+e.message;throw e}))});
self.addEventListener('activate',event=>{
 const t={cancelled:false};event.waitUntil(deadline(t,(async()=>{
  await ensureShell();guard(t);
  const keys=await caches.keys();guard(t);
  for(const k of keys.filter(k=>k!==CACHE&&(k==='vocab990-v3-1'||k.startsWith('vocab990-release-')))){guard(t);await caches.delete(k).catch(()=>false);guard(t)}
  await self.clients.claim();guard(t)
 })()))
});
let activationTask=null;
self.addEventListener('message',event=>{
 if(event.data?.type!=='VOCAB990_ACTIVATE_UPDATE'||!event.source)return;
 const denied=()=>event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'업데이트 준비를 확인하지 못했습니다. 다른 VOCAB 990 탭 또는 앱을 닫고 다시 시도하세요.'});
 const otherClient=()=>event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'다른 VOCAB 990 탭 또는 앱을 닫고 다시 시도하세요.'});
 if(activationTask){denied();return}
 const t={cancelled:false};activationTask=t;
 const actual=(async()=>{
  const all=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(scopedClient);guard(t);
  if(all.length!==1||all[0].id!==event.source.id){otherClient();return}
  await ensureShell();guard(t);
  const latest=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(scopedClient);guard(t);
  if(latest.length!==1||latest[0].id!==event.source.id){otherClient();return}
  guard(t);event.source.postMessage({type:'VOCAB990_UPDATE_ACCEPTED',release:RELEASE});await self.skipWaiting()
 })();
 actual.then(()=>{if(activationTask===t)activationTask=null},()=>{if(activationTask===t)activationTask=null});
 event.waitUntil(deadline(t,actual).catch(()=>denied()))
});
function unavailable(navigation){
 const body=navigation?'<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VOCAB 990 복구</title><main><h1>VOCAB 990 리소스 복구 필요</h1><p>현재 릴리스의 필수 파일을 확인할 수 없습니다. 학습 기록은 변경하지 않았습니다. 인터넷에 연결한 뒤 다시 시도하세요. 계속 실패하면 다른 VOCAB 990 탭과 앱을 닫고 재실행하세요. 저장소를 삭제하거나 구버전으로 되돌리지 마세요.</p><button onclick="location.reload()">다시 시도</button></main></html>':'VOCAB 990 release asset unavailable; reconnect and retry.';
 return new Response(body,{status:503,headers:{'Content-Type':navigation?'text/html; charset=utf-8':'text/plain; charset=utf-8','Cache-Control':'no-store'}})
}
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);if(u.origin!==SCOPE.origin)return;
 const navigation=event.request.mode==='navigate'&&(u.pathname===SCOPE.pathname||u.pathname===new URL(url('index.html')).pathname);
 const a=navigation?ASSETS[0]:ASSETS.find(x=>x.url===u.href);
 if(!a){
  // Never deliver a module from a different release into an old/new mixed shell.
  if(u.pathname===new URL(url('data-safety.js')).pathname)event.respondWith(Promise.resolve(unavailable(false)));
  return
 }
 event.respondWith((async()=>{try{const all=await ensureShell();return response(a,all.get(a.file))}catch(e){console.warn('VOCAB shell unavailable: '+e.message);return unavailable(navigation)}})())
});
