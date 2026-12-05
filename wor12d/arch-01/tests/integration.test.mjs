import test from "node:test";
import assert from "node:assert/strict";
import {initial,validate,place,resize,footprint,pivot,worldCell} from "../src/integration/domain.mjs";
test("design footprint and all four rotations",()=>{
 const s=validate(initial());assert.equal(s.buildings.length,6);assert.deepEqual([s.width,s.depth],[8,7]);
 for(let turn=0;turn<4;turn++){assert.deepEqual(footprint("hangar",turn),turn%2?[2,3]:[3,2]);const p=pivot({model:"hangar",x:5,z:4,turn});assert.deepEqual([p.x,p.y,p.z],turn%2?[24,0,22]:[26,0,20]);}
});
test("multi-cell collisions, rotation bounds, atomic projection",()=>{
 const s=initial();assert.throws(()=>place(s,"research",1,1,0),/occupied/);
 assert.throws(()=>place(s,"hangar",6,5,1),/out-of-bounds/);
 assert.throws(()=>place(s,"research",1,0,1),/occupied/);
 const n=place(s,"research",3,4,1);assert.equal(n.revision,1);assert.equal(s.buildings.find(b=>b.id==="research").turn,0);
 assert.throws(()=>place(s,"research",3.5,4,0));assert.throws(()=>place(s,"research",3,4,4));
});
test("variable board and metric half-open coordinates",()=>{
 const s=initial();assert.throws(()=>resize(s,7,7),/out-of-bounds/);const n=resize(s,10,9);assert.equal(n.width,10);
 assert.deepEqual(worldCell(7.999,4,8,7),{x:1,z:1});assert.equal(worldCell(32,0,8,7),null);assert.equal(worldCell(-.001,0,8,7),null);
});
