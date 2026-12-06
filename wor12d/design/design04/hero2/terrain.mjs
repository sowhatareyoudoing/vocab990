// Column centres in metres; the entire central four-by-four-cell square is level.
export function terrainBoxes() {
  const boxes = [];
  for (let ix=-31; ix<31; ix++) {
    for (let iz=-32; iz<32; iz++) {
      const x=(ix+.5)/2, z=(iz+.5)/2;
      const outside=Math.max(Math.abs(x)-8, Math.abs(z)-8, 0);
      const angle=Math.atan2(z,x);
      const distance=Math.hypot(.99*x, .91*z);
      const rim=12.1 + 1.0*Math.sin(3*angle+.7) + .8*Math.cos(5*angle-.6)
                     + .42*Math.sin(8*angle) + .26*Math.sin(z*.92+x);
      if (outside && distance>rim) continue;

      // Crescent crater lip in the west and a fractured ridge to the northeast.
      const crater=Math.hypot((x+9.5)*.93, (z-1.4)*.76);
      const ridge=(x-8.8)-.38*(z+5);
      const crest=2.0*Math.exp(-((crater-3.1)**2)/.86)
                  - 1.0*Math.exp(-(crater**2)/3.2)
                  + 2.2*Math.exp(-(ridge**2)/2.5-((z+5)**2)/23);
      const strata=Math.sin(.74*z+.35*x)+.42*Math.cos(1.12*x-.4*z);
      const blend=Math.min(outside/1.4,1);
      const edge=Math.max(0,1-Math.max(0,rim-distance)/2.1);
      const apron=blend*edge*edge*(3-2*edge);
      const top=Math.round(4*((1-apron)*blend*(crest+.26*strata-.22)-1.75*apron))/4;
      // Grade the apron down to a shallow perimeter above a single basal plane.
      const bottom=-2;
      const tone=Math.sin(.62*x+.47*z)+.55*Math.cos(.77*z-.36*x)+.32*Math.sin(x*1.14+z*.67);
      const material=top>=1 || tone>1.13 ? 'rockLight' : tone<-.83 ? 'rockDark' : 'rock';
      boxes.push([ix/2,bottom,iz/2,.5,top-bottom,.5,material]);
    }
  }
  return boxes;
}
