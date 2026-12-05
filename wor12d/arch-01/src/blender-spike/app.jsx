import {mount} from "../integration/render.mjs";
import {initial,stageCommand} from "../../../world-01/engine.mjs";
import "../slice/slice.css";
async function main(){
const root=document.getElementById("root");root.innerHTML='<main class="slice"><header>WOR12D · Blender development assets / HOLD</header><p role="status">Loading</p><div class="stage" style="height:420px"></div><p id="pick"></p><button id="move">Move research</button><button id="rotate">Rotate research</button><button id="reset">Reset scene</button></main>';
const status=root.querySelector("[role=status]"),pick=root.querySelector("#pick"),host=root.querySelector(".stage");
let s=initial(),selected=null,n=100;
const project=()=>({width:s.width,depth:s.depth,buildings:s.buildings.map(b=>({id:b.instanceId,model:b.typeId,x:b.x,z:b.z,turn:b.turn}))});
const view=await mount(host,(id,cell)=>{selected=id;pick.textContent=id??(cell?cell.x+","+cell.z:"outside");view.update(project(),selected);},e=>{status.textContent=e;},"blender-assets");
const redraw=()=>{view.update(project(),selected);status.textContent="GLB 6/6 · WORLD rev "+s.revision;};
const command=(kind,fields)=>{const commandId="cmd_"+(++n).toString(16).padStart(16,"0");s=stageCommand(s,{commandId,kind,instanceId:"bld_0000000000000003",...fields},s.revision).next;redraw();};
root.querySelector("#move").onclick=()=>command("move",{x:3,z:3});
root.querySelector("#rotate").onclick=()=>command("rotate",{turn:1});
root.querySelector("#reset").onclick=()=>{s=initial();selected=null;redraw();};redraw();

}
main().catch(e=>{document.querySelector('[role=status]').textContent='Error: '+e.message;});
