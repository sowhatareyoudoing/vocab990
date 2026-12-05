import test from "node:test";
import assert from "node:assert/strict";
import {cell,initial,move,validate} from "../src/world.mjs";
test("half-open grid and invalid coordinates",()=>{assert.deepEqual(cell(0,11.999),{x:0,z:11});for(const p of [[12,0],[-.001,0],[NaN,1],[0,Infinity]])assert.equal(cell(...p),null);});
test("movement preserves old state and rejects collision",()=>{const a=initial(),b=move(a,"hub",0,0);assert.equal(a.buildings[0].x,5);assert.equal(b.revision,1);assert.equal(b.buildings[0].x,0);assert.throws(()=>move(a,"hub",7,5),/invalid-move/);assert.throws(()=>move(a,"missing",0,0));assert.throws(()=>move(a,"hub",.1,0));});
test("bad snapshots rejected",()=>{assert.throws(()=>validate({...initial(),revision:-1}));assert.throws(()=>validate({...initial(),buildings:[]}));assert.throws(()=>validate({...initial(),buildings:[...initial().buildings,{id:"hub",x:1,z:1}]}));});
