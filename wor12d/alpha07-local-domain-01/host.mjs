// PR82 makeSampler reused without changing its diagnostic origin. Internal loopback only.
import {makeSampler} from "../alpha05-device-host-01/host.mjs";
import {allowedOrigin,connect} from "./store.mjs";
export function createHost(){
 if(!allowedOrigin())throw Error("isolated-test-only");
 const s=makeSampler({wall:()=>Date.now(),mono:()=>performance.now(),newDomain:()=>"device-"+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""),visible:()=>document.visibilityState==="visible"});
 const events=[];const on=(target,name,fn)=>{target.addEventListener(name,fn);events.push([target,name,fn]);};
 on(document,"visibilitychange",()=>{if(document.visibilityState!=="visible")s.invalidate("visibility-hidden");});
 for(const name of ["freeze","resume"])on(document,name,()=>s.invalidate("lifecycle-"+name));
 on(window,"pagehide",()=>s.invalidate("pagehide"));on(window,"pageshow",e=>{if(e.persisted)s.invalidate("bfcache-resume");});
 return Object.freeze({read:s.read,status:s.status,dispose:()=>{for(const [t,n,f] of events)t.removeEventListener(n,f);s.dispose();}});
}
// Connection facade: samples only inside the PR79 durable reservation. Never expose a
// free-running recording sampler to the UI. Exact retries remain read-only.
export async function connectHost(slot,options={}){
 const store=await connect(slot,options),host=createHost();
 let busy=false,blocked=false;
 const serial=async fn=>{if(busy||blocked)throw Error("host-hold");busy=true;try{return await fn();}finally{busy=false;}};
 // Once a lifecycle loss is observed, block new commands in this connection.
 // Audit it under a separate reservation before returning, if possible.
 async function after(out){
  if(!host.status().continuous){
   blocked=true;
   try{await store.clock("observe",host.read);}catch{}
   return {...store.get(),outcome:out.outcome,receipt:out.receipt,clockStatus:"hold",plan:null,reason:"host-continuity-lost",committedOutcome:out.outcome};
  }
  return out;
 }
 const get=()=>{const v=store.get();return blocked||!host.status().continuous?{...v,clockStatus:"hold",plan:null,reason:"host-continuity-lost"}:v;};
 return Object.freeze({get,snapshot:store.snapshot,
  open:confirm=>serial(async()=>after(await store.clock("open",host.read,confirm))),
  observe:()=>serial(async()=>after(await store.clock("observe",host.read))),
  dispatch:i=>serial(async()=>{if(!host.status().continuous)throw Error("host-continuity-lost");return after(await store.dispatch(i,()=>({capture:host.read()}),host.read));}),
  // Caller supplies wait callback (e.g. user-facing 10s observation), no background sampling.
  recover:(id,wait,confirm)=>serial(async()=>after(await store.recover(id,async()=>{const first=host.read();await wait();return {first,second:host.read()};},confirm,d=>host.status().continuous&&host.status().domain===d))),
  retry:store.retry,retryRecovery:store.retryRecovery,backup:store.backup,reconcile:async()=>after(await store.reconcile()),
  close:()=>{host.dispose();store.close();}});
}
