import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" real FSRS UI, durable attempt, concurrent CAS and fault recovery",{timeout:90000},async()=>{
 const b=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 try{
 const p=await b.newPage({viewport:{width:1000,height:900}});await p.goto(url+"/slice.html");const status=p.getByRole("status");await status.filter({hasText:"FSRS 저장소 준비"}).waitFor();
 const click=n=>p.getByRole("button",{name:n,exact:true}).click();const rev=n=>p.getByTestId("revision").filter({hasText:"rev "+n}).waitFor();
 await click("학습 시작");await click("세션 시작");await rev(1);await click("최초 노출 완료");await rev(2);
 assert.equal(await p.locator(".learn").getByText("궤도",{exact:true}).count(),0);await click("회상 시도 후 정답 보기");await rev(3);
 await p.reload();await status.filter({hasText:"FSRS 저장소 준비"}).waitFor();await click("학습 시작");await click("Good");await rev(4);
 await click("통계");assert.equal(await p.getByTestId("recalls").textContent(),"학습 이벤트 1");
 await click("세계");await p.getByTestId("model-status").filter({hasText:"GLB 6/6"}).waitFor();
 const r=await p.evaluate(async()=>{
 const {openStore}=await import("/src/learn/store.mjs"),{backup}=await import("/src/learn/transaction.mjs"),{catalog}=await import("/src/slice/content.mjs");const name="learn-fault-"+Date.now(),clock=()=>1000000,opt={clock},cardId=catalog.keys().next().value;
 const cmd=(i,kind,fields={})=>({id:"cmd_"+String(i).padStart(16,"0"),kind,...fields});
 const a=await openStore(name,opt),b=await openStore(name,opt);await a.init();await a.execute(0,cmd(1,"start"));await a.execute(1,cmd(2,"expose",{cardId}));const prep=cmd(3,"prepare",{cardId,unaided:true});await a.execute(2,prep);
 const c=cmd(4,"recall",{attemptId:prep.id,event:{eventId:"evt_0000000000000001",cardId,contentRevision:1,occurredAtMs:clock(),grade:"good"}});
 const f=await openStore(name,{clock,afterPut:t=>t.abort()});let rejected=false;try{await f.execute(3,c);}catch{rejected=true;}f.close();const before=await a.load(),absent=await a.readback(c);
 const concurrent=await Promise.allSettled([a.execute(3,c),b.execute(3,cmd(5,"end"))]);const final=await a.load();
 // The first enqueued write must win; duplicate retries bypass stale expected revision.
 const same=await b.execute(3,c),read=await a.readback(c);a.close();b.close();const fresh=await openStore(name,opt),saved=await fresh.load();fresh.close();
 const target=await openStore(name+"-restore",opt);const restored=await target.restoreEmpty(backup(saved));let refused=false;try{await target.restoreEmpty(backup(before));}catch{refused=true;}target.close();
 return {rejected,before:before.revision,absent:absent===null,winner:concurrent[0].status,loser:concurrent[1].status,events:final.events.length,signals:final.signals.length,dup:same.status,read:read.status,saved:saved.revision,restored:restored.revision,refused,model:final.states[cardId].model};});
 assert.deepEqual(r,{rejected:true,before:3,absent:true,winner:"fulfilled",loser:"rejected",events:1,signals:1,dup:"duplicate",read:"duplicate",saved:4,restored:4,refused:true,model:"FSRS6-core-v0.2.0"});
 }finally{await b.close();}
});
