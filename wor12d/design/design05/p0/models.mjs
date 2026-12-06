import {commandBoxes,materials as heroMaterials} from '../../design04/hero2/model.mjs';
// P0.1: preserve command geometry and improve two recessed door leaves locally.
// Power: single core with segmented protected apertures and heat-exchanger shoulders.
export const materials={...heroMaterials,navy:['#293B4C',.33,.59,0],white:['#C4C4B9',.04,.71,0],glass:['#255569',.32,.23,0],cyan:['#70D2D8',.20,.32,.16],amber:['#F7AC54',.18,.39,.26]};
export function command(){return commandBoxes().map(b=>{const q=b.slice();if(q[6]==='glass'&&q[1]===1&&q[2]===4.75&&q[3]===.75&&q[4]===2&&[3,4].includes(q[0]))q[6]='white';return q});}
export function materialsFor(id){return id==='power'?{...materials,amber:['#D79B51',.28,.48,.15],white:['#A9ADA7',.10,.68,0],titanium:['#92A1AD',.75,.39,0]}:materials;}
export function power(){
 const boxes=[],add=(x,y,z,w,h,d,m)=>boxes.push([x,y,z,w,h,d].map(n=>n/4).concat(m));
 // Single protected core. Low, broad stepped roof, not a second command tower.
 add(0,0,2,32,2,28,'line');add(2,0,0,28,2,32,'line');
 add(2,2,2,28,2,28,'navy');
 // Main pressure vessel and narrower stepped shoulder/cap.
 add(7,4,6,18,12,19,'navy');add(9,16,8,14,3,15,'line');
 add(11,19,10,10,2,11,'white');add(13,21,12,6,1,7,'titanium');
 // Dark protective core casing; three flush inspection/status apertures, not three cores.
 add(8,7,24,16,6,1,'line');for(const x of [9,14,19])add(x,8,24,4,4,1,'amber');
 add(7,7,8,1,6,15,'line');add(24,7,8,1,6,15,'line');
 for(const z of [10,17]){add(7,8,z,1,4,4,'amber');add(24,8,z,1,4,4,'amber')}
 for(const x of [5,23]){
  add(x,4,23,4,12,4,'line');add(x,4,5,4,12,3,'line');
  add(x,14,5,4,3,22,'line');for(const z of [6,19])add(x,15,z,4,2,6,'white');add(x,4,5,4,2,22,'titanium');
  add(x,9,14,3,5,2,'line');
 }
 add(9,13,25,14,2,2,'titanium');add(9,5,25,14,2,2,'line');
 // Side heat exchangers: few large fins remain visible on small mobile view.
 for(const x of [2,26]){
  add(x,4,8,4,10,14,'line');
  for(const z of [8,12,16,20])add(x===2?1:28,5,z,3,8,1,'titanium');
  add(x,13,8,4,2,14,'line');add(x,14,9,4,1,4,'titanium');add(x,14,17,4,1,4,'titanium');
 }
 // Service access, power conduit and terminal housing, facing +Z.
 add(10,4,26,5,5,2,'navy');add(11,5,28,3,4,1,'line');add(12,8,29,1,1,1,'amber');
 add(17,4,26,5,4,3,'line');add(18,6,29,3,1,1,'amber');
 add(17,8,26,4,2,2,'titanium');
 // Rear coolant manifolds, protected by structural casing; no second core.
 add(8,4,3,16,3,4,'line');add(9,7,3,4,5,3,'titanium');add(19,7,3,4,5,3,'titanium');
 add(9,12,3,14,2,3,'line');add(11,14,4,10,2,3,'white');
 for(const x of [11,16,21])add(x,4,1,1,3,3,'titanium');
 return boxes;
}
