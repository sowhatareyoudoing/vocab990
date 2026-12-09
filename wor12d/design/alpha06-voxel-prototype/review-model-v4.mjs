// ALPHA07 research L1 V4, original parametric 1/8-m architectural voxel union.
export const unit=.125;
export const materials={
 graphite:['#343D46',.24,.76,0],ceramic:['#A6A8A1',.04,.72,0],
 titanium:['#818C94',.68,.40,0],glass:['#192E3A',.28,.22,0],
 cyan:['#6E9B9D',.08,.44,.045],amber:['#B69159',.12,.60,.03]
};
export function research(){
 const b=[],a=(x,y,z,w,h,d,m)=>b.push([x,y,z,w,h,d].map(v=>v*unit).concat(m));
 // Flush thin segmented base, exact envelope.
 a(0,0,3,64,1,26,'graphite');a(3,0,0,58,1,32,'graphite');
 a(4,1,4,56,2,24,'titanium');a(5,3,5,54,2,22,'graphite');
 // Long pressurized wing, clear continuous structural roof and recessed glass ribbon.
 a(5,5,5,40,13,20,'graphite');a(6,6,5,38,10,3,'ceramic');
 a(5,6,8,3,10,15,'ceramic');a(7,9,24,36,5,2,'glass');
 a(6,5,24,38,3,2,'ceramic');a(6,14,24,38,3,2,'ceramic');
 for(const x of [7,14,21,28,35,42])a(x,8,24,1,7,3,'titanium');
 a(6,17,4,39,2,23,'ceramic');a(8,19,6,35,2,19,'ceramic');
 a(9,21,7,33,1,17,'titanium');
 // Set-back radiator deck with slender repeated fins rather than oversized blocks.
 a(11,22,9,21,1,12,'graphite');for(const x of [12,16,20,24,28])a(x,23,10,1,2,10,'titanium');
 a(34,22,10,6,2,9,'graphite');a(35,24,11,4,1,7,'titanium');
 a(12,19,4,25,1,2,'titanium');a(14,20,4,21,1,1,'graphite');
 // Pressure access and steps, human-scale aperture on +Z.
 a(44,5,7,9,14,18,'graphite');a(44,19,5,9,2,22,'ceramic');
 a(46,5,24,5,14,2,'glass');a(44,5,25,2,14,2,'titanium');
 a(51,5,25,2,14,2,'titanium');a(46,18,25,5,1,2,'titanium');
 a(47,16,26,2,1,1,'amber');a(45,3,27,7,2,3,'titanium');a(45,1,30,7,2,1,'graphite');
 // Narrow service/observation tower at rear, stepped integrated shell.
 a(51,5,4,10,20,21,'graphite');a(50,7,5,2,16,18,'ceramic');
 a(59,7,6,2,16,17,'ceramic');a(52,6,4,8,17,2,'ceramic');
 a(51,23,4,10,2,22,'ceramic');a(52,25,6,9,2,18,'titanium');
 // Functional, low-profile optical instrument with inset slit; slender mast reaches exact Y.
 a(53,27,8,7,2,12,'graphite');a(52,29,8,9,2,13,'titanium');
 a(52,31,8,2,2,13,'titanium');a(59,31,8,2,2,13,'titanium');
 a(54,31,8,5,2,10,'glass');a(53,33,9,7,1,11,'ceramic');
 a(55,34,12,2,2,3,'titanium');a(54,35,12,4,1,3,'titanium');
 // Dark equipment recesses and slim cooling pipes.
 a(53,7,25,2,12,2,'titanium');a(59,7,25,2,12,2,'titanium');
 a(55,8,25,4,8,1,'graphite');for(const y of [9,12,15])a(55,y,26,4,1,1,'titanium');
 a(61,8,10,1,10,9,'graphite');for(const z of [11,14,17])a(61,10,z,1,5,1,'titanium');
 a(12,5,2,26,9,3,'graphite');a(13,14,2,24,1,3,'titanium');
 for(const x of [14,19,24,29,34])a(x,6,1,1,7,2,'titanium');
 a(8,6,3,2,10,2,'titanium');a(40,6,3,2,10,2,'titanium');
 a(54,12,25,1,1,1,'cyan');return b;
}
