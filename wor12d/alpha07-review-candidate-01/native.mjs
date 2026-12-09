import {connect} from "./native-store.mjs";import {inspect} from "./native-record.mjs";import {createBrowserSampler} from "./native-host.mjs";import {FIXTURES} from "../alpha05-core-01/fixtures.mjs";
const $=x=>document.getElementById(x),slot=new URL(location.href).searchParams.get("slot")==="restored"?"restored":"primary";
let a=null,sampler=null,busy=false,loss=false,problem=null,raw=null;
const valid=()=>sampler?.status().continuous===true;
const options=()=>({testOnly:true,isContinuous:valid});
// The last committed estimate may straddle a due/order/floor boundary at millisecond precision.
// A fresh guarded observation (never replaying the learning command) can refresh the plan.
const transient=new Set(["durable-floor","recall-order-boundary","due-boundary","fsrs-day-boundary","day-boundary","session-clock","attempt-ttl-boundary","reward-window-boundary"]);

function paint(){const v=a?.get(),r=a?.snapshot(),guard=!!r?.safety.guard,pending=!!a?.hasPending(),ready=!!a&&!busy&&!problem&&!guard&&!pending&&slot==="primary";
 $("status").textContent=!a?"기록 없음":guard?"HOLD · 관측 예약 미확정":v.lease&&!v.leaseOwned?"HOLD · 이전 세션 미확정":v.clockStatus==="local-ready"&&valid()&&!loss?"LOCAL READY · UTC 미검증":"HOLD · "+(loss?"연속성 손실":v.reason??"새 관측 필요");
 $("stats").textContent="학습 "+(v?.recalls??0)+" · 시험 Credits "+(v?.credits??0)+" · 감사 "+(v?.seq??0);
 $("create").disabled=!!a||busy||!!problem||slot!=="primary";$("begin").disabled=!ready||!!v?.lease;$("observe").disabled=!ready||!v?.leaseOwned||!valid()||loss;$("observe").textContent=v?.clockStatus==="local-ready"?"시각 확인":"시각 확인 · 학습 계획 갱신";$("retire").disabled=!ready||!v?.leaseOwned;$("retry").disabled=!a||busy||pending||!r?.journal.some(x=>x.receipt);$("reconcile").disabled=!a||busy||!pending;$("backup").disabled=!a||busy||pending;$("file").disabled=!a||busy||pending||slot!=="primary";$("restore").disabled=!a||busy||pending||!raw||slot!=="primary";
 for(const link of document.querySelectorAll("a[href]")){link.inert=busy||pending||!!v?.leaseOwned;}
 const card=FIXTURES.find(x=>x.cardId===(v?.pending?.cardId??v?.plan?.next));$("cue").textContent=card?card.prompt+(v.pending?" · "+card.answer:""):"학습 계획 없음";$("actions").replaceChildren();
 if(ready&&v.leaseOwned&&valid()&&!loss&&v.clockStatus==="local-ready"){const add=(label,i)=>{const el=document.createElement("button");el.textContent=label;el.onclick=()=>run(()=>a.dispatch(i,()=>({capture:sampler.read()}),()=>sampler.read()));$("actions").append(el)};if(!v.session)add("학습 시작",{kind:"start"});else{add("세션 종료",{kind:"end"});if(v.pending){add("시도 취소",{kind:"cancel"});if(card){add("Again",{kind:"grade",cardId:card.cardId,grade:"again"});if(v.pending.unaided)add("Good",{kind:"grade",cardId:card.cardId,grade:"good"});}}else if(card){if(!v.exposed.includes(card.cardId))add("뜻 확인 · "+card.answer,{kind:"expose",cardId:card.cardId});else add("회상 시도",{kind:"prepare",cardId:card.cardId,unaided:true});}}}}
async function drain(){if(!loss||!a||!a.get().leaseOwned||a.hasPending())return;try{await a.retire(()=>sampler.read());sampler.dispose();sampler=null;loss=false;problem=null;$("message").textContent="연속성 손실 저장 · 새 도메인 필요";}catch(e){problem=e;$("message").textContent=e.message+" · 기존 세션 보호 유지";}}
async function run(fn){if(busy)return;busy=true;paint();try{const x=await fn();$("message").textContent=x?.outcome?x.outcome+" · "+(x.reason??""):"확인 완료";if(x?.outcome==="staged"&&a.get().clockStatus!=="local-ready"&&transient.has(a.get().reason)&&valid()&&!loss&&!a.hasPending()){const fresh=await a.clock("observe",()=>sampler.read());$("message").textContent="명령 저장 완료 · 새 시각 관측 "+(fresh.reason??fresh.outcome);}return x;}catch(e){problem=e;$("message").textContent=e.message;}finally{await drain();busy=false;paint();}}
function onLoss(){loss=true;paint();if(!busy)void run(async()=>{});}
async function open(create=false){try{a=await connect(slot,{...options(),create});problem=null}catch(e){if(e.code!=="ABSENT")throw e}}
$("create").onclick=()=>run(()=>open(true));
$("begin").onclick=()=>run(async()=>{sampler?.dispose();sampler=createBrowserSampler(onLoss);loss=!valid();if(loss)throw Error("hidden-page");await a.claim(sampler.status().domain);if(!valid())throw Error("lifecycle-lost");return a.clock("open",()=>sampler.read(),(x,seq)=>confirm("기기 관측값 (UTC 미검증) · 순번 "+seq+" · "+JSON.stringify(x)));});
$("observe").onclick=()=>run(()=>a.clock("observe",()=>sampler.read()));
$("retire").onclick=()=>run(async()=>{sampler.invalidate("explicit-retire");loss=true;});
$("retry").onclick=()=>run(()=>a.retry(a.snapshot().journal.findLast(x=>x.receipt).action.envelope));$("reconcile").onclick=()=>run(async()=>{await a.reconcile();problem=null;});
$("backup").onclick=()=>run(async()=>{const x=await a.backup(),u=URL.createObjectURL(new Blob([x],{type:"application/json"})),el=document.createElement("a");el.href=u;el.download="wor12d-alpha07-native-synthetic.json";el.click();setTimeout(()=>URL.revokeObjectURL(u),10000)});
$("file").onchange=()=>run(async()=>{raw=null;const f=$("file").files[0];if(!f||f.size>4194304)throw Error("backup-size");const x=await f.text();await inspect(x);raw=x;});
$("restore").onclick=()=>run(async()=>{if(!confirm("조회 전용 복원 슬롯에 저장?"))return;const v=await connect("restored",{...options(),restore:raw});v.close();raw=null;});
window.nativeReview=Object.freeze({get:()=>a,host:()=>sampler?.status()??null});await run(()=>open());paint();
