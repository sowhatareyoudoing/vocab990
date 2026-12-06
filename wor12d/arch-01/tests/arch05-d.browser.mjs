import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "vite";
import {chromium,webkit} from "playwright";
import {openRevisionJournal} from "../src/arch05-revision/sqlite.mjs";
import {footprint} from "../../world-01/engine.mjs";
const port=5187,url="http://127.0.0.1:"+port+"/core-loop.html?journal=1&qa=1";
async function start(path,mode){
 process.env.WOR12D_ARCH05_DB=path;process.env.WOR12D_ARCH05_MODE=mode;
 const s=await createServer({server:{host:"127.0.0.1",port,strictPort:true}});
 await s.listen();return s;
}
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" D exact six Blender GLBs, real pointer selection, actual format502 learn/build/reopen",{timeout:180000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-d-ui-")),path=join(dir,"journal.db");let server,browser;
 try{
 server=await start(path,"create");browser=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 const p=await browser.newPage({viewport:{width:1000,height:900}});const click=n=>p.getByRole("button",{name:n,exact:true}).click();
 const status=p.getByRole("status"),wr=n=>p.getByTestId("world-revision").filter({hasText:new RegExp("^world rev "+n+"$")}).waitFor(),credits=n=>p.getByTestId("credits").filter({hasText:new RegExp("^Credits "+n+"$")}).waitFor();
 const load=()=>p.evaluate(async()=>{const res=await fetch("/__wor12d_arch05/load",{method:"POST",headers:{"Content-Type":"application/json","X-WOR12D-Local":"synthetic-test"},body:"{}"});const o=await res.json();if(!o.ok)throw Error(o.error);return o.value;});
 await p.goto(url);await status.filter({hasText:"통합 저장소 준비"}).waitFor();assert.match(await p.locator("header").textContent(),/SQLite 502/);
 await click("학습 시작");await click("세션 시작");
 for(let i=1;i<=10;i++){await click("최초 노출 완료");await click("회상 시도 후 정답 보기");await click("Good");await wr(i);}
 await credits(10);await click("세계");await p.getByTestId("model-status").filter({hasText:"GLB 6/6"}).waitFor();
 const canvas=p.locator(".stage canvas"),qa=async()=>JSON.parse(await canvas.getAttribute("data-qa"));
 await p.waitForFunction(()=>document.querySelector(".stage canvas")?.dataset.qa);
 const q0=await qa();assert.deepEqual(q0.loaded.slice().sort(),["bio","command","data","hangar","power","research"]);assert.equal(q0.triangles,1392);assert.equal(q0.calls,37);
 // Select using the actual raycast against nested Blender meshes, not the dropdown.
 const pick=async id=>{await p.waitForFunction(id=>{const q=document.querySelector(".stage canvas")?.dataset.qa;return q&&JSON.parse(q).picks[id];},id);const xy=(await qa()).picks[id];await canvas.click({position:{x:xy[0],y:xy[1]}});await p.waitForFunction(id=>document.querySelector('select[aria-label="건축물 선택"]')?.value===id,id);};
 const coord=async(x,z)=>{await p.getByRole("spinbutton",{name:"X",exact:true}).fill(String(x));await p.getByRole("spinbutton",{name:"Z",exact:true}).fill(String(z));};
 const original="bld_0000000000000003";
 await pick(original);await coord(0,0);await click("건설 (10 Credits)");await wr(11);await credits(0);
 let s=await load();const created=s.world.buildings.at(-1).instanceId;assert.notEqual(created,original);assert.equal(s.world.buildings.filter(b=>b.typeId==="research").length,2);
 await pick(created);await coord(2,3);await click("이동");await wr(12);await click("90° 회전");await wr(13);
 s=await load();assert.deepEqual(s.world.buildings.find(b=>b.instanceId===created),{instanceId:created,typeId:"research",x:2,z:3,turn:1,level:1});assert.deepEqual(footprint("research",1),[1,2]);assert.equal(s.world.buildings.find(b=>b.instanceId===original).turn,0);
 await pick(original);await coord(3,3);await click("이동");await wr(14);
 const stable=await load();
 // Ordinary invalid placement rejected; neither revision nor credits move.
 for(const [x,z,reason] of [[0,1,"occupied"],[8,0,"out-of-bounds"]]){
  await pick(created);await coord(x,z);await click("이동");await status.filter({hasText:reason}).waitFor();assert.deepEqual(await load(),stable);await click("상태 다시 읽기");await status.filter({hasText:"저장된 상태 확인"}).waitFor();
 }
 assert.equal(stable.events.length,10);assert.equal(stable.world.credits,0);assert.equal(stable.world.buildings.length,7);
 const q1=await qa();assert.equal(q1.triangles,1476);assert.equal(q1.calls,44); // 43 model/board calls + one selected outline
 await p.getByRole("combobox",{name:"건축물 선택"}).selectOption("");await p.waitForFunction(()=>JSON.parse(document.querySelector(".stage canvas").dataset.qa).calls===43);assert.equal((await qa()).triangles,1476);
 await p.reload();await status.filter({hasText:"통합 저장소 준비"}).waitFor();await wr(14);await click("세계");await p.getByTestId("model-status").filter({hasText:"GLB 6/6"}).waitFor();await pick(created);assert.deepEqual(await load(),stable);
 // Stop the dev server and close the actual journal connection, then reopen
 // the same file explicitly as existing. No IDB or fallback path.
 await server.close();server=null;const db=openRevisionJournal(path);let anchor,raw;try{assert.deepEqual(await db.load(),stable);anchor=await db.receipt();raw=await db.exportBackup();}finally{db.close();}
 server=await start(path,"existing");await p.reload();await status.filter({hasText:"통합 저장소 준비"}).waitFor();await wr(14);await click("세계");await p.getByTestId("model-status").filter({hasText:"GLB 6/6"}).waitFor();await pick(created);assert.deepEqual(await load(),stable);
 await server.close();server=null;const reopened=openRevisionJournal(path,{anchor});try{assert.equal(await reopened.exportBackup(),raw);assert.deepEqual(await reopened.load(),stable);}finally{reopened.close();}
 console.log("ARCH05_D_UI "+JSON.stringify({engine:name,events:stable.events.length,worldRevision:stable.world.revision,buildings:stable.world.buildings.length,credits:stable.world.credits,initialTriangles:q0.triangles,finalTriangles:q1.triangles,initialCalls:q0.calls,finalCalls:q1.calls,storage:"SQLite format502",anchor}));
 }finally{await browser?.close();await server?.close();delete process.env.WOR12D_ARCH05_DB;delete process.env.WOR12D_ARCH05_MODE;rmSync(dir,{recursive:true,force:true});}
});
