/* Candidate safety assertions, not historical reproduction. Synthetic data only. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto'),vm=require('node:vm'),fs=require('node:fs');
const A=require('../data-safety.js');
const digest=async x=>createHash('sha256').update(x,'utf8').digest('hex');
const legacy=JSON.stringify({goal:10,target:990,exam:'',r:{0:{state:'known',due:null}},days:{},session:null,introDone:true,visuals:true});
function gate(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
const tick=()=>new Promise(r=>setImmediate(r));
function fixture(){
 const map=new Map([[A.LEGACY,legacy]]),writes=[];let hash=digest,lock=(n,o,f)=>f({name:n}),hook=()=>{};
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v);writes.push(k);hook(k)}};
 const store=A.store({storage,locks:{request:(...args)=>lock(...args)},digest:v=>hash(v)});
 return {map,writes,store,hash:f=>hash=f,lock:f=>lock=f,hook:f=>hook=f,raw:()=>[A.LEGACY,A.KEY,A.PREV].map(k=>map.get(k)??null)};
}
async function cancelPending(f,fn,release){const before=f.raw(),n=f.writes.length,p=fn(),rejection=assert.rejects(p,/중단된/);await tick();assert.equal(f.store.pending(),true);f.store.stop();assert.equal(f.store.blocked(),true);await assert.rejects(f.store.open({readOnly:true}),/진행 중/);await release();await rejection;assert.equal(f.store.pending(),false);assert.equal(f.store.blocked(),true);assert.equal(f.writes.length,n);assert.deepEqual(f.raw(),before)}
test('read-only recheck cannot create legacy or empty state',async()=>{for(const empty of [false,true]){const f=fixture();if(empty)f.map.clear();await assert.rejects(f.store.open({readOnly:true}),/읽기 전용/);assert.deepEqual(f.writes,[]);assert.equal(f.store.blocked(),true)}});
test('late migration digest cannot write or unblock',async()=>{const f=fixture(),g=gate();f.hash(()=>g.promise);await cancelPending(f,()=>f.store.open(),async()=>g.resolve(await digest(legacy)))});
test('late existing-state validation cannot adopt or unblock; read-only retry leaves bytes unchanged',async()=>{const f=fixture();await f.store.open();const before=f.raw(),g=gate();f.hash(()=>g.promise);await cancelPending(f,()=>f.store.open({readOnly:true}),async()=>g.resolve(await digest(legacy)));f.hash(digest);await f.store.open({readOnly:true});assert.deepEqual(f.raw(),before);assert.equal(f.store.blocked(),false)});
test('late lock acquisition cannot write after stop',async()=>{const f=fixture(),g=gate();f.lock(async(n,o,cb)=>{await g.promise;return cb({name:n})});await cancelPending(f,()=>f.store.open(),()=>g.resolve())});
test('late commit (including regular restore) cannot write after stop',async()=>{const f=fixture();await f.store.open();const g=gate(),d=A.clone(f.store.current().data);d.r.v000002={star:true};f.hash(()=>g.promise);await cancelPending(f,()=>f.store.commit(d),async()=>g.resolve(await digest(legacy)))});
test('late verify cannot unblock after stop',async()=>{const f=fixture();await f.store.open();const g=gate();f.hash(()=>g.promise);await cancelPending(f,()=>f.store.verifyCurrent(),async()=>g.resolve(await digest(legacy)))});
test('late snapshot recovery cannot write',async()=>{const f=fixture();await f.store.open();await f.store.commit(A.defaults());f.map.set(A.KEY,'{broken');const x=f.store.read(),g=gate();f.hash(()=>g.promise);await cancelPending(f,()=>f.store.recover(x.raw,x.legacy,x.prev),async()=>g.resolve(await digest(legacy)))});
test('late explicit backup recovery cannot write',async()=>{const f=fixture();f.map.set(A.KEY,'{broken');const x=f.store.read(),g=gate();f.hash(()=>g.promise);await cancelPending(f,()=>f.store.recoverBackup(A.defaults(),x.raw,x.legacy,x.prev),async()=>g.resolve(await digest(legacy)))});
test('cancel at snapshot write boundary preserves KEY and candidate; no automatic additional write',async()=>{const f=fixture();await f.store.open();const before=f.map.get(A.KEY);f.hook(k=>{if(k===A.PREV)f.store.stop()});await assert.rejects(f.store.commit(A.defaults()),/중단된/);assert.equal(f.map.get(A.KEY),before);assert.equal(f.map.get(A.PREV),before);assert.equal(f.store.uncertain(),true);assert.ok(f.store.candidate());assert.equal(f.store.original().raw,before);await assert.rejects(f.store.commit(A.defaults()));const n=f.writes.length;f.hook(()=>{});await f.store.open({readOnly:true});assert.equal(f.writes.length,n);assert.equal(f.store.uncertain(),false)});
test('cancel at KEY boundary cannot undo already-written bytes; explicit read-only reconciliation',async()=>{const f=fixture();await f.store.open();const before=f.map.get(A.KEY),d=A.clone(f.store.current().data);d.r.v000002={star:true};f.hook(k=>{if(k===A.KEY)f.store.stop()});await assert.rejects(f.store.commit(d),/중단된/);assert.equal(f.store.uncertain(),true);assert.equal(f.store.blocked(),true);assert.equal(f.store.current().revision,0);assert.equal(f.store.candidate(),f.map.get(A.KEY));assert.equal(f.map.get(A.PREV),before);assert.equal(f.store.original().raw,before);const x=f.store.read();assert.throws(()=>f.store.recover(x.raw,x.legacy,x.prev),/미확인/);const n=f.writes.length;f.hook(()=>{});const v=await f.store.open({readOnly:true});assert.equal(v.revision,1);assert.equal(v.data.r.v000002.star,true);assert.equal(f.writes.length,n)});
test('snapshot change while commit digest pending rejects without writes',async()=>{const f=fixture();await f.store.open();const g=gate(),before=f.map.get(A.KEY),n=f.writes.length;f.hash(()=>g.promise);const p=f.store.commit(A.defaults()),rejection=assert.rejects(p,/변경/);await tick();f.map.set(A.PREV,'external');g.resolve(await digest(legacy));await rejection;assert.equal(f.writes.length,n);assert.equal(f.map.get(A.KEY),before);assert.equal(f.map.get(A.PREV),'external')});
function worker(caches,fetch,extra={}){
 const events={},self={registration:{scope:'https://qa.invalid/vocab990/'},addEventListener:(n,fn)=>events[n]=fn,clients:{matchAll:async()=>[],claim:async()=>{}},skipWaiting:async()=>{}};
 const ctx=vm.createContext({self,caches,fetch,crypto:webcrypto,TextDecoder,Request,Response,URL,AbortController,setTimeout:(fn,ms)=>setTimeout(fn,ms===18000?100:ms),clearTimeout,console:{warn(){},error(){}},...extra});
 vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);return {ctx,events,self};
}
test('worker timeout returns 503; pending cache read stays single-flight and late result cannot write',async()=>{
 const g=gate();let opens=0,puts=0,fetches=0;const {ctx,events}=worker({open:()=>{opens++;return g.promise}},()=>{fetches++;throw Error('unexpected network')});
 function request(){let p;events.fetch({request:{method:'GET',mode:'navigate',url:'https://qa.invalid/vocab990/'},respondWith:v=>p=v});return p}
 const first=await request();assert.equal(first.status,503);assert.match(await first.text(),/VOCAB 990 리소스 복구 필요/);assert.equal((await request()).status,503);assert.equal(opens,1);
 g.resolve({match:async()=>null,put:async()=>puts++});await tick();assert.equal(fetches,0);assert.equal(puts,0);assert.equal(vm.runInContext('repairTask',ctx),null)
});
test('late worker activation client enumeration cannot call skipWaiting',async()=>{
 const g=gate(),{self,events}=worker({},()=>{});let skips=0,acks=0,blocked=0;self.clients.matchAll=()=>g.promise;self.skipWaiting=async()=>skips++;
 let pending;events.message({data:{type:'VOCAB990_ACTIVATE_UPDATE'},source:{id:'a',postMessage:m=>{if(m.type==='VOCAB990_UPDATE_ACCEPTED')acks++;else blocked++}},waitUntil:p=>pending=p});
 await pending;assert.equal(blocked,1);g.resolve([{id:'a',url:'https://qa.invalid/vocab990/'}]);await tick();assert.equal(skips,0);assert.equal(acks,0)
});

const bytesFor=req=>{const p=new URL(typeof req==='string'?req:req.url).pathname.split('/').pop()||'index.html';return fs.readFileSync(p)};
const fetchValid=async req=>{const r=new Response(bytesFor(req),{status:200,headers:{'Content-Type':new URL(req.url).pathname.endsWith('.png')?'image/png':'text/plain'}});Object.defineProperty(r,'url',{value:req.url});return r};
const cacheValid=()=>({match:async url=>new Response(bytesFor(url),{headers:{'Content-Type':new URL(url).pathname.endsWith('.png')?'image/png':'text/plain'}})});
function navigate(events){let p;events.fetch({request:{method:'GET',mode:'navigate',url:'https://qa.invalid/vocab990/'},respondWith:v=>p=v});return p}
for(const stage of ['match','body','hash']){
 test('worker late '+stage+' cannot write or publish verified shell',async()=>{
  const g=gate();let puts=0,fetches=0;
  const cache={...cacheValid(),put:async()=>puts++};
  const extra={};if(stage==='match')cache.match=()=>g.promise;
  if(stage==='body')cache.match=async()=>({arrayBuffer:()=>g.promise});
  if(stage==='hash')extra.crypto={subtle:{digest:()=>g.promise}};
  const {events,ctx}=worker({open:async()=>cache},async req=>{fetches++;return fetchValid(req)},extra);
  assert.equal((await navigate(events)).status,503);
  if(stage==='match')g.resolve(new Response(fs.readFileSync('index.html')));
  else if(stage==='body')g.resolve(fs.readFileSync('index.html'));
  else g.resolve(Buffer.from(createHash('sha256').update(fs.readFileSync('index.html')).digest()));
  await tick();assert.equal(puts,0);assert.equal(fetches,0);assert.equal(vm.runInContext('repairTask',ctx),null)
 })
}
test('worker rejected cache read returns protection response, no write',async()=>{let puts=0;const {events}=worker({open:async()=>({match:async()=>{throw Error('injected match error')},put:async()=>puts++})},fetchValid);assert.equal((await navigate(events)).status,503);assert.equal(puts,0)});
test('worker timeout during already-issued cache put cannot undo it but prevents remaining writes',async()=>{
 const g=gate();let puts=0;const cache={match:async()=>null,put:async()=>{puts++;await g.promise}};
 const {events,ctx}=worker({open:async()=>cache},fetchValid);
 const p=navigate(events);await new Promise(r=>setTimeout(r,130));assert.equal((await p).status,503);assert.equal(puts,1);
 g.resolve();await tick();assert.equal(puts,1);assert.equal(vm.runInContext('repairTask',ctx),null)
});
test('install deadline before cache creation cannot install or write later',async()=>{
 const g=gate();let opens=0;const {events}=worker({keys:()=>g.promise,open:async()=>{opens++;return cacheValid()}},fetchValid);
 let p;events.install({waitUntil:v=>p=v});await assert.rejects(p,/timeout/);g.resolve([]);await tick();assert.equal(opens,0)
});
test('activate deadline at old-cache enumeration cannot delete or claim later',async()=>{
 const g=gate();let deletes=0,claims=0;const {events,self}=worker({open:async()=>cacheValid(),keys:()=>g.promise,delete:async()=>deletes++},fetchValid);self.clients.claim=async()=>claims++;
 let p;events.activate({waitUntil:v=>p=v});await assert.rejects(p,/timeout/);g.resolve(['vocab990-v3-1']);await tick();assert.equal(deletes,0);assert.equal(claims,0)
});
