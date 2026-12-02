'use strict';
// IndexedDB request-chain kernel; no asynchronous I/O except IDB requests inside fn.
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const request=r=>new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
async function transaction(db,names,mode,fn,reportDurability=()=>{},timeoutMs=120000){
 let t;if(mode==='readwrite'){try{t=db.transaction(names,mode,{durability:'strict'})}catch(e){if(!(e instanceof TypeError))throw e;t=db.transaction(names,mode)}reportDurability(t.durability??'unsupported')}else t=db.transaction(names,mode);
 let timedOut=false;const timer=setTimeout(()=>{timedOut=true;try{t.abort()}catch{}},timeoutMs);
 const finished=new Promise((ok,bad)=>{t.oncomplete=()=>{clearTimeout(timer);timedOut?bad(Error('unknown commit after timeout')):ok()};t.onabort=()=>{clearTimeout(timer);bad(t.error||Error('transaction aborted'))};t.onerror=()=>{}});
 finished.catch(()=>{});
 const api={get:(s,k)=>request(t.objectStore(s).get(k)),put:(s,v)=>request(t.objectStore(s).put(v)),add:(s,v)=>request(t.objectStore(s).add(v)),del:(s,k)=>request(t.objectStore(s).delete(k)),all:s=>request(t.objectStore(s).getAll()),events:()=>request(t.objectStore('events').index('seq').getAll()),eventCount:()=>request(t.objectStore('events').count()),storeCount:s=>request(t.objectStore(s).count()),eventPage:(after,limit)=>request(t.objectStore('events').index('seq').getAll(IDBKeyRange.lowerBound(after,true),limit)),due:(s,i,at,limit)=>request(t.objectStore(s).index(i).getAll(IDBKeyRange.upperBound(at),limit)),abort:()=>t.abort()};
 try{if(mode==='readwrite')assert(t.durability==='strict','strict durability unavailable');const result=await fn(api);await finished;return result}catch(e){try{t.abort()}catch{}try{await finished}catch{}throw e}
}
module.exports={transaction};
