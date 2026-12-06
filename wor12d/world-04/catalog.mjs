// WORLD-04 inactive release rules / completed-state reference, not runtime.
import {TYPES,START,TASKS,xpAt} from '../world-03/model.mjs';
export const VERSION='world04-launch-v1-HOLD', CELL=4, STEP=.5, MAX_RISE=2;
const labels={command:'Command Center',power:'Power Station',data:'Data Center',bio:'Bio Center',research:'Research Lab',hangar:'Hangar',fabrication:'Fabrication Complex'};
export const CATALOG=Object.fromEntries(Object.keys(labels).map(type=>{const [w,d]=TYPES[type],fab=type==='fabrication',area=w*d;return [type,{name:labels[type],w,d,levelCap:fab?1:3,maxCount:type==='command'||fab?1:2,build:fab?{level:6,cost:45,minutes:2}:{level:6,cost:5*area,minutes:2},upgrades:fab?[]:[{to:2,level:3,cost:5*area,minutes:5},{to:3,level:7,cost:10*area,minutes:10}]}];}));
export const REQUIRED=['command2','power2','expand12','fab1'];
export const TERRAIN=Array.from({length:12},(_,z)=>Array.from({length:12},(_,x)=>{
 if(x<8&&z<7)return 0;
 if((z===11&&(x===0||x===1||x===10||x===11))||(x===0&&z>=7)||(x===11&&z>=7))return null;
 return Math.floor((x+z)/4)%3;
}));
export const PAD={x:1,z:8,w:3,d:3};
const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
const integer=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0);
const tile=(x,z)=>x+','+z;
export function footprint(type,turn){const c=CATALOG[type];fail(Object.hasOwn(CATALOG,type)&&integer(turn)&&turn<4,'type-or-turn');return turn%2?[c.d,c.w]:[c.w,c.d];}
function cells(b){const [w,d]=footprint(b.type,b.turn);fail(integer(b.x)&&integer(b.z),'coordinate');return Array.from({length:w*d},(_,i)=>[b.x+i%w,b.z+Math.floor(i/w)]);}
const padCells=new Set(Array.from({length:9},(_,i)=>tile(PAD.x+i%3,PAD.z+Math.floor(i/3))));
export function placement(b,{width,depth,buildings=[],reservations=[],colony=false,terrain=TERRAIN}){
 fail((width===8&&depth===7)||(width===12&&depth===12),'board');
 const occupied=new Set();for(const v of buildings)if(v.id!==b.id)for(const [x,z] of cells(v))occupied.add(tile(x,z));
 // A pending reservation is never self-excluded; it also locks its target ID.
 for(const v of reservations){fail(v.id!==b.id,'target-reserved');for(const [x,z] of cells(v))occupied.add(tile(x,z));}
 const heights=[];for(const [x,z] of cells(b)){fail(x<width&&z<depth,'bounds');const h=terrain[z]?.[x];fail(Number.isSafeInteger(h),'terrain-blocked');fail(!occupied.has(tile(x,z)),'occupied');fail(colony||b.type==='fabrication'||!padCells.has(tile(x,z)),'reserved-pad');heights.push(h);}
 const min=Math.min(...heights),max=Math.max(...heights);fail(max-min<=MAX_RISE,'foundation-rise');
 const [w,d]=footprint(b.type,b.turn);return {height:max*STEP,pivot:[CELL*(b.x+w/2),max*STEP,CELL*(b.z+d/2)],cells:heights.length};
}
export function initial(){return {width:8,depth:7,buildings:[START[0],START[1],START[4],START[2],START[3],START[5]].map(([type,x,z],i)=>({id:'bld_'+(i+1).toString(16).padStart(16,'0'),type,x,z,turn:0,level:1})),done:[],spent:0};}
export const colony=s=>REQUIRED.every(k=>s.done.includes(k));
const count=(s,type)=>s.buildings.filter(x=>x.type===type).length;
const levelOf=(s,type)=>Math.max(0,...s.buildings.filter(x=>x.type===type).map(x=>x.level));
export function quote(s,a,xp){fail(integer(xp),'xp');const unlocked=l=>fail(xp>=xpAt(l),'xp-locked');const has=colony(s);
 if(a.kind==='expand'){fail(s.width===8&&s.depth===7,'already-expanded');unlocked(6);return {cost:88,minutes:10};}
 const b=s.buildings.find(b=>b.id===a.id);
 if(a.kind==='build'){const c=CATALOG[a.type];fail(Object.hasOwn(CATALOG,a.type)&&!b&&typeof a.id==='string'&&/^bld_[0-9a-f]{16}$/.test(a.id),'build-id-or-type');fail(count(s,a.type)<c.maxCount,'count-cap');unlocked(c.build.level);
  if(a.type==='fabrication')fail(s.width===12&&levelOf(s,'command')>=2&&levelOf(s,'power')>=2,'fab-prerequisite');else fail(has,'colony-required');
  placement(a,{...s,colony:has});return {cost:c.build.cost,minutes:c.build.minutes};}
 fail(b,'unknown-building');
 if(a.kind==='upgrade'){const u=CATALOG[b.type].upgrades.find(u=>u.to===b.level+1);fail(u,'level-cap');unlocked(u.level);if(u.to===3)fail(has,'colony-required');return {cost:u.cost,minutes:u.minutes};}
 if(a.kind==='move'||a.kind==='rotate'){const next=a.kind==='move'?{...b,x:a.x,z:a.z}:{...b,turn:a.turn};fail(next.x!==b.x||next.z!==b.z||next.turn!==b.turn,'no-change');placement(next,{...s,colony:has});return {cost:0,minutes:0};}
 throw Error('kind');
}
// Applies only already completed, prevalidated action in synthetic witness. No time, reward or DB.
export function complete(s,a,{xp,credits}){const q=quote(s,a,xp);fail(integer(credits)&&credits>=q.cost,'funds');const n=structuredClone(s);n.spent+=q.cost;
 if(a.kind==='expand'){n.width=12;n.depth=12;n.done.push('expand12');}
 else if(a.kind==='build'){n.buildings.push({id:a.id,type:a.type,x:a.x,z:a.z,turn:a.turn,level:1});if(a.type==='fabrication')n.done.push('fab1');}
 else {const b=n.buildings.find(x=>x.id===a.id);if(a.kind==='upgrade'){b.level++;if(b.level===2&&['command','power'].includes(b.type)&&!n.done.includes(b.type+'2'))n.done.push(b.type+'2');}else if(a.kind==='move'){b.x=a.x;b.z=a.z;}else b.turn=a.turn;}
 return n;
}
export const EXTRA=[['power',8,1,0],['data',10,1,0],['bio',8,4,0],['research',10,4,0],['hangar',5,8,0]];
export function witness(){let s=initial(),xp=xpAt(7),credits=1000;const steps=[];const apply=a=>{const q=quote(s,a,xp);s=complete(s,a,{xp,credits});credits-=q.cost;steps.push({a,cost:q.cost,spent:s.spent,colony:colony(s)});};
 for(const type of ['command','power'])apply({kind:'upgrade',id:s.buildings.find(b=>b.type===type).id});
 apply({kind:'expand'});apply({kind:'build',id:'bld_0000000000000007',type:'fabrication',x:1,z:8,turn:0});
 const main=structuredClone(s);for(const [i,[type,x,z,turn]] of EXTRA.entries())apply({kind:'build',id:'bld_'+(8+i).toString(16).padStart(16,'0'),type,x,z,turn});
 for(const b of s.buildings)if(b.type!=='fabrication')for(let l=b.level;l<3;l++)apply({kind:'upgrade',id:b.id});
 return {main,max:s,steps,credits};
}
export function graph(){const main=TASKS.filter(t=>REQUIRED.includes(t.id));fail(main.length===4,'main-count');const available=new Set();for(const t of main){fail(t.depends.every(d=>available.has(d)),'dependency');available.add(t.id);}return main;}
