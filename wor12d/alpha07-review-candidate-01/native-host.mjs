import {sample} from "../alpha05-local-clock-01/clock.mjs";
export const ORIGIN="http://127.0.0.1:18771",ROUTE="/wor12d-alpha07-review/native.html";
export function allowedOrigin(loc=location,secure=globalThis.isSecureContext){return secure===true&&loc.origin===ORIGIN&&loc.pathname===ROUTE;}
export function makeSampler({wall,mono,newDomain,visible}){
 if([wall,mono,newDomain,visible].some(x=>typeof x!=="function"))throw Error("sampler-config");
 const domain=newDomain();if(typeof domain!=="string"||!/^device-[0-9a-f]{32}$/.test(domain))throw Error("domain");
 let lost=null,high=null,closed=false;
 const invalidate=reason=>{if(!lost)lost=String(reason);};
 const status=()=>Object.freeze({domain,continuous:!lost&&!closed,reason:lost,utcVerified:false,provenance:"device-reported-wall+page-monotonic",high});
 function read(){
  if(closed)return null;
  try{
   if(!visible())invalidate("not-visible");
   const before=Math.floor(mono()),w=wall(),after=Math.floor(mono());
   if(high!==null&&before<high)invalidate("monotonic-regression");
   const x=sample({domain,continuous:!lost,wall:w,before,after});
   if(!x){invalidate("invalid-clock-sample");return null;}
   high=high===null?after:Math.max(high,after);
   return Object.freeze(x);
  }catch{invalidate("clock-read-failed");return null;}
 }
 return Object.freeze({read,status,invalidate,dispose:()=>{closed=true;invalidate("disposed");}});
}
// Browser binding only in the isolated diagnostic route. No timer, automatic sampling,
// or inference of boot identity. A lifecycle loss retires this generation permanently.
export function createBrowserSampler(onLoss=()=>{}){
 if(!allowedOrigin())throw Error("isolated-device-probe-only");
 const s=makeSampler({wall:()=>Date.now(),mono:()=>performance.now(),newDomain:()=>"device-"+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join(""),visible:()=>document.visibilityState==="visible"});
 const entries=[];const invalidate=reason=>{s.invalidate(reason);onLoss(s.status());};
 const listen=(target,name,fn)=>{target.addEventListener(name,fn);entries.push([target,name,fn]);};
 listen(document,"visibilitychange",()=>{if(document.visibilityState!=="visible")invalidate("visibility-hidden");});
 for(const name of ["freeze","resume"])listen(document,name,()=>invalidate("lifecycle-"+name));
 listen(window,"pagehide",()=>invalidate("pagehide"));
 listen(window,"pageshow",e=>{if(e.persisted)invalidate("bfcache-resume");});
 if(document.visibilityState!=="visible")invalidate("initially-hidden");
 return Object.freeze({read:s.read,status:s.status,invalidate,dispose:()=>{for(const [t,n,f] of entries)t.removeEventListener(n,f);s.dispose();}});
}
