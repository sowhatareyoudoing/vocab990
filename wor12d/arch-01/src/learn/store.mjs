import {initial,validate,stage,parseBackup,readback} from "./transaction.mjs";
export const NAME="wor12d-vertical-slice-fsrs-synthetic-v3";
// One IDB record, one readwrite transaction; strict durability hint, not power-loss guarantee.
export async function openStore(name=NAME,{afterPut,clock=Date.now}={}){
 const db=await new Promise((res,rej)=>{const q=indexedDB.open(name,1);let blocked=false;q.onupgradeneeded=()=>q.result.createObjectStore("snapshot");q.onerror=()=>rej(q.error);q.onblocked=()=>{blocked=true;rej(Error("db-blocked"));};q.onsuccess=()=>{if(blocked)q.result.close();else res(q.result);};});
 db.onversionchange=()=>db.close();
 function tx(mode,fn){return new Promise((res,rej)=>{
  const t=mode==="readwrite"?db.transaction("snapshot",mode,{durability:"strict"}):db.transaction("snapshot",mode);
  const o=t.objectStore("snapshot"),q=o.get("state");let result,error;
  t.oncomplete=()=>res(result);t.onabort=()=>rej(error||t.error||Error("aborted"));
  q.onsuccess=()=>{try{
    const old=q.result===undefined?null:validate(q.result);
    const put=s=>{validate(s);o.put(s,"state");afterPut?.(t);};
    result=fn(old,put);
   }catch(e){error=e;t.abort();}};
 });}
 return {close:()=>db.close(),load:()=>tx("readonly",s=>s),init:()=>tx("readwrite",(s,put)=>{if(s)return s;const n=initial();put(n);return n;}),
 execute:(expected,command)=>{const c=structuredClone(command);return tx("readwrite",(s,put)=>{if(!s)throw Error("not-initialized");const r=stage(s,c,expected,clock());if(r.status==="staged")put(r.snapshot);return r;});},
 readback:command=>{const c=structuredClone(command);return tx("readonly",s=>{if(!s)throw Error("not-initialized");return readback(s,c,clock());});},
 restoreEmpty:raw=>{const n=parseBackup(raw);return tx("readwrite",(s,put)=>{if(s!==null)throw Error("restore-target-not-empty");put(n);return n;});}};
}
