import {project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN,footprint} from "../world-04/catalog.mjs";
import {NAMES} from "../pwa-preview-integrated-01/projection.mjs";
import {upgradeOption} from "../alpha02-world-01/upgrade.mjs";
import {createPreview,researchSites} from "./world-preview.mjs";

export function attachWorld(onError,onPanelChange) {
  const get=id=>document.getElementById(id);
  const host=get("scene"), label=get("world-label"), button=get("show-world");
  const tourButton=get("world-tour");
  const facilities=get("facilities"), actions=get("facility-actions"), camera=get("world-camera");
  const result=get("world-result"),colony=get("colony");
  const planner=get("build-plan"), map=get("build-map"), summary=get("build-summary"), confirm=get("build-confirm");
  const tabs=[["home","dashboard"],["study","study"],["world","colony"]];
  const preview=createPreview();
  let renderer, view, selected, perform, worldRevision, busy=false, touring=false;
  let availablePlots,plotRevision;
  function control(parent,text,handler,disabled=false){
    const el=document.createElement("button");
    el.textContent=text;el.disabled=disabled;el.onclick=handler;parent.append(el);return el;
  }
  async function change(intent){
    if(busy||!perform)return;
    busy=true;
    paint();
    try{
      if(await perform(intent)){
        preview.clear();
        result.textContent=intent.kind==="build"?"연구소 건설 완료":"시설 업그레이드 완료";
      }
    }
    catch(error){perform=null;onError(error);}
    finally{busy=false;paint();}
  }
  let drawnWorld;
  let drawnSelection;
  let drawnDraft;
  function sitesFor(turn){
    if(plotRevision!==worldRevision){availablePlots=new Map();plotRevision=worldRevision;}
    if(!availablePlots.has(turn))availablePlots.set(turn,researchSites(view.world,turn));
    return availablePlots.get(turn);
  }
  function placeDraft(site){
    try{
      preview.build(view,site);
      selected=null;
      paint();
    }catch(error){
      summary.textContent="이 부지는 현재 방향으로 배치할 수 없습니다.";
    }
  }
  function paintPlanner(site){
    planner.hidden=!site;
    confirm.replaceChildren();
    if(!site)return;
    const {width,depth,terrain,buildings}=view.world;
    const choices=new Set(sitesFor(site.turn).map(({x,z})=>z*width+x));
    const occupied=new Set();
    for(const b of buildings){
      const [w,d]=footprint(b.type,b.turn);
      for(let z=b.z;z<b.z+d;z++)for(let x=b.x;x<b.x+w;x++)occupied.add(z*width+x);
    }
    const [w,d]=footprint("research",site.turn);
    summary.textContent=(site.z+1)+"행 "+(site.x+1)+"열 · "+site.turn*90+"° · 선택 가능한 부지 "+choices.size+"곳";
    const credits=view.credits;
    control(confirm,credits>=10?"연구소 건설 · 10 Credits":"건설까지 "+(10-credits)+" Credits",
      ()=>change({kind:"build",...site}),!perform||busy||credits<10).className="primary";
    control(confirm,"배치 닫기",()=>{preview.clear();paint()},busy);
    map.style.setProperty("--columns",width);
    const cells=Array.from({length:width*depth},(_,index)=>{
      const x=index%width,z=Math.floor(index/width);
      const cell=document.createElement("button");
      const valid=choices.has(index);
      const anchor=site.x===x&&site.z===z;
      const footprintCell=x>=site.x&&x<site.x+w&&z>=site.z&&z<site.z+d;
      cell.className=footprintCell?"plot-selected":occupied.has(index)?"plot-occupied":terrain[z][x]===null?"plot-blocked":valid?"plot-free":"";
      cell.textContent=anchor?"◆":valid?"·":"";
      cell.disabled=!valid||busy;
      cell.setAttribute("aria-label",(z+1)+"행 "+(x+1)+"열");
      cell.setAttribute("aria-pressed",String(anchor));
      cell.onclick=()=>{
        placeDraft({x,z,turn:site.turn});
        map.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      };
      return cell;
    });
    map.replaceChildren(...cells);
  }
  function paint(){
    const {world,credits}=view;
    const visual=preview.view(view,selected,true);
    const site=preview.get()?.kind==="build"?preview.get().site:null;
    paintPlanner(site);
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
    const defaultPlot=sitesFor(0)[0]??sitesFor(1)[0];
    if(defaultPlot&&!site)control(actions,"연구소 부지 선택",()=>placeDraft(defaultPlot),busy);
    if(building){
      if(renderer)control(actions,"시설 확대",()=>renderer.focusFacility(selected));
      if(renderer)control(actions,"회전 미리보기",()=>{try{preview.rotate(view,selected);paint()}catch{label.textContent="이 위치에서는 현재 방향만 사용할 수 있습니다."}});
      const upgrade=upgradeOption(view,selected,50000);
      if(upgrade.cost!==null){
        if(renderer)control(actions,"증설 미리보기",()=>{preview.upgrade(view,selected);paint()});
        control(actions,"Lv."+(building.level+1)+" 업그레이드 · "+upgrade.cost+" Credits",()=>change({kind:"upgrade",instanceId:selected}),!perform||busy||!upgrade.enabled);
      }
    }
    if(preview.get()&&!site)control(actions,"미리보기 닫기",()=>{preview.clear();paint()});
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
      renderer=await mount(host,(id,cell)=>{
        const draft=preview.get();
        if(draft?.kind==="build"&&cell)placeDraft({...cell,turn:draft.site.turn});
        else select(id);
      },fallback,"models",{managed:true,maxDpr:1.5,antialias:true,manualColony:true});
      if(new URLSearchParams(location.search).get("qa")==="1"){
        host.runProfile=(duration,adaptive=false)=>renderer.profile(duration,undefined,adaptive);
      }
      button.hidden=true;camera.hidden=false;tourButton.hidden=false;paint();
    }catch{fallback()}
    finally{host.classList.remove("loading")}
  };
  get("build-rotate").onclick=()=>{
    const site=preview.get()?.site;
    if(site&&!busy)placeDraft({...site,turn:(site.turn+1)%4});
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
    onPanelChange?.();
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
  function defaultResearchPlot(){return view&&(sitesFor(0)[0]??sitesFor(1)[0]);}
  function canBuildResearch(){return Boolean(perform&&!busy&&view.credits>=10&&defaultResearchPlot());}
  function explore(){
    showPanel("world");
    if(canBuildResearch()){
      placeDraft(defaultResearchPlot());
      planner.scrollIntoView({block:"center",behavior:"instant"});
    }
  }
  return {draw,showPanel,canBuildResearch,explore,lock(){perform=null;if(view)paint();}};
}
