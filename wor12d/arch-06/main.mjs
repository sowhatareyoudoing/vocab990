import {Capacitor,registerPlugin} from "@capacitor/core";
import {mount} from "../arch-01/src/integration/render.mjs";
import {harness} from "../arch-01/tests/fixtures/core-harness.mjs";
const native=registerPlugin("PlatformProof"),h=harness(),status=document.querySelector("#result"),button=document.querySelector("#run"),result=document.querySelector("#native-result");
const show=w=>({width:w.width,depth:w.depth,buildings:w.buildings.map(b=>({id:b.instanceId,model:b.typeId,x:b.x,z:b.z,turn:b.turn}))});
document.querySelector("#native").onclick=async()=>{if(!Capacitor.isNativePlatform()){result.textContent="native unavailable; no fallback";return;}try{const a=await native.probe();result.textContent=JSON.stringify(a);}catch(e){result.textContent="native failure: "+e.message;}};

try{
 const view=await mount(document.querySelector("#scene"),()=>{},e=>{status.textContent=e;button.disabled=true;},"blender-assets");
 view.update(show(h.s.world));status.textContent="GLB 6/6 · "+Capacitor.getPlatform()+" · memory only";button.disabled=false;
 button.onclick=()=>{try{h.start();for(let i=0;i<10;i++)h.learn();h.commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));view.update(show(h.s.world));status.textContent=JSON.stringify({events:h.s.events.length,credits:h.s.world.credits,buildings:h.s.world.buildings.length,mode:"memory-only"});button.disabled=true;}catch(e){status.textContent=e.message;}};
}catch(e){status.textContent=e.message;}
