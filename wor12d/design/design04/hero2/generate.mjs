import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkSurface, solid } from '../solid.mjs';
import { commandBoxes, materials } from './model.mjs';
import { terrainBoxes } from './terrain.mjs';

const out = new URL('../out/hero2/', import.meta.url);
fs.mkdirSync(out, {recursive:true});
const meshes = {};
const report = {};
for (const [id,boxes,origin] of [
  ['command',commandBoxes(),[4,0,4]],
  ['terrain',terrainBoxes(),[0,0,0]],
]) {
  for (const box of boxes) assert(Object.hasOwn(materials,box[6]), 'unknown material');
  const mesh = solid(boxes,.25,origin);
  // The inherited face oracle rasterizes a rectangle's bounding box. First make
  // sure the submitted corners really span that rectangle with four axial edges.
  for (const {points} of mesh.quads) {
    const axes=points.map((p,i)=>{
      assert(p.every(n=>Number.isInteger(n/mesh.unit)), 'off-grid vertex');
      const next=points[(i+1)%4];
      const changed=[0,1,2].filter(axis=>p[axis]!==next[axis]);
      assert.equal(changed.length,1,'zero-length or diagonal rectangle edge');
      return changed[0];
    });
    assert(axes[0]!==axes[1] && axes[0]===axes[2] && axes[1]===axes[3],'rectangle winding');
  }
  const checkedFaces = checkSurface(mesh,boxes,origin);
  if (id === 'command') {
    const low = [0,1,2].map(i => Math.min(...boxes.map(b => b[i]-origin[i])));
    const high = [0,1,2].map(i => Math.max(...boxes.map(b => b[i]+b[i+3]-origin[i])));
    assert.deepEqual([low,high],[[-4,0,-4],[4,9.25,4]]);
  } else {
    // Each board column has exactly one top at zero across its full area.
    const board = new Set();
    for (const [x,y,z,w,h,d] of boxes) {
      if (x < -8 || x >= 8 || z < -8 || z >= 8) continue;
      assert.equal(w,.5); assert.equal(d,.5); assert.equal(y+h,0);
      assert(!board.has([x,z].join())); board.add([x,z].join());
    }
    assert.equal(board.size,1024);
  }
  meshes[id]=mesh;
  report[id]={boxes:boxes.length,occupiedVoxels:mesh.cells,checkedExteriorFaces:checkedFaces,
              triangles:mesh.triangles,unitMetres:mesh.unit};
}
fs.writeFileSync(new URL('surfaces.json',out),JSON.stringify(meshes));
fs.writeFileSync(new URL('source.json',out),JSON.stringify(report,null,2)+'\n');
console.log(report);
