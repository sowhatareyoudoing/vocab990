import pin from './asset-pin.json' with {type:'json'};
import {CELL,initial,placement,footprint as worldFootprint,TERRAIN,colony} from './vendor/world-04/catalog.mjs';
export {CELL};
export const NAMES={command:'중앙 사령부',power:'발전소',data:'데이터 센터',bio:'생태 시설',research:'연구소',hangar:'격납고',fabrication:'제작소'};
export const MODELS=Object.freeze(Object.fromEntries(pin.assets.map(a=>[a.id,{size:a.footprint,bounds:a.bounds,type:a.type,level:a.level}])));
export function appearance(type,level){const key='std-'+type+'-l'+level;if(!Object.hasOwn(MODELS,key))throw Error('appearance');return key;}
export function footprint(model,turn){return worldFootprint(MODELS[model].type,turn);}
export function pivot(b){return {x:b.pivot[0],y:b.pivot[1],z:b.pivot[2],angle:b.turn*Math.PI/2};}
export function worldCell(x,z,w,d){if(!Number.isFinite(x)||!Number.isFinite(z))return null;const a=Math.floor(x/CELL),b=Math.floor(z/CELL);return a>=0&&b>=0&&a<w&&b<d?{x:a,z:b}:null;}
export function projectWorld(s){const terrain=TERRAIN.slice(0,s.depth).map(row=>row.slice(0,s.width));return {width:s.width,depth:s.depth,terrain,buildings:s.buildings.map(b=>({...b,model:appearance(b.type,b.level),pivot:placement(b,{...s,colony:colony(s)}).pivot}))};}
export const initialProjection=()=>projectWorld(initial());
