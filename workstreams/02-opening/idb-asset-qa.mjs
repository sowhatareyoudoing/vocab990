// Independent optional media experiment only. No learning database access.
import {ASSETS,assetURL,verify} from './optional-media.mjs';
export const DB='ux02-optional-video-qa-v1',STORE='assets';
const check=s=>{if(s?.aborted)throw Error('aborted')};
const known=a=>{if(!ASSETS.includes(a))throw Error('unknown-asset')};
function open(signal){return new Promise((resolve,reject)=>{
 let settled=false;const req=indexedDB.open(DB,1);
 const finish=(error,db)=>{if(settled){db?.close();return}settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(db)};
 const abort=()=>finish(Error('aborted'));const timer=setTimeout(()=>finish(Error('idb-open-timeout')),1500);
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
 req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error??Error('idb-open'));req.onblocked=()=>finish(Error('idb-blocked'));
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
})}
async function transact(mode,action,signal){
 check(signal);const db=await open(signal);try{check(signal);return await new Promise((resolve,reject)=>{
 const tx=db.transaction(STORE,mode);let req;let done=false;
 const abort=()=>{try{tx.abort()}catch{}finish(Error('aborted'))};
 const timer=setTimeout(()=>{try{tx.abort()}catch{}finish(Error('idb-transaction-timeout'))},1500);
 const finish=error=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(req.result)};
 tx.oncomplete=()=>finish();tx.onerror=()=>finish(tx.error??Error('idb-transaction'));tx.onabort=()=>finish(tx.error??Error('idb-abort'));
 try{req=action(tx.objectStore(STORE))}catch(e){try{tx.abort()}catch{}finish(e)}
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 })}finally{db.close()}
}
const verified=(b,a)=>{if(!(b instanceof ArrayBuffer))throw Error('missing-or-invalid-record');return verify(new Response(b),a)};
export async function readIDB(a,{signal,base=location.href}={}){known(a);const b=await transact('readonly',s=>s.get(assetURL(a,base)),signal);check(signal);const out=await verified(b,a);check(signal);return out}
export async function primeIDB(a,{signal,base=location.href,request=fetch}={}){
 known(a);check(signal);try{const b=await readIDB(a,{signal,base});return {asset:a.id,source:'idb',bytes:b.byteLength}}catch{check(signal)}
 const b=await verify(await request(assetURL(a,base),{signal,cache:'no-store',redirect:'error',credentials:'same-origin'}),a);check(signal);
 await transact('readwrite',s=>s.put(b,assetURL(a,base)),signal);check(signal);
 const saved=await readIDB(a,{signal,base});return {asset:a.id,source:'network',bytes:saved.byteLength}
}
export async function readOptionalIDB(a,{network=false,signal,base=location.href}={}){
 known(a);check(signal);
 try{return await readIDB(a,{signal,base})}catch{check(signal);if(!network)throw Error('optional-idb-unavailable')}
 // No mandatory persistence or storage delay during host-ready. Network is explicit.
 const b=await verify(await fetch(assetURL(a,base),{signal,cache:'no-store',redirect:'error',credentials:'same-origin'}),a);check(signal);return b
}
