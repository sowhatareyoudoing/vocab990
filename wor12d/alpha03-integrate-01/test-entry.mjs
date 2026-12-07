// This entry is built only for local owner CI. Never included in the normal or lexicon build.
import {anchorFromVerified} from "../time-01/time-model.mjs";
import {mount} from "./ui.mjs";
import {allowedOrigin} from "./time-store.mjs";
if(!allowedOrigin())throw Error("test-origin");
const T=1796439600000;
const reading=(tickMs,domain="page-A",continuous=true)=>({domain,scope:"process",tickMs,continuous});
const anchor=(lo=T,domain="page-A")=>{const x=reading(0,domain);return anchorFromVerified({sourceId:"synthetic-only",challengeId:"nonce-"+domain,domain,scope:"process",receivedTickMs:0,lowerUtcMs:lo,upperUtcMs:lo+2},x,"nonce-"+domain);};
let ev={anchor:null,reading:null},commit=null;
const ui=await mount({testOnly:true,clock:phase=>{if(phase==="commit"&&commit){ev=commit;commit=null;}return ev;}});
window.trial={reading,anchor,set:(a,r,c=null)=>{ev={anchor:a,reading:r};commit=c;ui.paint();},get:()=>ui.get(),act:ui.act,open:ui.open,paint:ui.paint};
