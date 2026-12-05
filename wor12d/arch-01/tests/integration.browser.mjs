import test from "node:test";
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
const info=p=>p.locator("canvas").evaluate(c=>JSON.parse(c.dataset.qa));
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" GLB integration",{timeout:90000},async()=>{
 const browser=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 try{
 const p=await browser.newPage({viewport:{width:1000,height:900}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url+"/integration.html?qa=1");
 await p.getByRole("status").filter({hasText:"GLB 6/6 준비 완료"}).waitFor();
 const d=await info(p);assert.equal(d.camera,"orthographic");assert.equal(d.loaded.length,6);assert.ok(d.triangles>=696);
 const b=await p.locator("canvas").boundingBox(),q=d.points.research;await p.mouse.click(b.x+q[0],b.y+q[1]);
 await p.waitForFunction(()=>document.querySelector("#info").textContent.includes("선택: research"));
 await p.locator("#rotate").click();assert.match(await p.locator("#info").textContent(),/90°/);await p.locator("#save").click();
 await p.getByRole("status").filter({hasText:"저장 완료"}).waitFor();assert.match(await p.locator("#positions").textContent(),/research:3,4,1/);
 await p.locator("#width").fill("7");await p.locator("#resize").click();await p.getByRole("status").filter({hasText:"out-of-bounds"}).waitFor();
 await p.locator("#width").fill("10");await p.locator("#depth").fill("9");await p.locator("#resize").click();await p.getByRole("status").filter({hasText:"저장 완료"}).waitFor();
 const click=async key=>{const d=await info(p),b=await p.locator("canvas").boundingBox(),q=d.points[key];assert.ok(q&&q[0]>=0&&q[0]<b.width&&q[1]>=0&&q[1]<b.height);await p.mouse.click(b.x+q[0],b.y+q[1]);};
 await p.locator("#move").click();await click("hangar");await p.waitForFunction(()=>document.querySelector("#hint").textContent==="occupied");assert.ok(await p.locator("#save").isDisabled());
 await click("outside");await p.waitForFunction(()=>document.querySelector("#hint").textContent==="out-of-bounds");assert.ok(await p.locator("#save").isDisabled());
 await click("8,7");await p.waitForFunction(()=>document.querySelector("#hint").textContent==="배치 가능");await p.locator("#save").click();await p.waitForFunction(()=>document.querySelector("#positions").textContent.includes("research:8,7,1"));
 await p.reload();await p.getByRole("status").filter({hasText:"GLB 6/6 준비 완료"}).waitFor();assert.equal(await p.locator("#width").inputValue(),"10");assert.match(await p.locator("#positions").textContent(),/research:8,7,1/);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
