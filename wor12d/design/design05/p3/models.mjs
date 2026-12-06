import {data as dataL1,bio as bioL1,research as researchL1,hangar as hangarL1,materials} from '../p1/models.mjs';
export const materialsFor=()=>materials;
export const prior={data:dataL1,bio:bioL1,research:researchL1,hangar:hangarL1};
function kit(w,d,boxes=[]){
 const a=(x,y,z,b,c,e,m)=>boxes.push([x,y,z,b,c,e].map(v=>v/4).concat(m));
 if(!boxes.length){a(0,0,2,w,2,d-4,'line');a(2,0,0,w-4,2,d,'line');a(2,2,2,w-4,1,d-4,'navy');}
 return {boxes,a};
}
export function data2(){
 const {boxes,a}=kit(16,32);
 // Two separate rack decks with recessed distribution belt and rear coolant riser.
 a(3,3,3,10,9,24,'navy');a(4,12,4,8,2,22,'line');a(3,14,5,10,8,20,'navy');
 a(2,11,3,12,1,24,'titanium');a(2,22,4,12,1,22,'white');a(4,23,7,8,1,16,'titanium');
 for(const x of [2,13]){
  for(const z of [5,11,17,23]){a(x,4,z,1,6,4,'titanium');a(x,9,z,1,1,4,'cyan');}
  for(const z of [6,12,18]){a(x,15,z,1,6,5,'titanium');a(x,20,z,1,1,5,'cyan');}
  a(x,5,3,1,17,2,'line');a(x,12,6,1,2,17,'line');
 }
 a(4,3,26,8,8,2,'line');a(5,4,28,6,6,1,'navy');a(6,9,28,4,1,1,'cyan');
 a(4,15,24,8,5,2,'line');a(5,17,26,6,2,1,'cyan');
 a(4,4,1,8,17,3,'line');for(const y of [6,11,16])a(5,y,1,6,2,1,'titanium');
 a(5,21,2,6,2,5,'line');
 return boxes;
}
export function bio2(){
 const {boxes,a}=kit(32,32);
 // Two stepped pressure chambers separated by lower environmental-control corridor.
 for(const x of [3,18]){
  a(x,3,4,11,5,22,'navy');a(x,8,5,11,4,20,'glass');
  a(x+1,12,7,9,4,16,'cyan');a(x+3,16,10,5,3,10,'glass');a(x+3,19,12,5,1,6,'white');
  a(x,7,4,11,1,22,'white');
  for(const z of [6,14,22]){a(x,8,z,11,1,1,'titanium');a(x+1,12,z,9,1,1,'titanium');}
  a(x,8,6,1,4,17,'titanium');a(x+10,8,6,1,4,17,'titanium');
  a(x+2,8,24,7,3,1,'cyan');
 }
 a(14,3,5,4,9,21,'navy');a(14,12,7,4,1,16,'white');
 for(const z of [8,14,20])a(14,10,z,4,2,2,'glass');
 a(11,3,25,10,8,5,'line');a(12,4,29,8,6,1,'white');a(13,4,30,6,5,1,'glass');
 a(12,3,30,8,1,2,'titanium');
 a(7,3,2,18,4,3,'line');for(const x of [8,14,20])a(x,4,1,4,2,2,'titanium');
 return boxes;
}
export function research2(){
 const {boxes,a}=kit(32,16,researchL1().map(b=>b.slice()));
 // Retain L1 lab and door. Add distinct instrument wing and articulated sensor.
 a(2,3,3,7,10,10,'navy');a(2,13,3,7,2,10,'white');
 a(3,7,13,5,4,1,'glass');a(4,9,14,3,1,1,'cyan');
 a(2,15,5,7,1,6,'line');a(4,16,7,3,4,2,'titanium');
 a(2,20,6,7,1,4,'line');a(3,21,6,5,1,2,'titanium');
 a(3,20,10,5,1,1,'cyan');
 // Existing right optical instrument remains; added left mast is a wide horizontal sensor bar.
 a(12,13,4,7,2,6,'line');a(13,15,5,5,1,4,'titanium');
 a(14,16,6,3,1,2,'white');a(14,16,8,3,1,1,'glass');
 return boxes;
}
export function hangar2(){
 const {boxes,a}=kit(48,32,hangarL1().map(b=>b.slice()));
 // Reinforced segmented bay retains broad door. Additional external side service gantry.
 for(const x of [10,23,36]){
  a(x,3,25,2,11,3,'line');a(x,5,28,2,7,1,'titanium');a(x,12,28,2,1,1,'amber');
 }
 a(10,14,25,28,2,4,'line');a(12,16,25,24,1,3,'titanium');
 // Side service deck and gantry supported from plot foundation, not rooftop factory crane.
 a(2,3,6,5,3,18,'line');a(2,6,6,5,1,18,'titanium');
 for(const z of [7,21]){a(2,7,z,2,14,2,'line');a(2,21,z,5,2,2,'titanium');}
 a(2,23,7,5,1,16,'line');a(3,20,13,3,3,3,'white');a(4,19,14,2,1,2,'titanium');
 a(2,7,9,1,2,10,'white');a(2,8,10,1,1,2,'amber');
 a(30,16,7,10,3,13,'line');a(32,19,9,6,1,9,'titanium');
 return boxes;
}
export const models={'std-data-l2':{type:'data',level:2,make:data2},'std-bio-l2':{type:'bio',level:2,make:bio2},'std-research-l2':{type:'research',level:2,make:research2},'std-hangar-l2':{type:'hangar',level:2,make:hangar2}};
