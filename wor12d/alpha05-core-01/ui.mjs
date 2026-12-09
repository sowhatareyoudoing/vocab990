import {connect,verifyCreation,allowedOrigin} from "./time-store.mjs";
import {inspectBackup} from "./time-record.mjs";
import {FIXTURES} from "./fixtures.mjs";
import {upgradeOption} from "../alpha02-world-01/upgrade.mjs";
import {NAMES} from "../pwa-preview-integrated-01/projection.mjs";
import {footprint} from "../world-01/engine.mjs";
import {createPreview,V3_PACK,fixedBuildPreview} from "../alpha07-world-preview-01/world-preview.mjs";
const $=id=>document.getElementById(id);
export async function mount({clock=null,testOnly=false}={}){
 let selected=null,renderer=null,loading=false,graphicsError=false;
 const artV3=testOnly&&new URLSearchParams(location.search).get("art")==="v3", preview=createPreview();let previewError="";
 $("art-preview").hidden=!artV3;
 let adapter=null,creation=null,busy=false,hold=null,slot=new URL(location.href).searchParams.get("slot")==="restored"?"restored":"primary",candidate=null,seq=0;
 const opts={clock,testOnly,onHold:e=>{hold=e;if(e.creation)creation=e.creation;paint();}};
 const message=s=>{$("message").textContent=s;};
 function worldPaint(v,ready){
  const w=v?.world, eligible=ready&&testOnly&&v?.time.status==="eligible-time"&&v.revision<64;
  $("world-count").textContent=String(w?.buildings.length??0);
  $("world-list").replaceChildren(...(w?.buildings??[]).map(b=>{const el=document.createElement("button");el.textContent=NAMES[b.type]+" Lv."+b.level;el.dataset.id=b.id;el.dataset.model=b.model;el.setAttribute("aria-pressed",String(selected===b.id));el.onclick=()=>{selected=b.id;paint()};return el;}));
  const opt=w?upgradeOption(v,selected):{enabled:false,cost:null};
  let buildOK=false;if(w)try{fixedBuildPreview(w);buildOK=true;}catch{}
  const visual=artV3?preview.view(v,selected,ready):null;
  $("build").disabled=!eligible||v.credits<10||w.buildings.filter(b=>b.type==="research").length!==1||(artV3&&!buildOK);
  $("preview-rotate").disabled=!artV3||!ready||!renderer||!w?.buildings.some(b=>b.id===selected);
  $("preview-build").disabled=!artV3||!ready||!renderer||!buildOK;
  $("preview-clear").disabled=!artV3||!preview.get();
  $("preview-status").textContent=previewError||visual?.description||"저장하지 않는 외관 시험";
  $("zoom-in").disabled=$("zoom-out").disabled=$("orbit-left").disabled=$("orbit-right").disabled=!renderer;
  $("upgrade").disabled=!eligible||!opt.enabled;
  $("upgrade").textContent="시설 업그레이드"+(opt.cost===null?"":" · "+opt.cost+"C");
  $("map").replaceChildren(...(w?.buildings??[]).map(b=>{const el=document.createElement("button"),[x,z]=footprint(b.type,b.turn);el.textContent=NAMES[b.type]+" "+b.level;el.style.gridColumn=(b.x+1)+" / span "+x;el.style.gridRow=(b.z+1)+" / span "+z;el.dataset.id=b.id;el.onclick=()=>{selected=b.id;paint()};return el;}));
  $("show-3d").disabled=loading||!w||!!renderer;
  $("clear-selection").disabled=!w;
  $("reset-camera").disabled=!renderer;
  $("scene").dataset.revision=String(v?.revision??0);
  $("scene").dataset.confirmation=ready?"verified":"last-confirmed";
  if(renderer&&w)try{renderer.update(visual?.world??w,selected,visual?.draft??null,!!visual?.draft);if(!renderer.health().ready)throw Error("renderer-not-ready");}catch(e){renderer.dispose();renderer=null;graphicsError=true;$("graphics").textContent="3D 이용 불가 · 지도 사용 가능";$("show-3d").disabled=false;}
 }
 function paint(){
  const v=adapter?.get(),uncertain=!!creation||!!adapter?.hasPending(),ready=!!v&&!hold&&!uncertain&&!busy;
  $("profile").textContent=v?.profile??"wor12d-alpha05-core-synthetic-v1";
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
  worldPaint(v,ready);
  $("actions").replaceChildren();
  if(ready&&testOnly&&v.time.status==="eligible-time"&&v.revision<64){
   const add=(label,intent)=>{const b=document.createElement("button");b.textContent=label;b.onclick=()=>act(intent);$("actions").append(b);};
   if(!v.session)add("시험 학습 시작",{kind:"start"});
   else{add("세션 종료",{kind:"end"});if(v.pending){$("next").textContent=card.prompt+" · "+card.answer;add("Again",{kind:"grade",cardId:next,grade:"again"});if(v.pending.unaided)add("Good",{kind:"grade",cardId:next,grade:"good"});add("시도 취소",{kind:"cancel"});}else if(card){if(!v.exposed.includes(next))add(card.answer+" 확인",{kind:"expose",cardId:next});else {add("회상 시도",{kind:"prepare",cardId:next,unaided:true});add("모르겠음 · 정답 보기",{kind:"prepare",cardId:next,unaided:false});}}}
  }
 }
 async function run(fn){if(busy)return;busy=true;paint();try{await fn();}catch(e){if(e.code==="TIME_HOLD"||e.code==="REJECT"||e.code==="CONFLICT"){message(e.message);}else{hold=e;if(e.creation)creation=e.creation;message(e.code==="COMMIT_UNCONFIRMED"?"저장 또는 복원 완료 가능 · 원래 결과 확인 전 반복 금지":e.message);}}finally{busy=false;paint();}}
 async function open(create=false){await run(async()=>{try{adapter=await connect(slot,{...opts,create});hold=null;message("기록 확인 완료 · 실제 UTC 아님");}catch(e){if(e.code!=="ABSENT")throw e;message("저장소 없음 또는 삭제 가능 · 자동 생성하지 않음");}});}
 async function act(i){if(!adapter||hold||creation||adapter.hasPending())return;preview.clear();previewError="";await run(async()=>{const v=await adapter.dispatch(i);message("시험 명령 확인 "+v.receipt.command.id);});}
 $("build").onclick=()=>act({kind:"build"});
 $("upgrade").onclick=()=>{if(selected)void act({kind:"upgrade",instanceId:selected});};
 $("clear-selection").onclick=()=>{selected=null;preview.clear();previewError="";paint();};
 $("preview-rotate").onclick=()=>{try{preview.rotate(adapter.get(),selected);previewError="";}catch(e){previewError="회전 불가 · "+e.message;}paint();};
 $("preview-build").onclick=()=>{try{preview.build(adapter.get());previewError="";}catch(e){previewError="배치 불가 · "+e.message;}paint();};
 $("preview-clear").onclick=()=>{preview.clear();previewError="";paint();};
 $("zoom-in").onclick=()=>renderer?.zoomBy(1.18);$("zoom-out").onclick=()=>renderer?.zoomBy(1/1.18);
 $("orbit-left").onclick=()=>renderer?.rotateBy(-Math.PI/8);$("orbit-right").onclick=()=>renderer?.rotateBy(Math.PI/8);
 $("reset-camera").onclick=()=>{renderer?.resetCamera();};
 $("show-3d").onclick=async()=>{if(loading||renderer||!adapter)return;loading=true;graphicsError=false;$("graphics").textContent="3D 로딩";paint();try{const {mount}=await import("../pwa-preview-integrated-01/renderer.mjs");const candidate=await mount($("scene"),id=>{selected=id;paint()},()=>{graphicsError=true;renderer?.dispose();renderer=null;$("graphics").textContent="3D 이용 불가 · 지도 사용 가능";paint()},artV3?V3_PACK:"models",{managed:true,antialias:artV3,maxDpr:artV3?2:1,fixedComparison:testOnly&&new URLSearchParams(location.search).get("qa")==="1",onDiagnostic:d=>{$("graphics").dataset.diagnostic=d.stage+": "+d.detail;}});if(graphicsError){candidate.dispose();return;}renderer=candidate;$("graphics").textContent="GLB "+renderer.health().models+"/19"+(artV3?" · V3 연구소 시험":"");}catch(e){graphicsError=true;$("graphics").textContent="3D 이용 불가 · 지도 사용 가능";}finally{loading=false;paint();}};
 $("create").onclick=()=>{if(confirm("새 합성 시험 기록만 생성합니까? 기존 기록 삭제 여부는 판별할 수 없습니다."))void open(true);};
 $("retry").onclick=()=>run(async()=>{const v=await adapter.retryLast();message("원래 명령 확인 · 추가 보상 없음 · "+v.receipt.command.id);});
 $("recover").onclick=()=>run(async()=>{if(creation){const seed=creation,verified=await verifyCreation(seed,opts);if(seed.slot===slot){adapter?.close();adapter=verified;}else verified.close();creation=null;}else await adapter.reconcile();hold=null;message("원래 결과 읽기 전용 확인 완료");});
 $("backup").onclick=()=>run(async()=>{const raw=await adapter.backup(),u=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="wor12d-alpha05-synthetic-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);});
 $("file").onchange=async()=>{const n=++seq;candidate=null;paint();try{const f=$("file").files[0];if(!f||f.size>4*1024*1024)throw Error("backup-size");const raw=await f.text();await inspectBackup(raw);if(n===seq){candidate=raw;message("백업 검증 완료 · 별도 슬롯만");}}catch(e){if(n===seq)message(e.message);}finally{paint();}};
 $("restore").onclick=()=>{if(!candidate||hold||creation||adapter?.hasPending()||!confirm("별도 복원 슬롯에만 저장합니까?"))return;const raw=candidate;candidate=null;void run(async()=>{const a=await connect("restored",{...opts,restore:raw});a.close();message("별도 복원 완료");});};
 let practice=0,revealed=false;function unrecorded(){const c=FIXTURES[practice%FIXTURES.length];$("practice").textContent=c.prompt+(revealed?" · "+c.answer:"");}$("reveal").onclick=()=>{revealed=true;unrecorded();};$("skip").onclick=()=>{practice++;revealed=false;unrecorded();};unrecorded();
 paint();if(allowedOrigin())await open();else{hold=Error("origin-not-allowed");paint();}
 return Object.freeze({get:()=>adapter,paint,act,open});
}
