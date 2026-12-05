import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" actual Blender GLB six-model render, pivot, pick and rotation",{timeout:90000},async()=>{
 const b=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 try{const p=await b.newPage({viewport:{width:1000,height:900}});await p.goto(url+"/blender-spike.html?qa=1");const status=p.getByRole("status");await status.filter({hasText:"GLB 6/6"}).waitFor();const canvas=p.locator("canvas");const qa=async()=>JSON.parse(await canvas.getAttribute("data-qa"));
 const a=await qa();assert.equal(a.loaded.length,6);assert.equal(a.triangles,1392);assert.ok(a.calls>=36);assert.equal(a.camera,"orthographic");
 const id="bld_0000000000000003",before=a.points[id];await p.getByRole("button",{name:"Move research"}).click();await status.filter({hasText:"rev 1"}).waitFor();const m=await qa();assert.notDeepEqual(m.points[id],before);
 await p.getByRole("button",{name:"Rotate research"}).click();await status.filter({hasText:"rev 2"}).waitFor();const rotated=await qa();assert.notDeepEqual(rotated.points[id],m.points[id]);assert.equal(rotated.triangles,1392);
 const missing=await p.evaluate(async()=>{const r=await fetch("/blender-assets/command-baseline.glb");return r.headers.get("content-type");});assert.ok(!missing?.includes("model/gltf-binary"));
 await p.getByRole("button",{name:"Reset scene"}).click();await status.filter({hasText:"rev 0"}).waitFor();assert.deepEqual((await qa()).points[id],before);
 console.log("ARCH04_BLENDER",name,JSON.stringify({triangles:a.triangles,drawCalls:a.calls,models:a.loaded}));
 }finally{await b.close();}
});
