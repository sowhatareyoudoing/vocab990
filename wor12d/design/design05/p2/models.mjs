import {command as commandL1,materialsFor} from '../p0/models.mjs';
export {materialsFor};
function kit(w,d,boxes=[]){
 const a=(x,y,z,b,c,e,m)=>boxes.push([x,y,z,b,c,e].map(v=>v/4).concat(m));
 if(!boxes.length){a(0,0,2,w,2,d-4,'line');a(2,0,0,w-4,2,d,'line');a(2,2,2,w-4,2,d-4,'navy');}
 return {boxes,a};
}
export function command2(){
 // Retain L1 foundation, entrance and central pressure vessel; replace roof array wings.
 const base=commandL1().filter(b=>!(b[1]>=8&&b[1]<9&&[2,5].includes(b[0])&&b[2]===2.75));
 const {boxes,a}=kit(32,32,base);
 for(const x of [1,25]){
  a(x,2,8,6,15,11,'navy');a(x,17,7,6,2,13,'line');a(x,19,8,6,1,11,'white');
  a(x,10,18,6,5,1,'glass');a(x+1,10,19,1,5,1,'titanium');a(x+4,10,19,1,5,1,'titanium');
  a(x+2,13,18,2,1,1,'cyan');a(x,5,9,1,9,8,'line');
  for(const z of [9,15])a(x,5,z,1,9,2,'white');
  a(x,3,19,6,2,2,'titanium');
 }
 a(8,31,12,16,1,2,'line');
 for(const x of [6,22]){
  a(x,32,11,4,2,3,'titanium');a(x,34,10,4,2,2,'line');a(x,35,9,4,1,1,'white');
  a(x+1,33,14,2,1,1,'cyan');
 }
 a(13,30,14,6,2,2,'titanium');
 return boxes;
}
export function power2(){
 const {boxes,a}=kit(32,32);
 // Twin separately housed reactor banks, repeating L1 stepped casing and amber apertures.
 for(const x of [3,18]){
  a(x,4,5,11,16,21,'navy');a(x,20,7,11,3,17,'line');
  a(x+1,23,9,9,2,13,'white');a(x+3,25,12,5,1,7,'titanium');
  a(x,7,25,11,11,1,'line');
  for(const s of [1,6])a(x+s,9,25,4,5,1,'amber');
  for(const s of [0,9]){a(x+s,4,26,2,15,2,'titanium');a(x+s,17,6,2,3,20,'line');}
  a(x+2,4,27,7,3,2,'line');a(x+4,5,29,3,1,1,'amber');
  a(x+1,4,3,9,5,3,'line');a(x+3,8,3,5,4,3,'titanium');
 }
 // Lower central heat-exchange spine preserves valley between the two roof masses.
 a(14,4,6,4,10,20,'line');
 for(const z of [7,11,15,19,23])a(14,12,z,4,3,1,'titanium');
 a(12,4,26,8,3,3,'line');a(14,7,26,4,1,2,'white');
 for(const x of [1,29]){
  a(x,4,8,2,10,14,'line');
  for(const z of [8,12,16,20])a(x,5,z,2,8,1,'titanium');
  a(x,14,9,2,1,12,'white');
 }
 a(12,4,2,8,3,4,'line');a(14,7,3,4,2,2,'titanium');
 return boxes;
}
export function fabrication(){
 const {boxes,a}=kit(48,48);
 // Enclosed assembly hall with service wings; no single wide hangar door.
 a(8,4,5,32,15,32,'navy');a(7,19,5,34,2,32,'line');
 for(const x of [8,30]){a(x,21,6,10,2,30,'white');a(x+2,23,9,6,1,24,'titanium');}
 a(18,21,7,12,3,28,'navy');a(19,23,9,10,1,24,'glass');
 for(const x of [3,39]){
  a(x,4,9,6,10,28,'line');a(x,14,9,6,2,28,'white');
  for(const z of [11,19,27])a(x,6,z,6,5,2,'titanium');
 }
 for(const x of [10,30]){
  a(x,4,36,8,10,5,'line');a(x+1,5,40,6,7,1,'titanium');a(x+1,9,40,6,1,1,'line');
  a(x,14,36,8,2,5,'white');a(x+2,13,41,4,1,1,'amber');
 }
 a(20,4,36,8,8,4,'navy');a(22,5,40,4,6,1,'white');a(23,10,40,2,1,1,'cyan');
 // External gantry: twin roof rails, portal frame, carriage; static visual only.
 for(const x of [10,35]){
  for(const z of [10,31])a(x,23,z,3,6,3,'line');
  a(x,29,8,3,2,28,'titanium');
 }
 a(10,29,20,28,3,4,'line');a(12,31,20,24,1,4,'titanium');
 a(20,26,20,8,3,4,'white');a(22,24,21,4,2,2,'line');a(23,25,23,2,1,1,'amber');
 a(19,21,3,10,2,5,'line');
 for(const x of [10,17,24,31]){a(x,4,2,5,10,3,'line');a(x+1,5,1,1,8,2,'titanium');a(x+3,5,1,1,8,2,'titanium');}
 a(19,14,2,10,2,3,'white');
 a(4,4,39,5,4,4,'line');a(5,8,40,3,1,2,'amber');a(39,4,39,5,4,4,'line');
 return boxes;
}
export const models={'std-command-l2':{type:'command',level:2,make:command2},'std-power-l2':{type:'power',level:2,make:power2},'std-fabrication-l1':{type:'fabrication',level:1,make:fabrication}};
