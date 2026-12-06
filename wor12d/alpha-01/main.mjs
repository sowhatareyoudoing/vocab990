import {Capacitor,registerPlugin} from "@capacitor/core";
import {initial} from "../arch-01/src/integration/domain.mjs";
const world=initial(),native=registerPlugin("AlphaPractice"),status=document.querySelector("#store-status"),result=document.querySelector("#store-result"),create=document.querySelector("#create"),read=document.querySelector("#read"),answers=[document.querySelector("#answer0"),document.querySelector("#answer1")],retryCommand=document.querySelector("#retry-command"),word=document.querySelector("#word");
const renderStatus=document.querySelector("#render-status"),retry=document.querySelector("#retry-render"),diag=document.querySelector("#render-diagnostics"),host=document.querySelector("#scene");
let snapshot=null,pending=null,lastCommand=null,busy=false;
function uuid(){const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);}
const available=Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable("AlphaPractice");
function controls(){create.disabled=busy||snapshot?.status!=="fresh"||!available;read.disabled=busy||!available;answers.forEach(b=>b.disabled=busy||snapshot?.status!=="ready"||!!pending||!available);retryCommand.disabled=busy||(!pending&&!lastCommand)||!available;}
function show(v){if(v.partition!=="alpha01a-synthetic-v1"||!["fresh","ready"].includes(v.status)||v.utc!=="untrusted-no-utc-evidence")throw Error("invalid-native-view");snapshot=v;status.dataset.state=v.status;status.textContent=v.status==="fresh"?"새 합성 시험 저장소 없음":"합성 시험 저장소 준비 · 기록 "+v.revision+"회 · 정답 "+v.correct;result.textContent=JSON.stringify(v);word.textContent=v.word||"";answers.forEach((b,i)=>b.textContent=v.choices?.[i]||"");}
async function invoke(work){if(busy||!available)return;busy=true;controls();try{show(await work());}catch(e){snapshot=null;status.dataset.state="hold";status.textContent="저장소 HOLD: "+e.message+" · 초기화하거나 덮어쓰지 않습니다.";result.textContent="";}finally{busy=false;controls();}}
read.onclick=()=>invoke(()=>native.read());
create.onclick=()=>invoke(()=>native.create());
async function send(){if(!pending)return;await invoke(async()=>{const v=await native.record(pending);if(v.receiptSequence!==pending.expectedRevision+1)throw Error("receipt-mismatch");lastCommand=pending;pending=null;return v;});}
answers.forEach((b,answer)=>b.onclick=()=>{if(snapshot?.status!=="ready"||pending||busy)return;pending={commandId:uuid(),expectedRevision:snapshot.revision,answer};void send();});
retryCommand.onclick=()=>{if(!pending)pending=lastCommand;void send();};
document.querySelector("#practice").onclick=()=>document.querySelector("#practice-result").textContent="궤도 · 저장하지 않은 연습";
if(available)void invoke(()=>native.read());else{status.dataset.state="hold";status.textContent="Native 저장소 사용 불가 · 저장 대체 경로 없음";controls();}
let attempt=0,current=null,view=null;
function setRender(state,text){renderStatus.dataset.state=state;renderStatus.textContent=text;retry.disabled=state!=="failed";}
function note(id,d){if(id!==attempt)return;const lines=diag.textContent.split("\n").filter(Boolean);lines.push(JSON.stringify(d));diag.textContent=lines.slice(-12).join("\n");}
function fail(id,error){
 if(id!==attempt)return;
 note(id,{stage:"failed",detail:String(error).slice(0,1500)});
 attempt++;current?.abort();current=null;const old=view;view=null;queueMicrotask(()=>old?.dispose());
 setRender("failed","3D unavailable: "+String(error)+" · 학습·저장소는 독립적입니다");
}
function project(){if(!view)return;const id=attempt;try{view.update(world);if(id===attempt&&!view.health().ready)fail(id,"renderer-not-healthy");}catch(e){fail(id,e.message);}}
async function startRender(){
 const id=++attempt;current?.abort();view?.dispose();view=null;current=new AbortController();const signal=current.signal;diag.textContent="";setRender("loading","3D loading");
 try{
  // Renderer module evaluation and GLB loading are outside the learning/native startup path.
  const {mount}=await import("../arch-01/src/integration/render.mjs");
  if(signal.aborted||id!==attempt)return;
  const candidate=await mount(host,()=>{},e=>fail(id,e),"blender-assets",{managed:true,signal,onDiagnostic:d=>note(id,d),antialias:Capacitor.getPlatform()!=="ios",maxDpr:Capacitor.getPlatform()==="ios"?1:1.5});
  if(id!==attempt||signal.aborted){candidate.dispose();return;}
  view=candidate;project();
  if(id===attempt&&candidate.health().ready&&candidate.health().models===6)setRender("ready","GLB 6/6 · "+Capacitor.getPlatform());
  else if(id===attempt)fail(id,"renderer-first-frame-missing");
 }catch(e){fail(id,e.message);}
}

retry.onclick=()=>{if(renderStatus.dataset.state==="failed")void startRender();};
void startRender();
