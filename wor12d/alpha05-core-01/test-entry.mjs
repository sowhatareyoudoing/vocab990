// Explicitly user-selected synthetic scenario. No device wall clock and no external time authority.
import {anchorFromVerified} from "../time-01/time-model.mjs";
import {mount} from "./ui.mjs";
import {allowedOrigin} from "./time-store.mjs";
if(!allowedOrigin())throw Error("test-origin");
const T=1796439600000,DAY=86400000;
let ev={anchor:null,reading:null},domain=null,lo=null,tick=0;
const reading=t=>({domain,scope:"process",tickMs:t,continuous:true});
const ui=await mount({testOnly:true,clock:phase=>{
 if(!domain)return ev;
 if(phase==="capture"||phase==="commit")tick+=100;
 ev={anchor:ev.anchor,reading:reading(tick)};return ev;
}});
function setVirtual(base){
 domain="alpha05-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
 lo=base;tick=100;const r=reading(0);ev={anchor:anchorFromVerified({sourceId:"synthetic-only",challengeId:"nonce-"+domain,domain,scope:"process",receivedTickMs:0,lowerUtcMs:lo,upperUtcMs:lo+2},r,"nonce-"+domain),reading:reading(tick)};
 document.getElementById("virtual-label").textContent="합성 시각(ms) "+lo+" · 실제 UTC 아님";ui.paint();
}
document.getElementById("virtual-resume").onclick=()=>{const s=ui.get()?.snapshot().snapshot;setVirtual(Math.max(T,(s?.lastCommandAtMs??T)+1000,domain?lo+tick+1000:T));};
document.getElementById("virtual-advance").onclick=()=>{const s=ui.get()?.snapshot().snapshot;if(!s||s.session||s.pending||ui.get().hasPending())return;setVirtual(Math.max(T,s.lastCommandAtMs??T,domain?lo+tick:T)+30*DAY);};
window.trial={get:()=>ui.get(),act:ui.act,paint:ui.paint};
