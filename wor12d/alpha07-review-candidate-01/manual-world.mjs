import {project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";
import {NAMES} from "../pwa-preview-integrated-01/projection.mjs";
export function attachWorld() {
  const host = document.querySelector("#scene"), label = document.querySelector("#world-label");
  const button = document.querySelector("#show-world");
  let renderer, world, selected;
  const paint = () => {
    renderer?.update(world,selected);
    const building = world?.buildings.find(b=>b.id===selected);
    label.textContent = building ? NAMES[building.type]+" · Lv."+building.level : "시설 "+world.buildings.length+"개";
  };
  button.onclick = async () => {
    button.disabled = true;
    try {
      const {mount} = await import("./renderer.mjs");
      renderer = await mount(host,id=>{selected=id;paint()},()=>{renderer=null;label.textContent="3D 표시 중단";button.disabled=false},"models",{managed:true,maxDpr:1.5,antialias:true});
      paint();
      button.hidden = true;
    } catch { label.textContent="3D를 열 수 없습니다. 학습과 저장은 계속 사용할 수 있습니다."; button.disabled=false; }
  };
  return snapshot => {
    const w=project(snapshot.world,assets);
    world={width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),
      buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))};
    document.querySelector("#colony").hidden=false;
    paint();
  };
}
