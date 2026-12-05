import {initial,validate,stage,parseBackup,readback} from "../core-loop/transaction.mjs";
import {NEW,head,inspect} from "./head.mjs";
export const NAME="wor12d-core-loop-synthetic-v4-guarded";
export async function openStore(name=NAME,{afterPut,clock=Date.now}={}){
 const db=await new Promise((res,rej)=>{const q=indexedDB.open(name,1);let blocked=false;
 q.onupgradeneeded=()=>{q.result.createObjectStore("snapshot");q.result.createObjectStore("guard").add(NEW,"head");};
 q.onerror=()=>rej(q.error);q.onblocked=()=>{blocked=true;rej(Error("db-blocked"));};
 q.onsuccess=()=>{if(blocked)q.result.close();else if(!q.result.objectStoreNames.contains("snapshot")||!q.result.objectStoreNames.contains("guard")){q.result.close();rej(Error("foreign-or-damaged-db"));}else res(q.result);};});
 db.onversionchange=()=>db.close();
 function tx(mode,fn){return new Promise((res,rej)=>{
  const t=db.transaction(["snapshot","guard"],mode,mode==="readwrite"?{durability:"strict"}:undefined),o=t.objectStore("snapshot"),g=t.objectStore("guard");
  const a=o.get("state"),b=o.count("state"),c=g.get("head");let ready=0,result,error;
  t.oncomplete=()=>res(result);t.onabort=()=>rej(error||t.error||Error("aborted"));
  const done=()=>{if(++ready!==3)return;try{
   const old=inspect(c.result,b.result===1,a.result,validate);
   const put=s=>{validate(s);o.put(s,"state");g.put(head(s),"head");afterPut?.(t);};result=fn(old,put);
  }catch(e){error=e;t.abort();}};
  a.onsuccess=b.onsuccess=c.onsuccess=done;
 });}
 return {close:()=>db.close(),load:()=>tx("readonly",s=>s),init:()=>tx("readwrite",(s,put)=>{if(s)return s;const n=initial();put(n);return n;}),
 execute:(expected,command)=>{const c=structuredClone(command);return tx("readwrite",(s,put)=>{if(!s)throw Error("not-initialized");const r=stage(s,c,expected,clock());if(r.status==="staged")put(r.snapshot);return r;});},
 readback:command=>{const c=structuredClone(command);return tx("readonly",s=>{if(!s)throw Error("not-initialized");return readback(s,c,clock());});},
 restoreEmpty:raw=>{const n=parseBackup(raw);return tx("readwrite",(s,put)=>{if(s!==null)throw Error("restore-target-not-empty");put(n);return n;});}};
}
