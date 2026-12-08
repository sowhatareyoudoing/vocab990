import {connect,verifyCreation,allowedOrigin} from "./store.mjs";
import {inspectBackup} from "./record.mjs";
import {FIXTURES} from "../alpha05-core-01/fixtures.mjs";
if(!allowedOrigin())throw Error("local-only");
const $=x=>document.getElementById(x),slot=new URL(location.href).searchParams.get("slot")==="restored"?"restored":"primary";
let a=null,busy=false,hold=null,creation=null,candidate=null,queued=null,reads=0,domain="page-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,"0")).join(""),base=1796439600000,tick=0,offset=0;
const source=phase=>{reads++;return queued?.[phase]??null};
const opts={testOnly:true,source,onHold:e=>{hold=e;paint()}};
function paint(){
 const v=a?.get(),r=a?.snapshot();$("status").textContent=hold?.code??(a?"READ_VERIFIED":"NO_RECORD");$("seq").textContent=String(v?.seq??0);$("revision").textContent=String(v?.revision??0);$("credits").textContent=String(v?.credits??0);$("clock").textContent=v?.clockStatus==="local-ready"?"LOCAL_READY · UTC 미검증":"HOLD · "+(v?.reason??"no-record");$("latch").textContent=r?.clock.latch??"none";
 const ready=!!a&&!busy&&!hold&&!creation&&!a.hasPending();$("create").disabled=!!a||busy||!!hold||slot!=="primary";$("retry").disabled=!ready||!v?.receipt;$("recover").disabled=busy||!(creation||a?.hasPending());$("refresh").disabled=!a||busy||!!hold;$("backup").disabled=!ready;$("file").disabled=!ready;$("restore").disabled=!ready||!candidate;for(const k of ["open","observe","recheck","advance","jump","correct"])$(k).disabled=!ready;
 for(const link of document.querySelectorAll("a[href]")){const blocked=busy||!!creation||!!a?.hasPending()||!!hold;link.inert=blocked;link.setAttribute("aria-disabled",String(blocked));}
 $("actions").replaceChildren();const c=FIXTURES.find(x=>x.cardId===(v?.pending?.cardId??v?.plan?.next));$("card").textContent=c?c.prompt+(v.pending?" · "+c.answer:""):"학습 계획 없음";
 if(ready&&v.clockStatus==="local-ready"){const add=(label,i)=>{const el=document.createElement("button");el.textContent=label;el.onclick=()=>run(()=>dispatch(i));$("actions").append(el);};if(!v.session)add("학습 시작",{kind:"start"});else{add("세션 종료",{kind:"end"});if(v.pending){add("시도 취소",{kind:"cancel"});if(c){add("Again",{kind:"grade",cardId:c.cardId,grade:"again"});if(v.pending.unaided)add("Good",{kind:"grade",cardId:c.cardId,grade:"good"});}}else if(c){if(!v.exposed.includes(c.cardId))add(c.answer+" 확인",{kind:"expose",cardId:c.cardId});else add("회상 시도",{kind:"prepare",cardId:c.cardId,unaided:true});}}}
}
async function run(fn){if(busy)return;busy=true;paint();try{const out=await fn();$("message").textContent=out?.outcome?out.outcome+" "+(out.outcomeReason??""): "확인 완료";return out;}catch(e){if(e.creation)creation=e.creation;if(!["REJECT","CONFLICT","ABSENT"].includes(e.code))hold=e;$("message").textContent=e.message;}finally{busy=false;paint();}}
async function openStore(create=false){try{a=await connect(slot,{...opts,create});}catch(e){if(e.code!=="ABSENT")throw e;}}
function reading(t=tick){return {domain,continuous:true,wall:base+t+offset,before:t,after:t};}
async function clockOp(kind,s,confirm=false,seq=a.snapshot().journal.length){return a.clock(kind,s,seq,confirm);}
async function dispatch(i){tick+=100;queued={capture:reading(),commit:reading(tick+20)};tick+=20;try{return await a.dispatch(i);}finally{queued=null;}}
$("create").onclick=()=>run(()=>openStore(true));
$("open").onclick=()=>run(async()=>{const r=a.snapshot();if(!r.clock.domains.includes(domain)){base=r.clock.last? r.clock.last.wall+3600000:1796439600000;tick=0;offset=0;}const s=reading();const seq=r.journal.length;return clockOp("open",s,confirm("합성 시각 및 순번 "+seq+" 확인: "+JSON.stringify(s)),seq);});
$("observe").onclick=()=>run(()=>{tick+=100;return clockOp("observe",reading());});
$("advance").onclick=()=>run(()=>{tick+=600000;return clockOp("observe",reading());});
$("jump").onclick=()=>run(()=>{tick+=100;offset+=86400000;return clockOp("observe",reading());});
$("correct").onclick=()=>run(()=>{tick+=100;offset=0;return clockOp("observe",reading());});
$("recheck").onclick=()=>run(()=>{tick+=100;const s=reading(),seq=a.snapshot().journal.length;return clockOp("recheck",s,confirm("동일 도메인 수정 시각 및 순번 "+seq+" 확인: "+JSON.stringify(s)),seq);});
$("retry").onclick=()=>run(()=>a.retryLast());$("refresh").onclick=()=>run(()=>a.refresh());
$("recover").onclick=()=>run(async()=>{if(creation){const s=creation,v=await verifyCreation(s,opts);if(s.slot===slot){a?.close();a=v;}else v.close();creation=null;}else await a.reconcile();hold=null;});
$("backup").onclick=()=>run(async()=>{const raw=await a.backup(),u=URL.createObjectURL(new Blob([raw],{type:"application/json"})),el=document.createElement("a");el.href=u;el.download="wor12d-local-synthetic.json";el.click();setTimeout(()=>URL.revokeObjectURL(u),10000);});
$("file").onchange=()=>run(async()=>{candidate=null;const f=$("file").files[0];if(!f||f.size>4*1024*1024)throw Object.assign(Error("backup-size"),{code:"REJECT"});const raw=await f.text();try{await inspectBackup(raw);}catch(e){throw Object.assign(e,{code:"REJECT"});}candidate=raw;});
$("restore").onclick=()=>{if(!candidate||busy||hold||creation||a?.hasPending()||!confirm("검증된 합성 백업을 별도 복원 슬롯에만 저장합니까?"))return;return run(async()=>{const raw=candidate;candidate=null;const v=await connect("restored",{...opts,restore:raw});v.close();});};
// Internal CI driver accepts only injected samples, never OS wall/monotonic time.
window.trial=Object.freeze({get:()=>a,reads:()=>reads,clock:(kind,s,seq,confirm=false)=>run(()=>clockOp(kind,s,confirm,seq)),command:(i,c,m)=>run(async()=>{queued={capture:c,commit:m};try{return await a.dispatch(i);}finally{queued=null;}}),execute:(e,c,m)=>run(async()=>{queued={capture:c,commit:m};try{return await a.execute(e);}finally{queued=null;}})});
await run(()=>openStore());paint();
