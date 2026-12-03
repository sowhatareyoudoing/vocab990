'use strict';
const PrivateOpeningStore=(()=>{
 const database='adr029-private-qa-original-v1',table='verified-media';
 async function open(create){
   if(!isSecureContext||!location.pathname.startsWith('/adr029-private-qa/'))throw Error('isolated QA scope required');
   return new Promise((ok,bad)=>{
     const req=indexedDB.open(database,1);let missing=false;
     req.onupgradeneeded=()=>{if(create)req.result.createObjectStore(table);else{missing=true;req.transaction.abort()}};
     req.onerror=()=>missing?ok(null):bad(req.error);
     req.onsuccess=()=>ok(req.result);
   });
 }
 async function read(key){
   const db=await open(false);if(!db)return null;
   try{return await new Promise((ok,bad)=>{const tx=db.transaction(table),r=tx.objectStore(table).get(key);
     tx.onabort=()=>bad(tx.error);tx.oncomplete=()=>ok(r.result?new Response(r.result,{headers:{'Content-Type':'video/mp4'}}):null);
   })}finally{db.close()}
 }
 async function replace(entries,keys){
   const db=await open(entries.length>0);if(!db)return;
   try{await new Promise((ok,bad)=>{const tx=db.transaction(table,'readwrite'),st=tx.objectStore(table);
     tx.oncomplete=ok;tx.onabort=()=>bad(tx.error||Error('media transaction aborted'));
     for(const key of keys)st.delete(key);
     for(const [key,body] of entries)st.put(body,key);
   })}finally{db.close()}
 }
 return {read,replace};
})();
