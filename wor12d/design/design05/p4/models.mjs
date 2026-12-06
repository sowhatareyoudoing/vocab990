import {command2,power2} from '../p2/models.mjs';
import {data2,bio2,research2,hangar2} from '../p3/models.mjs';
import {materialsFor} from '../p0/models.mjs';
export {materialsFor};
export const prior={command:command2,power:power2,data:data2,bio:bio2,research:research2,hangar:hangar2};
function kit(base){const boxes=base.map(b=>b.slice());const a=(x,y,z,w,h,d,m)=>boxes.push([x,y,z,w,h,d].map(v=>v/4).concat(m));return {boxes,a}}
export function command3(){
 // Keep lower bridge and annexes; replace crown with wider observation deck.
 const {boxes,a}=kit(command2().filter(b=>b[1]<6));
 a(4,24,6,24,2,18,'line');a(5,26,7,22,4,16,'navy');
 a(6,27,22,20,3,1,'glass');a(5,27,8,1,3,13,'glass');a(26,27,8,1,3,13,'glass');
 for(const x of [6,11,17,24]){a(x,26,23,1,4,1,'titanium');a(x,29,22,1,1,1,'cyan')}
 for(const x of [5,26])for(const z of [8,14,20])a(x,26,z,1,4,1,'line');
 a(4,30,6,24,1,18,'white');a(7,31,9,18,1,12,'line');
 // Perpendicular lattice arms at original maximum height.
 a(14,32,12,4,4,4,'titanium');a(7,34,13,18,1,2,'line');a(15,34,6,2,1,17,'line');
 for(const x of [7,12,19,24])a(x,35,13,1,2,2,'titanium');
 for(const z of [6,10,19,22])a(15,35,z,2,2,1,'white');
 a(15,36,13,2,1,2,'amber');a(8,32,19,4,2,2,'navy');a(8,34,19,4,1,2,'cyan');
 return boxes;
}
export function power3(){
 const {boxes,a}=kit(power2());
 // Elevated protected energy manifold linking two reactor banks.
 for(const x of [7,22]){a(x,25,12,4,3,7,'line');a(x,27,12,4,1,7,'titanium')}
 a(7,28,12,19,2,7,'line');a(9,29,13,15,1,5,'white');
 for(const x of [9,15,21])a(x,28,19,3,1,1,'amber');
 a(14,24,14,4,4,3,'titanium');
 for(const x of [3,21]){
  a(x,3,27,8,5,4,'navy');a(x,8,27,8,1,4,'line');
  for(const k of [0,3,6]){a(x+k,4,30,2,4,1,'titanium');a(x+k,6,30,1,1,1,'amber')}
 }
 return boxes;
}
export function data3(){
 const {boxes,a}=kit(data2());
 // Two raised compute stacks and recessed protected service bridge.
 for(const z of [4,20]){
  a(3,23,z,10,4,8,'navy');a(2,27,z,12,1,8,'line');
  a(4,28,z+1,8,2,6,'white');
  for(const x of [2,13]){a(x,24,z,1,3,8,'titanium');a(x,26,z+1,1,1,6,'cyan')}
 }
 a(4,24,12,8,2,8,'line');a(5,26,12,6,2,8,'glass');
 for(const x of [3,12]){a(x,24,12,1,4,8,'titanium');a(x,28,12,1,1,8,'white')}
 a(3,27,10,10,1,12,'line');a(6,20,2,4,4,4,'titanium');
 return boxes;
}
export function bio3(){
 // Retain lower twin chambers, replace high crowns with integrated central biolab.
 const {boxes,a}=kit(bio2().filter(b=>b[1]<3));
 a(6,12,7,20,3,17,'glass');a(9,15,9,14,3,13,'cyan');a(11,18,11,10,3,9,'glass');
 a(13,21,13,6,2,5,'white');a(14,23,14,4,1,3,'titanium');
 for(const x of [6,25])a(x,12,8,1,3,15,'titanium');
 for(const z of [9,15,21])a(9,15,z,14,1,1,'titanium');
 for(const x of [3,25]){
  a(x,12,6,4,2,18,'line');a(x,14,7,4,1,16,'white');
  for(const z of [8,14,20])a(x,12,z,4,1,3,'cyan');
 }
 a(12,11,24,8,2,3,'line');a(13,13,24,6,1,2,'glass');
 return boxes;
}
export function research3(){
 const {boxes,a}=kit(research2().filter(b=>b[1]<5));
 // Connected lab modules and two distinct instrument heads.
 a(10,13,3,10,4,10,'navy');a(10,17,3,10,1,10,'white');
 a(11,14,12,8,2,1,'glass');a(12,16,12,6,1,1,'cyan');
 a(3,16,5,6,4,5,'line');a(4,20,6,4,3,3,'titanium');
 a(2,23,5,8,2,5,'line');a(3,25,6,6,1,3,'white');a(3,23,10,6,1,1,'glass');
 a(22,18,5,6,2,6,'line');a(24,20,7,3,2,2,'titanium');
 a(21,22,5,9,2,6,'navy');a(22,23,10,7,1,1,'glass');
 a(23,24,6,5,1,4,'white');
 return boxes;
}
export function hangar3(){
 const {boxes,a}=kit(hangar2());
 // Integrated service deck; preserve existing six-material vocabulary (no new glass).
 a(8,19,9,32,4,15,'navy');a(7,23,8,34,1,17,'line');
 a(9,24,10,30,2,13,'white');a(12,26,12,24,1,9,'titanium');
 a(12,27,13,7,1,7,'line');a(29,27,13,7,1,7,'line');
 a(9,21,24,30,2,1,'line');for(const x of [10,17,24,31,38])a(x,21,25,1,2,1,'titanium');
 for(const x of [3,40]){a(x,15,8,5,6,16,'line');a(x,21,9,5,2,14,'white');a(x,23,12,5,1,8,'titanium')}
 for(const x of [11,23,35]){a(x,4,29,2,8,1,'line');a(x,11,29,2,1,1,'amber')}
 a(10,16,26,28,2,3,'line');a(12,18,26,24,1,2,'titanium');
 return boxes;
}
export const models={'std-command-l3':{type:'command',level:3,make:command3},'std-power-l3':{type:'power',level:3,make:power3},'std-data-l3':{type:'data',level:3,make:data3},'std-bio-l3':{type:'bio',level:3,make:bio3},'std-research-l3':{type:'research',level:3,make:research3},'std-hangar-l3':{type:'hangar',level:3,make:hangar3}};
