// ALPHA07 V5: compact lunar science facility; original voxel architecture, 1/8m.
export const unit=.125;
export const materials={
 graphite:['#3B4247',.28,.75,0],ceramic:['#B3B3A6',.04,.72,0],
 titanium:['#8B9193',.74,.36,0],glass:['#253741',.36,.20,0],
 cyan:['#527F85',.12,.4,.025],amber:['#B08B53',.1,.58,.025]
};
export function research(){
 const b=[],a=(x,y,z,w,h,d,m)=>b.push([x,y,z,w,h,d].map(v=>v*.125).concat(m));
 // Grounded foundation rails, not a thick continuous plinth.
 a(0,0,4,64,1,24,'graphite');a(4,0,0,56,1,32,'graphite');
 a(4,1,5,56,2,22,'graphite');a(3,1,6,2,2,20,'titanium');a(59,1,6,2,2,20,'titanium');
 // Long, asymmetric pressure module, stepped shoulder and recessed cladding.
 a(5,3,5,30,13,23,'graphite');a(6,5,4,28,9,3,'ceramic');
 a(5,5,8,3,9,17,'ceramic');a(7,7,27,26,5,1,'glass');
 a(7,4,26,26,2,2,'titanium');a(7,12,26,26,2,2,'ceramic');
 for(const x of [7,15,23,32])a(x,6,27,1,7,2,'titanium');
 a(5,16,5,30,2,23,'ceramic');a(7,18,7,27,2,19,'ceramic');a(9,20,9,23,1,15,'titanium');
 // Raised rear spine and lateral radiator deck, narrow functional fins.
 a(10,21,9,22,1,12,'graphite');for(const x of [11,16,21,26])a(x,22,10,1,3,10,'titanium');
 a(9,17,4,22,1,2,'titanium');a(10,18,4,20,1,1,'graphite');
 // Recessed connector with clear human-size doorway and stepped access.
 a(35,3,8,11,13,16,'graphite');a(34,16,7,13,2,18,'ceramic');
 a(37,3,23,6,14,2,'glass');a(35,3,24,2,14,2,'titanium');a(43,3,24,2,14,2,'titanium');
 a(37,16,24,6,2,2,'titanium');a(39,15,25,2,1,1,'amber');a(36,1,26,8,2,3,'titanium');
 // Asymmetrical instrument core: recessed side service bay and tapered tower.
 a(45,3,4,15,18,23,'graphite');a(45,5,4,15,14,3,'ceramic');
 a(59,6,7,2,13,17,'ceramic');a(46,20,4,14,2,23,'ceramic');
 a(47,22,6,12,2,19,'ceramic');a(48,24,7,10,2,17,'titanium');
 a(49,26,9,8,3,13,'graphite');a(50,29,10,6,2,11,'titanium');
 a(49,31,11,8,2,8,'titanium');a(50,33,12,6,1,6,'ceramic');
 a(51,34,14,2,2,2,'titanium');a(50,35,14,5,1,2,'titanium');
 // Optical strip recessed under shoulder, not a cube-like head.
 a(49,27,21,8,2,1,'glass');a(48,26,21,1,3,2,'titanium');a(57,26,21,1,3,2,'titanium');
 // Service recesses, lower radiator frames, conduits.
 a(46,5,26,2,12,2,'titanium');a(58,5,26,2,12,2,'titanium');
 a(48,7,26,10,8,1,'graphite');for(const y of [8,11,14])a(48,y,27,10,1,1,'titanium');
 a(60,7,11,2,10,9,'graphite');for(const z of [12,15,18])a(61,9,z,1,6,1,'titanium');
 a(10,4,2,20,9,3,'graphite');a(11,13,2,18,2,3,'titanium');
 for(const x of [12,17,22,27])a(x,5,1,1,7,2,'titanium');
 a(8,4,3,2,9,2,'titanium');a(31,4,3,2,9,2,'titanium');
 a(56,16,27,1,1,1,'cyan');return b;
}
