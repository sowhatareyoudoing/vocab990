import {Capacitor,registerPlugin} from "@capacitor/core";
import {harness} from "../arch-01/tests/fixtures/core-harness.mjs";
const native=registerPlugin("PlatformProof"),h=harness(),status=document.querySelector("#result"),button=document.querySelector("#run"),result=document.querySelector("#native-result"),nativeButton=document.querySelector("#native"),nativeStatus=document.querySelector("#native-status");
const renderStatus=document.querySelector("#render-status"),retry=document.querySelector("#retry-render"),diag=document.querySelector("#render-diagnostics"),host=document.querySelector("#scene");
const show=w=>({width:w.width,depth:w.depth,buildings:w.buildings.map(b=>({id:b.instanceId,model:b.typeId,x:b.x,z:b.z,turn:b.turn}))});
let attempt=0,current=null,view=null;
function setRender(state,text){renderStatus.dataset.state=state;renderStatus.textContent=text;retry.disabled=state!=="failed";}
function note(id,d){if(id!==attempt)return;const lines=diag.textContent.split("\n").filter(Boolean);lines.push(JSON.stringify(d));diag.textContent=lines.slice(-12).join("\n");}
function fail(id,error){
 if(id!==attempt)return;
 note(id,{stage:"failed",detail:String(error).slice(0,1500)});
 attempt++;current?.abort();current=null;const old=view;view=null;queueMicrotask(()=>old?.dispose());
 setRender("failed","3D unavailable: "+String(error)+" · Learning and native probe remain independent");
}
function project(){if(!view)return;const id=attempt;try{view.update(show(h.s.world));if(id===attempt&&!view.health().ready)fail(id,"renderer-not-healthy");}catch(e){fail(id,e.message);}}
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
nativeStatus.textContent=Capacitor.isNativePlatform()?(Capacitor.isPluginAvailable("PlatformProof")?"Native plugin available (not yet tested)":"Native plugin unavailable"):"Native unavailable; no fallback";
nativeButton.onclick=async()=>{
 if(!Capacitor.isNativePlatform()){result.textContent="native unavailable; no fallback";return;}
 nativeButton.disabled=true;nativeStatus.textContent="Native probe running";result.textContent="";
 try{const a=await native.probe();result.textContent=JSON.stringify(a);nativeStatus.textContent="Native probe returned";}
 catch(e){result.textContent="native failure: "+e.message;nativeStatus.textContent="Native probe failed";}
 finally{nativeButton.disabled=false;}
};
status.textContent="Learning ready · synthetic memory only";button.disabled=false;
button.onclick=()=>{
 button.disabled=true;
 try{h.start();for(let i=0;i<10;i++)h.learn();h.commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));status.textContent=JSON.stringify({events:h.s.events.length,credits:h.s.world.credits,buildings:h.s.world.buildings.length,mode:"memory-only"});}
 catch(e){status.textContent="Learning failure: "+e.message;return;}
 // Projection follows domain mutation, never controls its outcome or retries it.
 project();
};
retry.onclick=()=>{if(renderStatus.dataset.state==="failed")void startRender();};
void startRender();
