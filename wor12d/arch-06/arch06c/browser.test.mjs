import test from "node:test";import assert from "node:assert/strict";
import {preview} from "../../arch-01/node_modules/vite/dist/node/index.js";
import {chromium,webkit} from "../../arch-01/node_modules/playwright/index.mjs";
const expected={events:10,credits:0,buildings:7,mode:"memory-only"};
async function run(engine,name,body){
 const server=await preview({preview:{host:"127.0.0.1",port:5196,strictPort:true}});let browser;
 try{browser=await engine.launch(name==="chromium"?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 const page=await browser.newPage({viewport:{width:390,height:844}});await body(page);
 }finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
}
const wait=async(page,state)=>page.locator("#render-status[data-state='"+state+"']").waitFor();
async function learning(page){await page.locator("#run").click();assert.deepEqual(JSON.parse(await page.locator("#result").textContent()),expected);await page.locator("#native").click();assert.equal(await page.locator("#native-result").textContent(),"native unavailable; no fallback");}
async function rendered(page){await wait(page,"ready");const q=JSON.parse(await page.locator("canvas").getAttribute("data-qa"));assert.equal(q.loaded.length,6);assert.equal(q.triangles,1476);assert.equal(q.calls,43);assert.equal(await page.locator("#scene canvas").count(),1);assert.deepEqual(JSON.parse(await page.locator("#result").textContent()),expected);}
test("Chromium real context loss, learning while failed, retry projects same state",{timeout:90000},async()=>run(chromium,"chromium",async page=>{
 await page.goto("http://127.0.0.1:5196/?qa=1");await wait(page,"ready");
 const original=JSON.parse(await page.locator("canvas").getAttribute("data-qa"));assert.equal(original.loaded.length,6);assert.equal(original.triangles,1392);assert.equal(original.calls,37);
 await page.locator("canvas").evaluate(c=>{const gl=c.getContext("webgl2"),ext=gl.getExtension("WEBGL_lose_context");if(!ext)throw Error("actual loss extension unavailable");ext.loseContext();});
 await wait(page,"failed");await page.locator("#scene canvas").waitFor({state:"detached"});await learning(page);
 await page.locator("#retry-render").click();await rendered(page);
 console.log("ARCH06C_CONTEXT_LOSS actual extension, 10 recalls/build while failed, fresh canvas, unchanged state");
}));
test("WebKit controlled shader allocation failure and recovery",{timeout:90000},async()=>run(webkit,"webkit",async page=>{
 await page.addInitScript(()=>{const original=WebGL2RenderingContext.prototype.createShader;let once=true;WebGL2RenderingContext.prototype.createShader=function(...args){if(once){once=false;return null;}return original.apply(this,args);};});
 await page.goto("http://127.0.0.1:5196/?qa=1");await wait(page,"failed");assert.match(await page.locator("#render-diagnostics").textContent(),/createShader returned null/);await learning(page);
 await page.locator("#retry-render").click();await rendered(page);
 console.log("ARCH06C_SHADER controlled null createShader fault, 10 recalls/build while failed, retry actual GLB6/6");
}));
test("Chromium missing GLB startup and retry",{timeout:90000},async()=>run(chromium,"chromium",async page=>{
 let blocked=true;await page.route("**/blender-assets/research.glb",route=>blocked?route.abort():route.continue());
 await page.goto("http://127.0.0.1:5196/?qa=1");await wait(page,"failed");await learning(page);blocked=false;
 await page.locator("#retry-render").click();await rendered(page);
 console.log("ARCH06C_ASSET actual blocked request, learning independent, retry GLB6/6");
}));
