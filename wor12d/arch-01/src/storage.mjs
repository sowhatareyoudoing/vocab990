import {validate} from "./world.mjs";
// Snapshot port: load() -> validated snapshot or null; commit(expectedRevision,next) -> durable API completion or reject.
// Only a successful absent read returns null. CAS prevents stale writes across tabs.
export const DB_NAME="wor12d-arch01-synthetic-v1";
export function verifyCommit(expected,next,validateSnapshot=validate) {
  validateSnapshot(next);
  if(expected===null ? next.revision!==0 : !Number.isSafeInteger(expected)||expected<0||next.revision!==expected+1) throw Error("revision-invalid");
}
export async function openWeb(name=DB_NAME,validateSnapshot=validate) {
  const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open(name,1);
    let blocked=false;
    r.onupgradeneeded=()=>r.result.createObjectStore("state");
    r.onerror=()=>reject(r.error);
    r.onblocked=()=>{blocked=true;reject(Error("db-blocked"));};
    r.onsuccess=()=>{if(blocked)r.result.close();else resolve(r.result);};
  });
  db.onversionchange=()=>db.close();
  return {
    close:()=>db.close(),
    load:()=>new Promise((resolve,reject)=>{
      const tx=db.transaction("state","readonly"),r=tx.objectStore("state").get("base");
      tx.onabort=()=>reject(tx.error||Error("read-aborted"));
      tx.oncomplete=()=>{try{resolve(r.result===undefined?null:validateSnapshot(r.result));}catch(e){reject(e);}};
    }),
    commit:async(expected,next)=>{
      const value=structuredClone(next);verifyCommit(expected,value,validateSnapshot);
      return new Promise((resolve,reject)=>{
        const tx=db.transaction("state","readwrite",{durability:"strict"}),store=tx.objectStore("state"),r=store.get("base");
        let failure;
        tx.onabort=()=>reject(failure||tx.error||Error("write-aborted"));
        tx.oncomplete=()=>resolve();
        r.onsuccess=()=>{try{
          const current=r.result===undefined?null:validateSnapshot(r.result).revision;
          if(current!==expected) throw Error("revision-conflict");
          store.put(value,"base");
        }catch(e){failure=e;tx.abort();}};
      });
    }
  };
}
