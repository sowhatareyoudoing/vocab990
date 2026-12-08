// ALPHA06 original research station: integer eighth-metre cuboids, +Z front.
// The first two volumes preserve exact 8x4m envelope; sensor cap reaches 4.5m.
export const unit=.125;
export const materials={
 graphite:['#202D3A',.28,.67,0],
 ceramic:['#BFCBD4',.05,.54,0],
 titanium:['#8396A3',.72,.35,0],
 glass:['#294B60',.38,.24,0],
 cyan:['#72D6E7',.18,.34,.20],
 amber:['#F4AC59',.12,.44,.12]
};
export function research(detail=1){
 const boxes=[],a=(x,y,z,w,h,d,m)=>boxes.push([x,y,z,w,h,d].map(v=>v*unit).concat(m));
 // Recessed footing with stepped corners and raised pressure deck.
 a(0,0,2,64,2,28,'graphite');a(2,0,0,60,2,32,'graphite');
 a(2,2,3,60,2,26,'titanium');
 // Asymmetric low science wing: lower charcoal sill, continuous dark observation band,
 // deep ceramic armor on the rear/side, two independent roof heights.
 a(4,4,4,37,13,22,'graphite');
 a(5,5,4,34,11,5,'ceramic');
 a(4,5,9,3,10,15,'ceramic');
 a(7,8,25,27,7,2,'glass');
 a(5,5,25,31,2,2,'titanium');
 a(5,16,3,35,3,25,'ceramic');
 a(7,19,5,29,2,20,'ceramic');
 a(10,21,7,19,2,15,'titanium');
 // Continuous window divided by structural piers (not glowing cubes).
 for(const x of [7,16,25,34])a(x,7,26,2,9,2,'ceramic');
 a(9,13,27,6,1,1,'cyan');a(27,13,27,5,1,1,'cyan');
 // Recessed airlock in central connector, accessible stepped landing.
 a(38,4,6,8,12,18,'graphite');
 a(36,15,7,12,3,19,'ceramic');
 a(39,5,23,5,9,2,'glass');
 a(37,4,24,2,11,2,'titanium');a(44,4,24,2,11,2,'titanium');
 a(38,14,24,7,2,3,'titanium');a(39,12,25,5,1,1,'amber');
 a(37,4,26,10,2,3,'titanium');a(36,2,29,12,2,2,'graphite');
 // Taller instrument housing: offset stepped pressure shell, roof shoulder and optical mount.
 a(46,4,4,14,19,22,'graphite');a(44,8,6,4,14,18,'ceramic');
 a(58,6,6,3,16,18,'ceramic');
 a(47,7,4,12,15,2,'ceramic');
 a(45,22,4,16,3,23,'ceramic');a(47,25,7,12,2,17,'titanium');
 a(49,27,10,8,3,11,'graphite');
 // Squared optical instrument with genuine recessed front aperture.
 a(46,30,8,14,2,16,'titanium');
 a(46,32,8,3,3,16,'titanium');a(57,32,8,3,3,16,'titanium');
 a(49,34,8,8,2,16,'ceramic');a(49,32,8,8,2,11,'glass');
 a(49,32,19,8,1,1,'cyan');
 // Side instrument panel and coolant housing.
 a(58,8,10,3,10,10,'titanium');a(60,10,12,2,5,6,'glass');
 a(60,15,13,2,1,4,'cyan');
 a(12,4,2,18,9,3,'graphite');a(13,12,2,16,2,3,'titanium');
 for(const x of [14,21,28])a(x,5,1,2,7,2,'titanium');
 if(detail>=1){
  // Roof intake and two restrained service conduits.
  a(12,23,9,14,2,10,'graphite');a(13,25,10,12,1,8,'titanium');
  for(const x of [14,18,22])a(x,26,11,2,1,6,'graphite');
  a(5,5,6,2,7,2,'titanium');a(5,5,21,2,7,2,'titanium');
  a(48,7,25,3,12,2,'titanium');a(56,7,25,3,12,2,'titanium');
  a(51,11,26,5,5,1,'glass');a(52,14,27,3,1,1,'cyan');
 }
 if(detail>=2){
  // Secondary roof rails, controlled accent and service slots.
  a(8,21,6,2,2,17,'ceramic');a(30,21,6,2,2,17,'ceramic');
  a(12,6,27,12,1,1,'graphite');
  a(48,25,9,1,2,13,'graphite');a(57,25,9,1,2,13,'graphite');
  a(5,4,16,1,2,4,'amber');
 }
 return boxes;
}
