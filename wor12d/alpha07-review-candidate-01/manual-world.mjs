import {expansionCost,EXPANSION,project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN,footprint} from "../world-04/catalog.mjs";
import {NAMES} from "../pwa-preview-integrated-01/projection.mjs";
import {upgradeOption} from "../alpha02-world-01/upgrade.mjs";
import {createPreview,researchSites} from "./world-preview.mjs";

const facilityDescriptions={
  command:"기지 운영과 탐사 계획을 조율하는 사령부입니다.",
  research:"수집한 표본을 분석하는 연구 시설입니다.",
  power:"태양광 패널이 기지의 설비에 전력을 공급합니다.",
  bio:"밀폐된 온실에서 식물을 기르는 시설입니다.",
  data:"탐사 관측 자료와 기지 기록을 보관하는 시설입니다.",
  hangar:"탐사 차량을 보관하고 정비하는 시설입니다."
};
const plotDirections={
  ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]
};

export function attachWorld(onError,onPanelChange,allowExpansion=false) {
  const get=id=>document.getElementById(id);
  const host=get("scene"), label=get("world-label"), button=get("show-world");
  const overview=get("colony-overview"), colonyMap=get("colony-map");
  const tourButton=get("world-tour");
  const facilities=get("facilities"), actions=get("facility-actions"), camera=get("world-camera");
  const result=get("world-result"),colony=get("colony");
  const planner=get("build-plan"), map=get("build-map"), summary=get("build-summary"), confirm=get("build-confirm");
  const expansion=get("expansion-plan"), expansionActions=get("expansion-actions"), expansionSummary=get("expansion-summary");
  if(allowExpansion){
    const tiles=TERRAIN.flatMap((row,z)=>row.map((height,x)=>{
      const tile=document.createElement("span");
      if(height!==null)tile.className=x<8&&z<7?"settled":"rim-"+height;
      return tile;
    }));
    get("expansion-map").append(...tiles);
  }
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
        result.textContent={build:"연구소 건설 완료",expand:"12 × 12 외곽 지형 확보",upgrade:"시설 업그레이드 완료"}[intent.kind];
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
  function showExpansion(){
    selected=null;
    preview.expand(view);
    paint();
    expansion.scrollIntoView({block:"nearest"});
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
    map.classList.toggle("wide-map",width>8);
    const cells=Array.from({length:width*depth},(_,index)=>{
      const x=index%width,z=Math.floor(index/width);
      const cell=document.createElement("button");
      const valid=choices.has(index);
      const anchor=site.x===x&&site.z===z;
      const footprintCell=x>=site.x&&x<site.x+w&&z>=site.z&&z<site.z+d;
      cell.className=footprintCell?"plot-selected":occupied.has(index)?"plot-occupied":terrain[z][x]===null?"plot-blocked":valid?"plot-free":"";
      const blocked=terrain[z][x]===null;
      const used=occupied.has(index);
      cell.textContent=anchor?"◆":footprintCell?"":used?"■":blocked?"×":valid?"·":"";
      cell.disabled=!valid||busy;
      cell.tabIndex=anchor?0:-1;
      cell.setAttribute("aria-label",(z+1)+"행 "+(x+1)+"열");
      cell.setAttribute("aria-description",footprintCell?"선택한 배치 영역":used?"시설이 있는 칸":
        blocked?"지형 없음":valid?"배치 가능":"이 방향으로 배치 불가");
      cell.setAttribute("aria-pressed",String(anchor));
      cell.onclick=()=>{
        placeDraft({x,z,turn:site.turn});
        map.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      };
      cell.onkeydown=event=>{
        const direction=plotDirections[event.key];
        if(!Array.isArray(direction)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        event.preventDefault();
        const [dx,dz]=direction;
        for(let nx=x+dx,nz=z+dz;nx>=0&&nx<width&&nz>=0&&nz<depth;nx+=dx,nz+=dz){
          const next=map.children[nz*width+nx];
          if(next.disabled)continue;
          map.querySelector('[tabindex="0"]').tabIndex=-1;
          next.tabIndex=0;
          next.focus();
          break;
        }
      };
      return cell;
    });
    map.replaceChildren(...cells);
  }
  let mappedWorld,mappedDraft;
  function paintOverview(visual){
    if(!overview.open||!view)return;
    const {world,draft,description}=visual;
    const previewState=preview.get();
    const caption=get("colony-map-preview");
    caption.hidden=!previewState;
    caption.textContent=previewState?description:"";
    if(mappedWorld!==view.world||mappedDraft!==previewState){
      mappedWorld=view.world;
      mappedDraft=previewState;
      colonyMap.style.setProperty("--columns",world.width);
      colonyMap.replaceChildren();
      for(const [z,row] of world.terrain.entries()){
        for(const [x,height] of row.entries()){
          if(height===null)continue;
          const tile=document.createElement("span");
          tile.className="colony-tile";
          if(x>=view.world.width||z>=view.world.depth)tile.classList.add("colony-tile-preview");
          tile.style.gridArea=(z+1)+" / "+(x+1);
          tile.style.setProperty("--height",height);
          tile.setAttribute("aria-hidden","true");
          colonyMap.append(tile);
        }
      }
      for(const b of world.buildings){
        const [width,depth]=footprint(b.type,b.turn);
        const pick=control(colonyMap,NAMES[b.type],()=>select(b.id));
        pick.dataset.id=b.id;
        pick.textContent={command:"사령부",data:"데이터",bio:"생태"}[b.type]??NAMES[b.type];
        pick.setAttribute("aria-label",NAMES[b.type]+" · "+(b.z+1)+"행 "+(b.x+1)+"열");
        pick.style.gridArea=(b.z+1)+" / "+(b.x+1)+" / span "+depth+" / span "+width;
      }
      if(draft){
        const [width,depth]=footprint(draft.type,draft.turn);
        const marker=document.createElement("span");
        marker.className="colony-build-preview";
        marker.textContent="배치 예정";
        marker.style.gridArea=(draft.z+1)+" / "+(draft.x+1)+" / span "+depth+" / span "+width;
        colonyMap.append(marker);
      }
    }
    for(const pick of colonyMap.querySelectorAll("button"))pick.setAttribute("aria-pressed",String(pick.dataset.id===selected));
  }
  overview.addEventListener("toggle",()=>{if(view)paintOverview(preview.view(view,selected,true));});
  function paint(){
    const {world,credits}=view;
    const visual=preview.view(view,selected,true);
    paintOverview(visual);
    const expanding=preview.get()?.kind==="expand";
    const site=preview.get()?.kind==="build"?preview.get().site:null;
    paintPlanner(site);
    expansion.hidden=!expanding;
    expansionActions.replaceChildren();
    if(expanding){
      const shortfall=Math.max(0,expansionCost-credits);
      expansionSummary.textContent="8 × 7에서 12 × 12로 확장합니다. 기존 시설은 제자리에 유지됩니다.";
      control(expansionActions,shortfall?"확장까지 "+shortfall+" Credits":"외곽 지형 확보 · "+expansionCost+" Credits",
        ()=>change({kind:"expand"}),!perform||busy||shortfall>0).className="primary";
      control(expansionActions,"지형 미리보기 닫기",()=>{preview.clear();paint();},busy);
    }
    if(renderer&&(drawnWorld!==world || drawnSelection!==selected || drawnDraft!==preview.get())){
      renderer.update(visual.world,selected,visual.draft,Boolean(visual.draft));
      drawnWorld=world;drawnSelection=selected;drawnDraft=preview.get();
    }
    const building=world.buildings.find(b=>b.id===selected);
    const command=world.buildings.find(b=>b.type==="command");
    const researchCount=world.buildings.filter(b=>b.type==="research").length;
    const defaultPlot=sitesFor(0)[0]??sitesFor(1)[0];
    const goals=[
      ["연구소 2기 건설",researchCount+" / 2기","부지로 이동",defaultPlot?()=>{
        placeDraft(defaultPlot);
        map.querySelector('[tabindex="0"]')?.focus();
      }:null],
      ["중앙 사령부 Lv.3", "Lv."+command.level+" / 3","사령부로 이동",()=>{
        select(command.id);
        get("facility-title").focus();
      }]
    ];
    if(allowExpansion){
      const expanded=world.width===EXPANSION.width;
      goals.push(["외곽 지형 확보",expanded?"완료":expansionCost+" Credits","외곽으로 이동",expanded?null:()=>{
        showExpansion();
        get("expansion-title").focus();
      }]);
    }
    const goalList=get("growth-objective-list");
    goalList.replaceChildren(...goals.map(([title,value,action,activate])=>{
      const item=document.createElement("li");
      const label=document.createElement("span"), progress=document.createElement("strong");
      label.textContent=title;progress.textContent=value;
      item.append(label,progress);
      if(activate)control(item,action,activate,busy);
      return item;
    }));
    label.textContent=(preview.get()?visual?.description:null)??(building?NAMES[building.type]+" · Lv."+building.level:world.width+" × "+world.depth+" · "+world.buildings.length+"개 시설")+" · "+credits+" Credits";
    facilities.replaceChildren();
    for(const b of world.buildings){
      const pick=control(facilities,NAMES[b.type]+" "+b.level,()=>{
        select(b.id);
        facilities.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      });
      pick.dataset.model=b.model;pick.setAttribute("aria-pressed",String(selected===b.id));
    }
    actions.replaceChildren();
    if(allowExpansion&&world.width<EXPANSION.width&&!expanding&&!site){
      control(actions,"외곽 지형 살펴보기",showExpansion,busy);
    }
    if(defaultPlot&&!site)control(actions,"연구소 부지 선택",()=>placeDraft(defaultPlot),busy);
    get("facility-detail").hidden=!building;
    if(building){
      get("facility-title").textContent=NAMES[building.type]+" · Lv."+building.level;
      get("facility-description").textContent=facilityDescriptions[building.type]??"";
      const [columns,rows]=footprint(building.type,building.turn);
      get("facility-location").textContent=
        (building.z+1)+"행 "+(building.x+1)+"열 · 가로 "+columns+"칸, 세로 "+rows+"칸 · "+building.turn*90+"°";
      if(renderer)control(actions,"시설 확대",()=>renderer.focusFacility(selected));
      if(renderer)control(actions,"회전 미리보기",()=>{try{preview.rotate(view,selected);paint()}catch{label.textContent="이 위치에서는 현재 방향만 사용할 수 있습니다."}});
      const upgrade=upgradeOption(view,selected,50000);
      const shortfall=upgrade.cost===null?0:Math.max(0,upgrade.cost-credits);
      get("facility-growth").textContent=upgrade.cost===null?"최고 단계에 도달했습니다.":
        "다음 단계 · "+upgrade.cost+" Credits"+(shortfall?" · "+shortfall+" Credits 부족":"");
      if(upgrade.cost!==null){
        if(renderer)control(actions,"증설 미리보기",()=>{preview.upgrade(view,selected);paint()});
        control(actions,"Lv."+(building.level+1)+" 업그레이드 · "+upgrade.cost+" Credits",()=>change({kind:"upgrade",instanceId:selected}),!perform||busy||!upgrade.enabled);
      }
    }
    if(preview.get()&&!site&&!expanding)control(actions,"미리보기 닫기",()=>{preview.clear();paint()});
  }
  function select(id){selected=id;preview.clear();paint()}
  function fallback(){
    const active=document.activeElement;
    const moveFocus=active===button||active===tourButton||camera.contains(active)||host.contains(active);
    renderer=null;drawnWorld=null;host.hidden=true;camera.hidden=true;tourButton.hidden=true;
    button.hidden=false;button.disabled=false;
    const status=get("world-graphics-status");
    status.textContent="3D 표시를 열 수 없어 2D 배치도를 표시합니다.";
    status.hidden=false;
    overview.open=true;
    paint();
    if(moveFocus&&!colony.hidden)overview.querySelector("summary").focus();
  }
  button.onclick=async()=>{
    get("world-graphics-status").hidden=true;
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
    try{await renderer.tour(selected);}catch{/* The view returns to the saved camera after skip or backgrounding. */}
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
      const w=project(snapshot.world,assets,allowExpansion);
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
