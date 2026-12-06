import {Capacitor,registerPlugin} from "@capacitor/core";
import {initial} from "../arch-01/src/integration/domain.mjs";
const $=id=>document.getElementById(id),native=registerPlugin("AlphaDomain"),available=Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable("AlphaDomain");
let world=initial(),snapshot=null,pending=null,lastCommand=null,busy=false,revealed=false,showExposure=false;
const renderStatus=$("render-status"),retry=$("retry-render"),diag=$("render-diagnostics"),host=$("scene");
const status=$("domain-status"),result=$("domain-result");
function controls(){
 const ready=available&&!busy&&snapshot?.status==="ready"&&!pending,p=snapshot?.pending,n=snapshot?.next;
 $("create").disabled=busy||!available||snapshot?.status!=="fresh";
 $("read").disabled=busy||!available;
 $("start").disabled=!ready||!!snapshot?.session;
 $("end").disabled=!ready||!snapshot?.session;
 $("expose").disabled=!ready||!n||!!p||snapshot?.exposed;
 $("prepare").disabled=!ready||!n||!!p||!snapshot?.exposed;
 $("reveal").disabled=!ready||!p;
 $("again").disabled=!ready||!p||!revealed;
 $("good").disabled=!ready||!p||!revealed||!p?.unaided;
 $("cancel").disabled=!ready||!p;
 $("build").disabled=!ready||snapshot?.world?.credits<10||snapshot?.world?.buildings?.filter(b=>b.typeId==="research").length!==1;
 $("retry-command").disabled=busy||!available||(!pending&&!lastCommand);
 $("backup").disabled=!ready;
}
function show(v){
 if(v.partition!=="alpha01-test-only-v1"||!["fresh","ready"].includes(v.status)||v.utc!=="untrusted-no-utc-evidence")throw Error("invalid-native-view");
 snapshot=v;status.dataset.state=v.status;status.textContent=v.status==="fresh"?"새 시험 저장소 없음":"합성 학습 저장소 준비 · Revision "+v.revision;
 result.textContent=JSON.stringify(v);
 if(v.status==="ready"){
  if(v.time!=="synthetic-fixture-v1"||v.head.ordinal!==v.revision)throw Error("invalid-native-head");
  lastCommand=v.latest??null;
  $("metrics").textContent="학습 "+v.events+"회 · "+v.world.credits+" Credits · 건축물 "+v.world.buildings.length+"개";
  $("word").textContent=v.next?.prompt||"";
  $("answer").textContent=(revealed||showExposure)?(v.next?.answer||""):"";
  world={width:v.world.width,depth:v.world.depth,buildings:v.world.buildings.map(b=>({id:b.instanceId,model:b.typeId,x:b.x,z:b.z,turn:b.turn}))};
  project();
 }else{$("metrics").textContent="";$("word").textContent="";$("answer").textContent="";}
}
async function invoke(work){
 if(!available||busy)return;busy=true;controls();
 try{show(await work());}catch(e){snapshot=null;status.dataset.state="hold";status.textContent="저장소 HOLD · "+e.message+" · 초기화 및 대체 저장 금지";result.textContent="";}
 finally{busy=false;controls();}
}
function newID(){return "cmd_"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");}
async function send(){
 if(!pending)return;
 await invoke(async()=>{
  const e=pending,v=await native.execute({intent:JSON.stringify(e)});
  if(v.receipt?.command?.id!==e.id||v.receipt?.head?.ordinal!==e.expectedRevision+1)throw Error("receipt-mismatch");
  pending=null;
  if(e.kind==="expose")showExposure=true;
  if(["prepare","recall","cancel","end"].includes(e.kind)){revealed=false;showExposure=false;}
  return v;
 });
}
function command(kind,data={}){
 if(!snapshot||snapshot.status!=="ready"||busy||pending)return;
 pending={id:newID(),kind,data,expectedRevision:snapshot.revision,expectedBoundary:snapshot.head.boundary};
 void send();
}
$("create").onclick=()=>invoke(()=>native.create());
$("read").onclick=()=>invoke(()=>native.read());
$("start").onclick=()=>command("start");$("end").onclick=()=>command("end");$("cancel").onclick=()=>command("cancel");
$("expose").onclick=()=>command("expose",{cardId:snapshot.next.cardId});
$("prepare").onclick=()=>command("prepare",{cardId:snapshot.next.cardId,unaided:true});
$("reveal").onclick=()=>{if(snapshot?.pending){revealed=true;$("answer").textContent=snapshot.next.answer;controls();}};
for(const grade of ["again","good"])$(grade).onclick=()=>{if(revealed&&snapshot?.pending)command("recall",{cardId:snapshot.pending.cardId,attemptId:snapshot.pending.id,grade});};
$("build").onclick=()=>command("build",{expectedWorldRevision:snapshot.world.worldRevision});
$("retry-command").onclick=()=>{if(pending)void send();else if(lastCommand)void invoke(()=>native.lookup({intent:JSON.stringify(lastCommand)}));};
$("backup").onclick=async()=>{if(!available||busy||!snapshot)return;busy=true;controls();try{const v=await native.backup();$("backup-result").textContent=v.backup;}catch(e){$("backup-result").textContent="HOLD";}finally{busy=false;controls();}};
$("practice").onclick=()=>$("practice-result").textContent="궤도 · 기록 없는 연습";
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
if(available)void invoke(()=>native.read());else{status.dataset.state="hold";status.textContent="Native 저장소 사용 불가 · 기록 금지";controls();}
void startRender();
