import spec from "../../integration-assets/modules.json" with {type:"json"};
export const CELL=4;
export const MODELS=Object.freeze(Object.fromEntries(spec.models.map(m=>[m.id,Object.freeze({name:m.name,size:Object.freeze([...m.size])})])));
export const initial=()=>({schema:1,revision:0,width:spec.board[0],depth:spec.board[1],buildings:spec.placements.map(([id,x,z])=>({id,model:id,x,z,turn:0}))});
const integer=Number.isSafeInteger;
export function footprint(model,turn){
  if(!Object.hasOwn(MODELS,model)||!integer(turn)||turn<0||turn>3)throw Error("invalid-model-or-turn");
  const [w,d]=MODELS[model].size;return turn%2?[d,w]:[w,d];
}
export function pivot(b){const [w,d]=footprint(b.model,b.turn);return {x:(b.x+w/2)*CELL,y:0,z:(b.z+d/2)*CELL,angle:b.turn*Math.PI/2};}
export function worldCell(x,z,width,depth){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  const a=Math.floor(x/CELL),b=Math.floor(z/CELL);return a>=0&&b>=0&&a<width&&b<depth?{x:a,z:b}:null;
}
export function validate(s){
  if(!s||s.schema!==1||!integer(s.revision)||s.revision<0||!integer(s.width)||!integer(s.depth)||s.width<1||s.depth<1||s.width>32||s.depth>32||!Array.isArray(s.buildings)||s.buildings.length!==6)throw Error("invalid-snapshot");
  const ids=new Set(),cells=new Set();
  for(const b of s.buildings){
    if(!b||typeof b.id!=="string"||!Object.hasOwn(MODELS,b.model)||b.id!==b.model||ids.has(b.id)||!integer(b.x)||!integer(b.z))throw Error("invalid-building");
    ids.add(b.id);const [w,d]=footprint(b.model,b.turn);
    if(b.x<0||b.z<0||b.x+w>s.width||b.z+d>s.depth)throw Error("out-of-bounds");
    for(let x=b.x;x<b.x+w;x++)for(let z=b.z;z<b.z+d;z++){const k=x+","+z;if(cells.has(k))throw Error("occupied");cells.add(k);}
  }return s;
}
function next(s,patch){validate(s);return validate({...s,...patch,revision:s.revision+1});}
export function place(s,id,x,z,turn){
  validate(s);if(!s.buildings.some(b=>b.id===id))throw Error("unknown-id");
  return next(s,{buildings:s.buildings.map(b=>b.id===id?{...b,x,z,turn}:b)});
}
export function resize(s,width,depth){return next(s,{width,depth});}
