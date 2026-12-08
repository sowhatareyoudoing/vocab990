import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs/promises";import {createHash} from "node:crypto";import {chromium,webkit} from "../arch-01/node_modules/playwright/index.mjs";import {serve} from "./server.mjs";import pin from "../pwa-preview-integrated-01/asset-pin.json" with {type:"json"};import {project} from "../alpha-world/adapter.mjs";import assets from "../alpha-world/assets.json" with {type:"json"};
const dir=new URL("voxel-compat-evidence/",import.meta.url);await fs.mkdir(dir,{recursive:true});
const hash=b=>createHash("sha256").update(b).digest("hex"),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const candidate=await fs.readFile(new URL("../../.voxel-candidate/wor12d/design/alpha06-voxel-prototype/research-l1-v2.glb",import.meta.url));
assert.equal(hash(candidate),"fd115b7c3147ed56df96dd7182a99dc20b3d416b6618b605bcd4429fad9ca5a4");assert.equal(blob(candidate),"66bc5bf217173c8f7f73f63e09bfecd029f0050a");
const read=(p,slot="primary")=>p.evaluate(n=>new Promise((resolve,reject)=>{const r=indexedDB.open(n,1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction("trial","readonly"),q=t.objectStore("trial").get("aggregate");t.oncomplete=()=>{d.close();resolve(q.result)};t.onabort=()=>{d.close();reject(t.error)};};}),"wor12d-alpha05-core-v1-"+slot);
async function run(engine,name){
 const host=await serve();let browser;
 try{
 browser=await engine.launch(name==="chromium"?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});let activeCandidate=false,hits=0;await c.route("**/models/std-research-l1.glb",async route=>{if(!activeCandidate)return route.continue();hits++;await route.fulfill({status:200,contentType:"model/gltf-binary",body:candidate});});const p=await c.newPage();p.on("dialog",d=>d.accept());const errors=[];p.on("pageerror",e=>errors.push(String(e)));await p.goto(host.url+"?qa=1");
 const wait=async(id,value)=>p.waitForFunction(([id,value])=>document.getElementById(id).textContent===String(value),[id,value],{timeout:60000});
 const rev=n=>wait("revision",n),click=async(s,n)=>{await p.locator(s).click();if(n!==undefined)await rev(n)},action=async(s,n)=>{await p.locator("#actions button").filter({hasText:s}).click();await rev(n)};
 await p.waitForFunction(()=>window.trial);await click("#create");await p.waitForFunction(()=>trial.get());await rev(0);
 // Verify every GLB byte delivered by the local app, not just a model count.
 for(const a of pin.assets){const resp=await p.request.get(host.url+"models/"+a.id+".glb");assert.equal(resp.status(),200);const bytes=await resp.body();assert.equal(bytes.length,a.bytes);assert.equal(blob(bytes),a.gitBlobSha);}
 let camera=null;const stages=[];
 async function start3d(){await click("#show-3d");await wait("graphics","GLB 19/19");await p.locator("#scene canvas[data-qa]").waitFor({timeout:60000});}
 async function frame(label,slot="primary"){
  await click("#clear-selection");await click("#reset-camera");
  const r=await read(p,slot),w=project(r.snapshot.world,assets);
  const cv=p.locator("#scene canvas");await cv.scrollIntoViewIfNeeded();
  const qa=JSON.parse(await cv.getAttribute("data-qa"));
  assert.deepEqual(qa.loaded.slice().sort(),pin.assets.map(a=>a.id).sort());
  assert.deepEqual(qa.instances,Object.fromEntries(w.buildings.map(b=>[b.instanceId,b.assetId])));
  for(const b of w.buildings){assert.deepEqual(qa.transforms[b.instanceId].position,b.pivot);assert.equal(qa.transforms[b.instanceId].rotationY,b.turn*Math.PI/2);}
  assert(qa.calls>0&&qa.triangles>0);
  if(camera===null)camera=qa.cameraState;else assert.deepEqual(qa.cameraState,camera,"fixed camera/viewport");
  // Integer-aligned capture only: keep the canvas buffer/scale unchanged, move the scene
  // temporarily above the page to avoid fractional CSS document coordinates and occlusion.
  const previous=await p.locator("#scene").evaluate(el=>{const old=el.getAttribute("style"),w=el.clientWidth,h=el.clientHeight;Object.assign(el.style,{position:"fixed",left:"31px",top:"100px",width:w+"px",height:h+"px",zIndex:"1000",background:"#080e19"});return old;});
  let png;try{const rect=await cv.boundingBox();assert.deepEqual([rect.x,rect.y,rect.width,rect.height],[31,100,...camera.buffer]);png=await cv.screenshot({animations:"disabled"});await fs.writeFile(new URL(name+"-"+label+".png",dir),png);}finally{await p.locator("#scene").evaluate((el,old)=>{if(old===null)el.removeAttribute("style");else el.setAttribute("style",old);},previous);}
  const pix=await p.evaluate(async url=>{const im=new Image();im.src=url;await im.decode();const cv=document.createElement("canvas");cv.width=im.naturalWidth;cv.height=im.naturalHeight;const x=cv.getContext("2d");x.drawImage(im,0,0);const a=x.getImageData(0,0,cv.width,cv.height).data;let bright=0,black=0;const colors=new Set();for(let i=0;i<a.length;i+=4){const m=Math.max(a[i],a[i+1],a[i+2]);if(m>=80)bright++;if(m<=5)black++;colors.add((a[i]>>4)*256+(a[i+1]>>4)*16+(a[i+2]>>4));}return {width:cv.width,height:cv.height,bright:bright/(cv.width*cv.height),black:black/(cv.width*cv.height),colors:colors.size};},"data:image/png;base64,"+png.toString("base64"));
  assert(pix.bright>=.02&&pix.colors>=12&&pix.black<.95,"blank frame "+label+JSON.stringify(pix));assert.deepEqual([pix.width,pix.height],camera.buffer);
  const image=name+"-"+label+".png";await fs.writeFile(new URL(image,dir),png);
  const entry={label,slot,revision:r.snapshot.revision,credits:r.snapshot.world.credits,recalls:r.snapshot.events.length,image,sha256:hash(png),pixels:pix,qa};stages.push(entry);console.log("ALPHA05_FRAME "+JSON.stringify({engine:name,label,revision:entry.revision,sha256:entry.sha256,pixels:pix,instances:Object.keys(qa.instances).length}));return entry;
 }
 await start3d();const old=await frame("00-original");const genesis=await read(p);assert.equal(hits,0);
 activeCandidate=true;await p.reload();await p.waitForFunction(()=>window.trial?.get());await rev(0);await start3d();const initial=await frame("01-initial");assert(hits>0);assert.deepEqual(await read(p),genesis);assert.notEqual(initial.sha256,old.sha256);assert.equal(initial.qa.triangles-old.qa.triangles,446);
 async function pick(id){const cv=p.locator("#scene canvas");await cv.scrollIntoViewIfNeeded();const q=JSON.parse(await cv.getAttribute("data-qa"));assert(q.picks[id],"no candidate pick point "+id);await cv.click({position:{x:q.picks[id][0],y:q.picks[id][1]}});await p.waitForFunction(id=>document.querySelector("#world-list button[data-id='"+id+"']")?.getAttribute("aria-pressed")==="true",id);await click("#clear-selection");}
 await pick("bld_0000000000000003");await click("#virtual-resume");await action("시험 학습 시작",1);let n=1;
 for(let i=0;i<10;i++){await action("확인",++n);await action("회상 시도",++n);await action("Good",++n);}
 const learned=await frame("02-learned");assert.equal(learned.credits,10);assert.equal(learned.recalls,10);assert.equal(learned.sha256,initial.sha256);
 await click("#build",++n);const built=await read(p),target=built.snapshot.world.buildings.at(-1).instanceId;const before=await frame("03-built-l1");assert.equal(before.qa.instances[target],"std-research-l1");assert.notEqual(before.sha256,initial.sha256);await pick(target);assert.deepEqual(await read(p),built);
 await action("세션 종료",++n);await click("#virtual-advance");await action("시험 학습 시작",++n);for(let i=0;i<10;i++){await action("회상 시도",++n);await action("Good",++n);}
 await p.locator("#world-list button[data-id='"+target+"']").click();const preUpgrade=await read(p);await click("#upgrade",++n);assert.equal(n,55);const final=await read(p);const after=await frame("04-upgraded-l2");assert.equal(after.qa.instances[target],"std-research-l2");assert.equal(after.credits,0);assert.notEqual(after.sha256,before.sha256);assert.equal(preUpgrade.snapshot.world.credits,10);assert.equal(final.snapshot.world.buildings.length,7);assert.equal(final.snapshot.world.ledger.filter(x=>x.kind==="upgrade").length,1);assert.equal(after.qa.transforms[target].position.join(","),before.qa.transforms[target].position.join(","));
 await p.reload();await p.waitForFunction(()=>window.trial?.get());await rev(55);assert.deepEqual(await read(p),final);await start3d();const reopened=await frame("05-reopened");assert.equal(reopened.sha256,after.sha256);
 const dl=p.waitForEvent("download");await click("#backup");const download=await dl;const raw=await fs.readFile(await download.path());assert.deepEqual(await read(p),final);await p.locator("#file").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:raw});await p.waitForFunction(()=>!document.querySelector("#restore").disabled);await click("#restore");await wait("message","별도 복원 완료");const restored=await read(p,"restored");assert.deepEqual(restored.snapshot,final.snapshot);assert.deepEqual(restored.journal,final.journal);assert.notEqual(restored.slotId,final.slotId);assert.deepEqual(await read(p),final);
 await p.goto(host.url+"?slot=restored&qa=1");await p.waitForFunction(()=>window.trial?.get());await rev(55);await start3d();const restoredFrame=await frame("06-restored","restored");assert.equal(restoredFrame.sha256,after.sha256);
 // Simulated graphics context loss only; no journal or balance change.
 await p.locator("#scene canvas").evaluate(cv=>cv.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));await wait("graphics","3D 이용 불가 · 지도 사용 가능");assert.equal(await p.locator("#map button").count(),7);assert.deepEqual(await read(p,"restored"),restored);assert.deepEqual(await read(p),final);
 await start3d();const recovered=await frame("07-graphics-recovered","restored");assert.equal(recovered.sha256,after.sha256);assert.deepEqual(errors,[]);
 const report={engine:name,candidateHits:hits,candidateSHA256:hash(candidate),assets:19,stages,comparison:{sameCamera:true,learningUnchanged:true,buildChanged:true,upgradeChanged:true,reloadEqual:true,restoreEqual:true,recoveryEqual:true},target,recalls:20,revision:55,graphicsFallback:true,recordUnchanged:true};await fs.writeFile(new URL(name+"-report.json",dir),JSON.stringify(report,null,2));console.log("ALPHA06_COMPAT_PASS "+JSON.stringify({engine:name,candidateHits:hits,assets:19,frames:stages.length,revision:55,recalls:20,target,sameCamera:true,pixelChanges:true,reloadEqual:true,restoreEqual:true,graphicsFallback:true}));await c.close();
 }finally{await browser?.close();await new Promise(resolve=>host.server.close(resolve));}
}
test("Chromium isolated V2 route",{timeout:240000},()=>run(chromium,"chromium"));test("WebKit isolated V2 route",{timeout:240000},()=>run(webkit,"webkit"));
