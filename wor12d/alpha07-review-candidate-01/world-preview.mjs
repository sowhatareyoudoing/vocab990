// Internal visual adapter; never mutates canonical world or issues a command.
import {placement,TERRAIN} from '../world-04/catalog.mjs';
import {EXPANSION} from '../alpha-world/adapter.mjs';
import {appearance} from '../pwa-preview-integrated-01/projection.mjs';
export const V3_PIN=Object.freeze({commit:'c5e13290c025097d68c01f1aff37ba4757b3cd16',logicalId:'std-research-l1',bytes:92860,sha256:'daa4cb23bcb2d3fcd965e704aa29cc04df022b153b3ddfae709bcf606bf5af2e',gitBlobSha:'2220bccbcbe74210fd0069932d73f2cec529f7fe',triangles:1042,materialPrimitives:6,bounds:[[-4,0,-2],[4,4.5,2]]});
const board=w=>({width:w.width,depth:w.depth,buildings:w.buildings,terrain:w.terrain});
export function rotationPreview(w,id,turn){
 const b=w.buildings.find(x=>x.id===id);if(!b)throw Error('no-selection');
 const next={...b,turn},p=placement(next,board(w));next.pivot=p.pivot;
 return {...w,buildings:w.buildings.map(x=>x.id===id?next:x)};
}
export function researchPreview(w,{x=0,z=0,turn=0}={}){
 if(w.buildings.filter(b=>b.type==='research').length!==1)throw Error('research-cap');
 const b={id:'preview-research',type:'research',level:1,x,z,turn,model:'std-research-l1'};
 return {...b,pivot:placement(b,board(w)).pivot};
}
export const fixedBuildPreview=w=>researchPreview(w);
export function researchSites(w,turn){
 const sites=[];
 if(w.buildings.filter(b=>b.type==='research').length!==1)return sites;
 for(let z=0;z<w.depth;z++)for(let x=0;x<w.width;x++){
  try{researchPreview(w,{x,z,turn});sites.push({x,z,turn});}catch{/* Blocked or occupied tiles are not offered. */}
 }
 return sites;
}
export function createPreview(){
 let draft=null;
 return {clear(){draft=null;},get(){return draft;},rotate(v,id){
  if(!v?.world||!id)throw Error('no-selection');
  const b=v.world.buildings.find(b=>b.id===id);if(!b)throw Error('no-selection');
  const turn=((draft?.kind==='rotate'&&draft.id===id&&draft.revision===v.revision?draft.turn:b.turn)+1)%4;
  rotationPreview(v.world,id,turn);draft={kind:'rotate',id,turn,revision:v.revision};return draft;
 },build(v,site){
  const {x,z,turn}=researchPreview(v.world,site);
  draft={kind:'build',site:{x,z,turn},revision:v.revision};return draft;
 },
 expand(v){draft={kind:'expand',revision:v.revision};},
 upgrade(v,id){
  const b=v.world.buildings.find(item=>item.id===id);
  if(!b)throw Error('no-selection');
  const level=b.level+1,model=appearance(b.type,level);
  draft={kind:'upgrade',id,level,model,revision:v.revision};
 },
 view(v,id,ready){
  if(!v?.world)return null;
  if(!ready||(draft&&(draft.revision!==v.revision||(draft.id&&draft.id!==id))))draft=null;
  if(draft?.kind==='rotate')return {world:rotationPreview(v.world,id,draft.turn),draft:null,description:'회전 미리보기 · '+draft.turn*90+'° · 저장하지 않음'};
  if(draft?.kind==='expand')return {world:{...v.world,...EXPANSION,terrain:TERRAIN},draft:null,description:'12 × 12 외곽 지형 미리보기'};
  if(draft?.kind==='build'){
   const {x,z}=draft.site;
   return {world:v.world,draft:researchPreview(v.world,draft.site),description:'연구소 건설 예정 영역 · '+(z+1)+'행 '+(x+1)+'열'};
  }
  if(draft?.kind==='upgrade'){
   const {id,level,model}=draft;
   const buildings=v.world.buildings.map(b=>b.id===id?{...b,level,model}:b);
   return {world:{...v.world,buildings},draft:null,description:'Lv.'+level+' 증설 미리보기'};
  }
  return {world:v.world,draft:null,description:'저장 확인된 기지'};
 }};
}
