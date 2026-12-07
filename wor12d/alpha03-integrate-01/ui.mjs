import {connect,verifyCreation,allowedOrigin} from "./time-store.mjs";
import {inspectBackup} from "./time-record.mjs";
import {FIXTURES} from "../arch-01/src/core-loop/content.mjs";
const $=id=>document.getElementById(id);
export async function mount({clock=null,testOnly=false}={}){
 let adapter=null,creation=null,busy=false,hold=null,slot=new URL(location.href).searchParams.get("slot")==="restored"?"restored":"primary",candidate=null,seq=0;
 const opts={clock,testOnly,onHold:e=>{hold=e;if(e.creation)creation=e.creation;paint();}};
 const message=s=>{$("message").textContent=s;};
 function paint(){
  const v=adapter?.get(),uncertain=!!creation||!!adapter?.hasPending(),ready=!!v&&!hold&&!uncertain&&!busy;
  $("profile").textContent=v?.profile??"wor12d-alpha03-time-synthetic-v1";
  $("storage").textContent=hold?(hold.code??"HOLD"):adapter?"READ_VERIFIED":"NO_RECORD";
  $("time").textContent=v?.time.status==="eligible-time"&&testOnly?"SYNTHETIC_EVIDENCE_ONLY": "TIME_HOLD · "+(v?.time.reason??"no-anchor");
  $("revision").textContent=String(v?.revision??0);$("credits").textContent=String(v?.credits??0);$("recalls").textContent=String(v?.recalls??0);
  $("receipt").textContent=v?.receipt?.command.id??"";
  $("schedule").replaceChildren(...Object.entries(v?.states??{}).map(([id,s])=>{const li=document.createElement("li");li.textContent=(FIXTURES.find(x=>x.cardId===id)?.prompt??id)+" · 시험 일정(ms): "+s.due;return li;}));
  const next=v?.pending?.cardId??v?.plan?.next,card=FIXTURES.find(c=>c.cardId===next);
  $("next").textContent=card?card.prompt:"확인 가능한 신규 학습 없음";
  $("create").disabled=busy||!!adapter||!!hold||!!creation||!testOnly||slot!=="primary"||!allowedOrigin();
  $("recover").disabled=busy||!uncertain;$("retry").disabled=!ready||!v?.receipt;
  $("backup").disabled=!ready;$("restore").disabled=!ready||!testOnly||!candidate;$("file").disabled=!ready||!testOnly;for(const link of document.querySelectorAll("a[href]")){link.inert=uncertain||busy;link.setAttribute("aria-disabled",String(uncertain||busy));}
  $("actions").replaceChildren();
  if(ready&&testOnly&&v.time.status==="eligible-time"){
   const add=(label,intent)=>{const b=document.createElement("button");b.textContent=label;b.onclick=()=>act(intent);$("actions").append(b);};
   if(!v.session)add("시험 학습 시작",{kind:"start"});
   else{add("세션 종료",{kind:"end"});if(v.pending){add("Again",{kind:"grade",cardId:next,grade:"again"});if(v.pending.unaided)add("Good",{kind:"grade",cardId:next,grade:"good"});add("시도 취소",{kind:"cancel"});}else if(card){if(!v.exposed.includes(next))add(card.answer+" 확인",{kind:"expose",cardId:next});else add("회상 시도",{kind:"prepare",cardId:next,unaided:true});}}
  }
 }
 async function run(fn){if(busy)return;busy=true;paint();try{await fn();}catch(e){if(e.code==="TIME_HOLD"||e.code==="REJECT"||e.code==="CONFLICT"){message(e.message);}else{hold=e;if(e.creation)creation=e.creation;message(e.code==="COMMIT_UNCONFIRMED"?"저장 또는 복원 완료 가능 · 원래 결과 확인 전 반복 금지":e.message);}}finally{busy=false;paint();}}
 async function open(create=false){await run(async()=>{try{adapter=await connect(slot,{...opts,create});hold=null;message("기록 확인 완료 · 실제 UTC 아님");}catch(e){if(e.code!=="ABSENT")throw e;message("저장소 없음 또는 삭제 가능 · 자동 생성하지 않음");}});}
 async function act(i){if(!adapter||hold||creation||adapter.hasPending())return;await run(async()=>{const v=await adapter.dispatch(i);message("시험 명령 확인 "+v.receipt.command.id);});}
 $("create").onclick=()=>{if(confirm("새 합성 시험 기록만 생성합니까? 기존 기록 삭제 여부는 판별할 수 없습니다."))void open(true);};
 $("retry").onclick=()=>run(async()=>{const v=await adapter.retryLast();message("원래 명령 확인 · 추가 보상 없음 · "+v.receipt.command.id);});
 $("recover").onclick=()=>run(async()=>{if(creation){const seed=creation,verified=await verifyCreation(seed,opts);if(seed.slot===slot){adapter?.close();adapter=verified;}else verified.close();creation=null;}else await adapter.reconcile();hold=null;message("원래 결과 읽기 전용 확인 완료");});
 $("backup").onclick=()=>run(async()=>{const raw=await adapter.backup(),u=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="wor12d-alpha03-synthetic-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);});
 $("file").onchange=async()=>{const n=++seq;candidate=null;paint();try{const f=$("file").files[0];if(!f||f.size>4*1024*1024)throw Error("backup-size");const raw=await f.text();await inspectBackup(raw);if(n===seq){candidate=raw;message("백업 검증 완료 · 별도 슬롯만");}}catch(e){if(n===seq)message(e.message);}finally{paint();}};
 $("restore").onclick=()=>{if(!candidate||hold||creation||adapter?.hasPending()||!confirm("별도 복원 슬롯에만 저장합니까?"))return;const raw=candidate;candidate=null;void run(async()=>{const a=await connect("restored",{...opts,restore:raw});a.close();message("별도 복원 완료");});};
 let practice=0,revealed=false;function unrecorded(){const c=FIXTURES[practice%FIXTURES.length];$("practice").textContent=c.prompt+(revealed?" · "+c.answer:"");}$("reveal").onclick=()=>{revealed=true;unrecorded();};$("skip").onclick=()=>{practice++;revealed=false;unrecorded();};unrecorded();
 paint();if(allowedOrigin())await open();else{hold=Error("origin-not-allowed");paint();}
 return Object.freeze({get:()=>adapter,paint,act,open});
}
