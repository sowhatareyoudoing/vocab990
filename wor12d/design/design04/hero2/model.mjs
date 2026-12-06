// Architectural dimensions below are integer quarter-metres from the min X/Z anchor.
export const materials = {
  navy:     ['#25384B', .33, .57, 0],  // painted pressure hull
  line:     ['#485462', .70, .44, 0],  // graphite steel
  titanium: ['#9AB0BC', .87, .30, 0],  // exposed metal
  white:    ['#D5CFBC', .04, .70, 0],  // warm ceramic thermal shields
  glass:    ['#1B485D', .42, .16, 0],  // opaque, recessed bridge glass
  cyan:     ['#70D2D8', .20, .32, .20],
  amber:    ['#F7AC54', .18, .39, .32],
  rock:     ['#65616A', .03, .96, 0],
  rockDark: ['#575660', .03, .95, 0],
  rockLight:['#736E72', .02, .92, 0],
};

export function commandBoxes() {
  const boxes = [];
  const add = (x,y,z,w,h,d,material) => {
    boxes.push([x,y,z,w,h,d].map(v => v / 4).concat(material));
  };

  // Chamfered foundation, inset front apron and four accessible stair treads.
  add(2,0,0,28,2,30,'line');
  add(0,0,2,32,2,26,'line');
  add(8,0,28,16,1,4,'line');
  for (let step=0; step<4; step++) {
    add(11,0,30-step*2,10,step+1,2,'titanium');
  }
  add(4,2,4,24,12,15,'navy');       // common pressure vessel
  add(11,2,18,10,2,8,'line');        // landing level meets the stair
  add(11,4,18,10,9,1,'line');        // twin leaves set deep in the vestibule
  add(12,4,19,3,8,1,'glass');
  add(16,4,19,3,8,1,'glass');
  add(12,9,19,3,2,1,'amber');
  add(16,9,19,3,2,1,'amber');

  for (const right of [false,true]) {
    // Mirror structural work, keep the two service systems at the rear distinct.
    const side = (x,y,z,w,h,d,m) => add(right ? 32-x-w : x,y,z,w,h,d,m);
    side(4,2,17,7,11,9,'navy');     // entrance cheeks
    side(3,2,22,7,3,6,'line');
    side(4,5,23,6,7,3,'navy');
    side(4,5,25,5,4,2,'white');
    side(5,9,25,5,3,1,'white');     // ceramic shoe above a steel footing
    side(4,5,27,1,4,1,'line');
    side(5,8,26,2,1,1,'titanium');
    side(6,10,26,2,1,1,'glass');
    side(10,4,20,1,8,6,'titanium'); // jamb reveal and strip at the head
    side(10,11,22,1,1,3,'cyan');
    for (const z of [6,14]) {
      side(2,2,z,3,11,2,'line');    // continuous load path to the foundation
      side(1,2,z,2,3,2,'titanium');
      side(2,10,z,2,4,2,'titanium');
    }
    side(3,5,8,1,6,5,'white');     // side panels sit between structural ribs
    side(3,8,16,1,4,5,'glass');
    side(2,11,16,2,1,6,'line');    // shadow lip
    side(3,9,19,1,1,1,'amber');
    side(4,13,5,6,2,8,'white');
    side(4,13,16,6,2,8,'white');
    side(8,13,21,4,1,5,'line');
  }
  add(10,12,19,12,2,7,'line');     // cover, full-depth lintel and canopy nose
  add(10,14,22,12,1,3,'titanium');
  add(14,12,26,4,1,1,'amber');

  // Rear thermal plant: two banks of projecting fins on a dark heat exchanger.
  add(5,3,2,12,9,3,'line');
  for (const x of [5,7,9,12,14,16]) add(x,4,1,1,7,3,'titanium');
  add(5,11,1,12,1,3,'line');
  add(5,3,1,12,1,3,'line');
  // Service airlock, accessible grating, split safety rail and vertical riser.
  add(18,3,3,8,10,2,'white');
  add(19,4,2,5,8,1,'line');
  add(20,5,2,3,6,1,'glass');
  add(20,10,2,3,1,1,'amber');
  add(17,2,0,11,2,4,'titanium');
  for (const x of [17,26]) add(x,4,0,1,4,1,'line');
  add(17,7,0,3,1,1,'titanium');
  add(24,7,0,3,1,1,'titanium');
  add(26,4,2,2,12,2,'line');
  for (const y of [6,10,14]) add(26,y,1,2,1,2,'titanium');

  // Recessed bridge glazing between forward-projecting piers, sill and brow.
  add(6,14,6,20,2,17,'line');
  add(7,16,7,18,6,14,'navy');
  add(8,17,20,16,4,1,'glass');
  for (const x of [9,15,21]) {
    add(x,17,21,1,4,1,'titanium');
    add(x+1,19,20,2,1,1,'cyan');
  }
  for (const sx of [6,24]) {
    add(sx,16,17,2,6,5,'navy');
    add(sx,17,19,2,4,3,'white');
  }
  for (const sx of [7,24]) {
    add(sx,17,8,1,4,8,'glass');
    for (const z of [9,13]) add(sx,17,z,1,4,1,'line');
  }
  // An inset rear service spine links the risers to the roof air handler.
  add(8,16,6,16,4,2,'glass');
  for (const x of [8,12,16,20]) {
    add(x,16,5,1,5,2,'line');
    add(x+1,18,6,2,1,1,'titanium');
  }
  add(6,21,6,20,2,17,'line');
  add(7,23,7,18,1,15,'titanium');
  for (const x of [8,17]) add(x,23,17,7,1,5,'white');
  // Paired ducts connect the radiator intakes to the upper deck.
  for (const x of [9,18]) {
    add(x,14,4,4,5,3,'line');
    add(x,18,4,4,1,4,'titanium');
    for (const y of [15,17]) add(x,y,4,4,1,1,'navy');
  }

  // Offset communications house, pedestal and broadside phased array.
  add(10,24,9,11,3,8,'navy');
  add(11,27,9,9,1,7,'line');
  add(10,26,10,2,2,5,'white');
  add(19,26,10,2,2,5,'white');
  for (const x of [12,14,16,18]) add(x,25,16,1,1,1,'titanium');
  add(12,28,10,7,1,5,'line');
  add(14,29,11,3,4,3,'titanium');
  add(10,31,12,12,1,2,'line');
  // Stepped reflector wings sweep back from the feed on a forked yoke.
  add(12,32,12,8,2,1,'titanium');
  for (const x of [8,20]) {
    add(x,32,11,4,2,2,'line');
    add(x,33,11,4,2,1,'titanium');
  }
  add(14,32,13,3,1,3,'line');
  add(15,33,15,1,1,1,'cyan');
  add(10,28,10,1,8,1,'titanium'); // independent 9.25 m telemetry whip
  add(10,36,10,1,1,1,'amber');
  // Low instrument pack on the opposite end of the roof, under the array.
  add(21,24,8,3,2,6,'line');
  for (const z of [8,10,12]) add(21,26,z,3,1,1,'titanium');
  return boxes;
}
