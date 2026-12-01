/* ADR-007: deterministic failure injection against frozen V3.4.0. PASS = risk reproduced, not product safety PASS. No actual user data. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),{createHash,webcrypto}=require('node:crypto');
const A=require('../data-safety.js');
const digest=async x=>createHash('sha256').update(x,'utf8').digest('hex');
const legacy=JSON.stringify({goal:10,target:990,exam:'',r:{0:{state:'known',due:null}},days:{},session:null,introDone:true,visuals:true});
const gate=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
function fixture(digestImpl=digest){
 const data=new Map([[A.LEGACY,legacy]]),writes=[];
 const store=A.store({storage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)}},locks:{request:async(n,o,f)=>f({name:n})},digest:digestImpl});
 return {data,writes,store};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('REPRO: static shell lacks initial content before blocking external script',()=>{
 const html=fs.readFileSync('index.html','utf8');assert.match(html,/<main id="app"><\/main><nav class="nav" id="nav"><\/nav><script src="\.\/data-safety\.js\?release=/);
 assert.ok(!html.includes('<noscript'));
});
test('REPRO: stop() does not cancel pending initial migration; late digest completion can write',async()=>{
 const g=gate(),f=fixture(()=>g.promise),p=f.store.open();await tick();
 assert.deepEqual(f.writes,[]);assert.equal(f.store.blocked(),true);f.store.stop();g.resolve(await digest(legacy));await p;
 assert.deepEqual(f.writes,[A.KEY]);assert.equal(f.store.blocked(),false);assert.equal(f.data.get(A.LEGACY),legacy);
});
test('REPRO: pending read of existing state can outlive stop() and unblock later without writes',async()=>{
 const old=fixture();await old.store.open();const g=gate(),f=fixture(()=>g.promise);f.data.set(A.KEY,old.data.get(A.KEY));
 const p=f.store.open();await tick();f.store.stop();assert.deepEqual(f.writes,[]);g.resolve(await digest(legacy));await p;
 assert.equal(f.store.blocked(),false);assert.deepEqual(f.writes,[]);assert.equal(f.data.get(A.KEY),old.data.get(A.KEY));
});
function worker(caches,fetch){
 const self={registration:{scope:'https://qa.invalid/vocab990/'},addEventListener(){}};
 const ctx=vm.createContext({self,caches,fetch,crypto:webcrypto,TextDecoder,Request,Response,URL,AbortController,setTimeout,clearTimeout,console:{warn(){},error(){}}});
 vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);return ctx;
}
test('REPRO: unresolved cache open leaves navigation shell verification pending, shares stuck repair',async()=>{
 const g=gate();let opens=0;const ctx=worker({open:()=>{opens++;return g.promise}},()=>{throw Error('unexpected network')});
 const p=vm.runInContext('ensureShell()',ctx),q=vm.runInContext('ensureShell()',ctx);
 let settled=0;for(const pending of [p,q])pending.then(()=>settled++,()=>settled++);await tick();assert.equal(opens,1);assert.equal(settled,0);
 const rejections=Promise.all([assert.rejects(p,/injected cache failure/),assert.rejects(q,/injected cache failure/)]);g.reject(Error('injected cache failure'));await rejections;
 assert.equal(vm.runInContext('repairPromise',ctx),null);
});
test('REPRO: old worker rejects newer online asset when exact cached asset is absent',async()=>{
 let writes=0,fetches=0;
 const ctx=worker({open:async()=>({match:async()=>undefined,put:async()=>writes++})},async req=>{fetches++;const r=new Response('new release bytes',{status:200});Object.defineProperty(r,'url',{value:req.url});return r});
 await assert.rejects(vm.runInContext('ensureShell()',ctx),/Release asset digest mismatch/);
 assert.equal(writes,0);assert.equal(fetches,1);
});
