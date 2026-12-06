import test from "node:test";import assert from "node:assert/strict";
import {preview} from "../arch-01/node_modules/vite/dist/node/index.js";
import {chromium,webkit} from "../arch-01/node_modules/playwright/index.mjs";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" bundled offline-capable web proof",{timeout:90000},async()=>{
 const server=await preview({preview:{host:"127.0.0.1",port:5196,strictPort:true}});let browser;
 try{
 browser=await engine.launch(name==="chromium"?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 const page=await browser.newPage({viewport:{width:390,height:844}});const external=[];
 await page.route("**/*",route=>{if(new URL(route.request().url()).hostname!=="127.0.0.1"){external.push(route.request().url());return route.abort();}return route.continue();});
 await page.goto("http://127.0.0.1:5196/?qa=1");await page.getByRole("status").filter({hasText:"GLB 6/6"}).waitFor();
 await page.locator("#run").click();await page.getByRole("status").filter({hasText:'"buildings":7'}).waitFor();
 assert.deepEqual(JSON.parse(await page.getByRole("status").textContent()),{events:10,credits:0,buildings:7,mode:"memory-only"});
 const q=JSON.parse(await page.locator("canvas").getAttribute("data-qa"));assert.equal(q.triangles,1476);assert.equal(q.calls,43);
 await page.locator("#native").click();assert.equal(await page.locator("#native-result").textContent(),"native unavailable; no fallback");assert.deepEqual(external,[]);
 console.log("ARCH06_WEB "+name+" 6 GLBs, 10 recalls, 7 buildings, 0 external requests, no native fallback");
 }finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
});
