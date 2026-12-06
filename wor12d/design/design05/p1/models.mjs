import {materials} from '../p0/models.mjs';
export {materials};
// All dimensions integer quarter-metres, from minimum X/Z, +Z front.
function kit(w,d){
 const boxes=[],add=(x,y,z,a,b,c,m)=>boxes.push([x,y,z,a,b,c].map(v=>v/4).concat(m));
 add(0,0,2,w,2,d-4,'line');add(2,0,0,w-4,2,d,'line');add(2,2,2,w-4,1,d-4,'navy');
 return {boxes,add};
}
export function data(){
 const {boxes,add:a}=kit(16,32);
 // Narrow upright server block and longitudinal cooling spine.
 a(3,3,3,10,14,24,'navy');a(2,17,2,12,2,26,'white');a(4,19,5,8,1,20,'titanium');
 for(const x of [2,13]){
  a(x,3,4,1,13,22,'line');
  for(const z of [5,11,17,23]){a(x,5,z,1,9,4,'titanium');a(x,12,z,1,2,4,'cyan');}
 }
 a(4,3,26,8,10,2,'line');
 for(const x of [5,9]){a(x,4,28,2,7,1,'navy');a(x,10,28,2,1,1,'cyan');}
 a(4,14,26,8,1,2,'titanium');a(6,3,28,4,1,2,'titanium');
 a(5,4,2,6,10,2,'line');for(const y of [5,9,13])a(6,y,1,4,1,2,'titanium');
 a(5,17,3,6,2,4,'line');a(6,16,27,4,1,1,'amber');
 return boxes;
}
export function bio(){
 const {boxes,add:a}=kit(32,32);
 // One stepped cultivation chamber. Opaque glazing, broad cyan panels in pressure ribs.
 a(4,3,4,24,5,22,'navy');
 a(5,8,5,22,3,20,'glass');a(8,11,8,16,3,15,'cyan');a(12,14,11,8,2,9,'white');
 for(const x of [5,26])for(const z of [6,13,20]){
  a(x,6,z,1,5,4,'cyan');a(x,6,z+4,1,5,1,'titanium');
 }
 for(const x of [9,16,22]){a(x,8,5,1,3,20,'titanium');a(x,11,8,1,3,15,'titanium');}
 a(4,7,4,24,1,22,'white');
 // Small airlock, separate from cultivation chamber silhouette.
 a(11,3,25,10,7,5,'line');a(12,4,29,8,5,1,'white');a(13,4,29,6,4,1,'glass');
 a(10,3,28,1,6,2,'titanium');a(21,3,28,1,6,2,'titanium');a(12,3,30,8,1,2,'line');
 a(7,3,2,18,3,3,'line');for(const x of [8,14,20])a(x,4,1,4,2,2,'titanium');
 return boxes;
}
export function research(){
 const {boxes,add:a}=kit(32,16);
 // Low elongated lab, offset single optical instrument (not a command mast).
 a(3,3,3,26,8,10,'navy');a(3,11,2,26,2,12,'white');
 a(5,5,12,14,4,1,'glass');for(const x of [5,10,15,19])a(x,5,13,1,4,1,'titanium');
 a(6,8,12,3,1,1,'cyan');a(12,8,12,3,1,1,'cyan');
 a(22,3,12,5,7,2,'line');a(23,4,13,3,5,1,'white');a(22,3,14,5,1,2,'titanium');
 a(21,13,5,7,1,6,'line');a(23,14,6,3,2,4,'titanium');
 a(21,16,5,7,2,5,'line');a(22,16,9,5,2,1,'glass');a(23,16,9,3,1,1,'cyan');
 a(6,13,4,10,1,6,'line');for(const x of [7,11,15])a(x,14,5,1,1,4,'titanium');
 for(const x of [5,12,19,26])a(x,4,2,2,5,1,'titanium');
 return boxes;
}
export function hangar(){
 const {boxes,add:a}=kit(48,32);
 // One wide enclosed bay. Recessed closed door, stepped portal and broad roof.
 a(4,3,4,40,11,21,'navy');a(4,3,24,7,11,5,'line');a(37,3,24,7,11,5,'line');
 a(11,3,24,26,9,1,'line');
 for(const x of [12,18,24,30]){a(x,4,25,5,7,1,'titanium');a(x,8,25,5,1,1,'line');}
 a(11,12,24,26,2,4,'line');a(9,14,23,30,2,5,'white');
 a(3,14,3,42,2,25,'line');a(6,16,6,36,2,18,'white');
 a(9,18,8,30,1,13,'navy');a(12,19,9,24,1,11,'titanium');
 for(const x of [5,40]){a(x,3,26,3,11,4,'white');a(x,10,29,3,1,1,'amber');}
 a(12,3,26,24,1,4,'titanium');a(14,3,30,20,1,2,'line');
 for(const x of [3,43])for(const z of [6,14,22])a(x,4,z,2,8,2,'titanium');
 a(5,4,2,11,5,3,'line');for(const x of [6,9,12])a(x,5,1,1,3,2,'titanium');
 a(32,3,3,8,6,2,'line');a(34,4,2,4,4,1,'navy');a(35,7,2,2,1,1,'cyan');
 return boxes;
}
