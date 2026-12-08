// Original ALPHA06 V3 architectural voxel research outpost, 1/8m grid.
// Exact 8x4x4.5m envelope and same logical appearance ID. No imported artwork.
export {unit,materials} from './model-v2.mjs';
export function research(){
 const b=[],a=(x,y,z,w,h,d,m)=>b.push([x,y,z,w,h,d].map(v=>v*.125).concat(m));
 // Thin integrated landing slab and pressure-resistant sill, not an oversized toy pedestal.
 a(0,0,3,64,1,26,'graphite');a(3,0,0,58,1,32,'graphite');
 a(3,1,3,58,2,26,'titanium');a(5,3,5,54,2,23,'graphite');
 // Long, low science wing. Dark pressure shell with continuous recessed observation strip.
 a(5,5,5,36,12,20,'graphite');a(6,5,5,33,10,3,'ceramic');
 a(5,5,8,3,10,15,'ceramic');a(7,8,24,32,7,2,'glass');
 a(6,5,24,34,2,2,'titanium');a(6,15,24,34,2,2,'titanium');
 for(const x of [6,14,22,30,38]){a(x,6,24,1,10,3,'titanium');a(x,8,26,1,6,1,'graphite')}
 for(const x of [8,16,24,32])a(x,13,26,4,1,1,'cyan');
 // Staggered roof perimeter, recessed maintenance corridor, heat exchange arrays.
 a(5,17,4,36,2,23,'ceramic');a(7,19,6,32,2,19,'ceramic');
 a(10,21,8,26,1,15,'titanium');a(11,22,9,14,1,11,'graphite');
 for(const x of [11,14,17,20,23])a(x,23,10,1,2,9,'titanium');
 a(27,22,9,8,2,6,'graphite');a(28,24,10,6,1,4,'titanium');
 a(10,19,4,20,1,2,'titanium');a(12,20,4,16,1,1,'graphite');
 // Airlock is recessed into connector, with portal frame, steps and indicator strip.
 a(40,5,7,8,13,18,'graphite');a(40,18,5,8,2,22,'ceramic');
 a(42,5,24,4,10,2,'glass');a(40,5,25,2,13,2,'titanium');
 a(46,5,25,2,13,2,'titanium');a(42,15,25,4,2,2,'titanium');
 a(43,14,26,2,1,1,'amber');a(41,3,27,6,2,3,'titanium');
 a(41,1,30,6,2,1,'graphite');
 // Integrated spectrometer tower. Stepped shoulders and layered vertical ribs.
 a(48,5,4,12,22,23,'graphite');a(47,8,5,2,16,20,'ceramic');
 a(59,8,6,2,16,18,'ceramic');a(49,7,4,10,17,2,'ceramic');
 a(48,24,4,13,3,23,'ceramic');a(49,27,6,11,2,19,'titanium');
 a(50,29,8,9,2,15,'graphite');
 // Recessed optical slit inside structural housing; no floating oversized cube.
 a(49,31,9,11,2,14,'titanium');a(49,33,9,2,2,14,'titanium');
 a(58,33,9,2,2,14,'titanium');a(51,33,9,7,2,9,'glass');
 a(50,35,10,9,1,12,'ceramic');a(52,34,18,5,1,1,'cyan');
 // Forward service equipment: narrow radiators, cladding, restrained emissives.
 a(49,7,26,2,13,2,'titanium');a(57,7,26,2,13,2,'titanium');
 a(51,10,26,6,7,1,'graphite');for(const y of [10,12,14,16])a(51,y,27,6,1,1,'titanium');
 a(60,7,11,2,11,9,'titanium');a(61,10,12,1,5,7,'graphite');
 for(const z of [12,15,18])a(61,11,z,1,3,1,'titanium');
 // Rear utility bank and conduits fixed to shell.
 a(12,5,2,22,9,3,'graphite');a(13,14,2,20,2,3,'titanium');
 for(const x of [14,18,22,26,30])a(x,6,1,1,7,2,'titanium');
 a(9,5,3,2,10,2,'titanium');a(35,5,3,2,10,2,'titanium');
 return b;
}
