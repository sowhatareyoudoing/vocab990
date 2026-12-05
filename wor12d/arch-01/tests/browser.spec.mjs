import test from "node:test";
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
const ready=async page=>{
  await page.getByRole("status").filter({hasText:"합성 기지 준비 완료"}).waitFor();
  await page.waitForFunction(()=>{const c=document.querySelector(".stage canvas");return c?.dataset.qa&&JSON.parse(c.dataset.qa).points.hub;});
  assert.equal(await page.locator("[role=alert]").count(),0);
};
const diagnostics=page=>page.locator(".stage canvas").evaluate(c=>JSON.parse(c.dataset.qa));
async function point(page,key,touch=false){
  const canvas=page.locator(".stage canvas"),info=await diagnostics(page),p=info.points[key],b=await canvas.boundingBox();
  assert.ok(p&&b&&p[0]>=0&&p[1]>=0&&p[0]<b.width&&p[1]<b.height,"projected point outside viewport: "+key);
  if(touch)await page.touchscreen.tap(b.x+p[0],b.y+p[1]);else await page.mouse.click(b.x+p[0],b.y+p[1]);
}
const textIs=(page,id,value)=>page.waitForFunction(([id,value])=>document.querySelector('[data-testid="'+id+'"]')?.textContent===value,[id,value]);
const changed=(page,field,before)=>page.waitForFunction(([field,before])=>JSON.stringify(JSON.parse(document.querySelector(".stage canvas").dataset.qa)[field])!==JSON.stringify(before),[field,before]);
for(const [name,engine] of Object.entries({chromium,webkit})){
  test(name+" actual canvas interaction and persistence",{timeout:90000},async()=>{
    const browser=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
    try{
      const page=await browser.newPage({viewport:{width:1000,height:900}});
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.goto(url+"/?qa=1");await ready(page);assert.equal((await diagnostics(page)).webgl2,true);
      await point(page,"hub");await textIs(page,"selected","hub");
      await page.getByRole("button",{name:"이동 위치 선택"}).click();
      const save=page.getByRole("button",{name:"선택한 건물 이동 · 저장"});
      await point(page,"lab");await textIs(page,"target","7, 5");assert.ok(await save.isDisabled());
      await point(page,"8,8");await textIs(page,"target","8, 8");assert.ok(await save.isEnabled());
      await point(page,"outside");await textIs(page,"target","—");assert.ok(await save.isDisabled());
      await point(page,"8,8");await textIs(page,"target","8, 8");await save.click();
      await page.getByRole("status").filter({hasText:"저장 완료"}).waitFor();await textIs(page,"revision","1");
      assert.match(await page.getByTestId("positions").textContent(),/hub:8,8/);
      await page.reload();await ready(page);await textIs(page,"revision","1");assert.match(await page.getByTestId("positions").textContent(),/hub:8,8/);
      const b=await page.locator(".stage canvas").boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
      let old=await diagnostics(page);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+30,{steps:12});await page.mouse.up();await changed(page,"camera",old.camera);await textIs(page,"selected","—");
      old=await diagnostics(page);await page.mouse.move(x,y);await page.mouse.down({button:"right"});await page.mouse.move(x+35,y+20,{steps:8});await page.mouse.up({button:"right"});await changed(page,"target",old.target);
      old=await diagnostics(page);await page.mouse.wheel(0,-220);await changed(page,"camera",old.camera);
      const result=await page.evaluate(async()=>{
        const {openWeb}=await import("/src/storage.mjs");
        const {initial,move}=await import("/src/world.mjs");
        const name="wor12d-arch01-test-"+crypto.randomUUID();
        const a=await openWeb(name),b=await openWeb(name);
        try{
          if(await a.load()!==null)throw Error("not empty");
          await a.commit(null,initial());const s=await b.load();
          await a.commit(0,move(s,"hub",0,0));
          let conflict=false;try{await b.commit(0,move(s,"lab",1,1));}catch(e){conflict=e.message==="revision-conflict";}
          if(!conflict)throw Error("CAS failed");
          const c=await openWeb(name);
          try{if((await c.load()).buildings[0].x!==0)throw Error("reopen failed");}finally{c.close();}
          return true;
        }finally{a.close();b.close();indexedDB.deleteDatabase(name);}
      });
      assert.equal(result,true);assert.deepEqual(errors,[]);
      const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
      await mobile.goto(url+"/?qa=1");await ready(mobile);await point(mobile,"hub",true);await textIs(mobile,"selected","hub");
      await mobile.close();
    }finally{await browser.close();}
  });
}
