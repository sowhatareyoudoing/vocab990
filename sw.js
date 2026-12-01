/* ADR-003: verified immutable release shell. Bump RELEASE and regenerate exact SHA-256 digests together. */
const RELEASE='v3.4.0-data-safety-5',CACHE='vocab990-release-'+RELEASE;
const ASSET_HASHES={"index.html":"2f3cb963735317f2e79a2fc3ffcbb8fc8ae06c050beeddbe905c261ee684cff5","data-safety.js":"9bdeb63bae56a93b6a8850ab4a0a2b03a115108e5a0f07fe3e533a98b31709aa","manifest.webmanifest":"24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7","icon.svg":"5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8"};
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
async function download(assets){
 // Sequential full-body reads avoid the observed Chromium parallel-fetch stall. Bound failure, never treat a timeout as success.
 const out=new Map(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{for(const a of assets){
  globalThis.__installPhase='fetch:'+a.file;
  const r=await fetch(new Request(a.url,{cache:'reload',credentials:'same-origin',redirect:'error',signal:controller.signal}));
  if(r.status!==200||r.redirected||r.url!==a.url)throw Error('Incomplete or redirected asset: '+a.file);
  globalThis.__installPhase='read:'+a.file;
  out.set(a.file,await validated(a,await r.arrayBuffer()))
 }return out}finally{clearTimeout(timer)}
}
async function cached(cache){
 const result=new Map();
 for(const a of ASSETS){const r=await cache.match(a.url);if(!r)continue;try{result.set(a.file,await validated(a,await r.arrayBuffer()))}catch(e){console.warn('VOCAB cached asset invalid: '+a.file)}}
 return result
}
async function installRelease(){
 // Verify ALL network bytes before creating or modifying the release cache.
 const all=await download(ASSETS),existed=(await caches.keys()).includes(CACHE),cache=await caches.open(CACHE);
 try{
  const have=await cached(cache);
  for(const a of ASSETS)if(!have.has(a.file))await cache.put(a.url,response(a,all.get(a.file)));
  if((await cached(cache)).size!==ASSETS.length)throw Error('Release cache verification failed');
  globalThis.__installPhase='complete'
 }catch(e){if(!existed)await caches.delete(CACHE);throw e}
}
let repairPromise=null;
async function ensureShell(){
 if(repairPromise)return repairPromise;
 repairPromise=(async()=>{
  const cache=await caches.open(CACHE),have=await cached(cache),missing=ASSETS.filter(a=>!have.has(a.file));
  if(!missing.length)return have;
  // Cache loss never triggers arbitrary network navigation or a rollback. Fetch exactly this release's missing assets.
  const repaired=await download(missing);
  for(const a of missing)await cache.put(a.url,response(a,repaired.get(a.file)));
  const verified=await cached(cache);if(verified.size!==ASSETS.length)throw Error('Incomplete repaired shell');
  return verified
 })().finally(()=>{repairPromise=null});
 return repairPromise
}
self.addEventListener('install',event=>event.waitUntil(installRelease().catch(e=>{globalThis.__installPhase='error: '+e.message;console.error('VOCAB install failed',e);throw e})));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await ensureShell();
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k!==CACHE&&(k==='vocab990-v3-1'||k.startsWith('vocab990-release-'))).map(k=>caches.delete(k).catch(()=>false)));
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data?.type!=='VOCAB990_ACTIVATE_UPDATE'||!event.source)return;
 event.waitUntil((async()=>{const all=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(scopedClient);
  if(all.length!==1||all[0].id!==event.source.id){event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'다른 VOCAB 990 탭 또는 앱을 닫고 다시 시도하세요.'});return}
  await ensureShell();
  // Recheck after asynchronous verification. Never activate an incomplete shell.
  const latest=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(scopedClient);
  if(latest.length!==1||latest[0].id!==event.source.id){event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'다른 VOCAB 990 탭 또는 앱을 닫고 다시 시도하세요.'});return}
  event.source.postMessage({type:'VOCAB990_UPDATE_ACCEPTED',release:RELEASE});await self.skipWaiting()
 })().catch(()=>event.source.postMessage({type:'VOCAB990_UPDATE_BLOCKED',reason:'업데이트 준비를 확인하지 못했습니다.'})))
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
