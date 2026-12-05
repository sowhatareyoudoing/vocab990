// Run with root Playwright installed and Vite dev server running.
import test from "node:test";
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
for(const [name,engine] of Object.entries({chromium,webkit})){
  test(name+" app and web storage smoke",{timeout:60000},async()=>{
    const browser=await engine.launch();
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
      await page.goto(url);
      await page.getByRole("status").filter({hasText:"합성 기지 준비 완료"}).waitFor();
      await page.locator(".stage canvas").waitFor();
      assert.equal(await page.locator("[role=alert]").count(),0);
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
      assert.equal(result,true);
      await page.reload();
      await page.getByRole("status").filter({hasText:"합성 기지 준비 완료"}).waitFor();
      assert.equal(await page.locator("[role=alert]").count(),0);
    }finally{await browser.close();}
  });
}
