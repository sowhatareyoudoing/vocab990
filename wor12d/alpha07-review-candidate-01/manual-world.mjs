import {project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";
import {NAMES} from "../pwa-preview-integrated-01/projection.mjs";
import {upgradeOption} from "../alpha02-world-01/upgrade.mjs";
import {createPreview,fixedBuildPreview} from "./world-preview.mjs";

export function attachWorld(onError) {
  const get=id=>document.getElementById(id);
  const host=get("scene"), label=get("world-label"), button=get("show-world");
  const tourButton=get("world-tour");
  const facilities=get("facilities"), actions=get("facility-actions"), camera=get("world-camera");
  const result=get("world-result"),colony=get("colony");
  const tabs=[["home","dashboard"],["study","study"],["world","colony"]];
  const preview=createPreview();
  let renderer, view, selected, perform, worldRevision, busy=false, touring=false;
  function control(parent,text,handler,disabled=false){
    const el=document.createElement("button");
    el.textContent=text;el.disabled=disabled;el.onclick=handler;parent.append(el);return el;
  }
  async function change(intent){
    busy=true;
    paint();
    try{
      await perform(intent);preview.clear();
      result.textContent=intent.kind==="build"?"연구소 건설 완료":"시설 업그레이드 완료";
    }
    catch(error){perform=null;onError(error);}
    finally{busy=false;paint();}
  }
  let drawnWorld;
  let drawnSelection;
  let drawnDraft;
  function paint(){
    const {world,credits}=view;
    const visual=preview.view(view,selected,true);
    if(renderer&&(drawnWorld!==world || drawnSelection!==selected || drawnDraft!==preview.get())){
      renderer.update(visual.world,selected,visual.draft,Boolean(visual.draft));
      drawnWorld=world;drawnSelection=selected;drawnDraft=preview.get();
    }
    const building=world.buildings.find(b=>b.id===selected);
    label.textContent=(preview.get()?visual?.description:null)??(building?NAMES[building.type]+" · Lv."+building.level:world.buildings.length+"개 시설")+" · "+credits+" Credits";
    facilities.replaceChildren();
    for(const b of world.buildings){
      const pick=control(facilities,NAMES[b.type]+" "+b.level,()=>select(b.id));
      pick.dataset.model=b.model;pick.setAttribute("aria-pressed",String(selected===b.id));
    }
    actions.replaceChildren();
    let canPlace=false;
    try{fixedBuildPreview(world);canPlace=true}catch{}
    if(canPlace){
      if(renderer)control(actions,"연구소 배치 미리보기",()=>{preview.build(view,selected);paint()});
      control(actions,credits>=10?"연구소 건설 · 10 Credits":"연구소 건설까지 "+(10-credits)+" Credits",()=>change({kind:"build"}),!perform||busy||credits<10);
    }
    if(building){
      if(renderer)control(actions,"시설 확대",()=>renderer.focusFacility(selected));
      if(renderer)control(actions,"회전 미리보기",()=>{try{preview.rotate(view,selected);paint()}catch{label.textContent="이 위치에서는 현재 방향만 사용할 수 있습니다."}});
      const upgrade=upgradeOption(view,selected,50000);
      if(upgrade.cost!==null){
        if(renderer)control(actions,"증설 미리보기",()=>{preview.upgrade(view,selected);paint()});
        control(actions,"Lv."+(building.level+1)+" 업그레이드 · "+upgrade.cost+" Credits",()=>change({kind:"upgrade",instanceId:selected}),!perform||busy||!upgrade.enabled);
      }
    }
    if(preview.get())control(actions,"미리보기 닫기",()=>{preview.clear();paint()});
  }
  function select(id){selected=id;preview.clear();paint()}
  function fallback(){
    renderer=null;drawnWorld=null;host.hidden=true;camera.hidden=true;tourButton.hidden=true;
    button.hidden=false;button.disabled=false;
    label.textContent="3D 표시가 중단되었습니다. 시설 목록에서 계속 탐색할 수 있습니다.";
  }
  button.onclick=async()=>{
    button.disabled=true;host.hidden=false;host.classList.add("loading");
    try{
      const {mount}=await import("./renderer.mjs");
      renderer=await mount(host,select,fallback,"models",{managed:true,maxDpr:1.5,antialias:true,manualColony:true});
      if(new URLSearchParams(location.search).get("qa")==="1"){
        host.runProfile=(duration,adaptive=false)=>renderer.profile(duration,undefined,adaptive);
      }
      button.hidden=true;camera.hidden=false;tourButton.hidden=false;paint();
    }catch{fallback()}
    finally{host.classList.remove("loading")}
  };
  get("world-left").onclick=()=>renderer?.rotateBy(-Math.PI/4);
  get("world-right").onclick=()=>renderer?.rotateBy(Math.PI/4);
  get("world-reset").onclick=()=>renderer?.resetCamera();
  get("world-zoom-in").onclick=()=>renderer?.zoomBy(1.2);
  get("world-zoom-out").onclick=()=>renderer?.zoomBy(1/1.2);
  tourButton.onclick=async()=>{
    if(touring){renderer?.stopTour();return;}
    if(!renderer)return;
    touring=true;tourButton.textContent="둘러보기 건너뛰기";
    for(const control of camera.querySelectorAll("button"))control.disabled=true;
    try{await renderer.tour();}catch{/* The view returns to the saved camera after skip or backgrounding. */}
    finally{
      touring=false;tourButton.textContent="기지 둘러보기";
      for(const control of camera.querySelectorAll("button"))control.disabled=false;
    }
  };
  function showPanel(panel){
    if(panel!=="world"&&touring)renderer?.stopTour();
    for(const [name,id] of tabs){
      const current=name===panel;
      get(id).hidden=!current;
      get("tab-"+name).setAttribute("aria-pressed",String(current));
    }
    window.scrollTo({top:0,behavior:"instant"});
  }
  for(const [name] of tabs)get("tab-"+name).onclick=()=>showPanel(name);
  function draw(snapshot,command){
    perform=command;
    if(worldRevision!==snapshot.world.revision){
      const w=project(snapshot.world,assets);
      worldRevision=snapshot.world.revision;
      view={credits:w.credits,time:{status:"eligible-time"},world:{
        width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),
        buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))
      }};
    }
    view.revision=snapshot.revision;
    get("product-nav").hidden=false;paint();
  }
  return {draw,showPanel,lock(){perform=null;if(view)paint();}};
}
