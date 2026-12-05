import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" ARCH03 real loop, zero receipts, CAS/abort and old storage isolation",{timeout:180000},async()=>{
 const b=await engine.launch(name==="chromium"&&process.env.CI?{args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]}:{});
 try{
 const p=await b.newPage({viewport:{width:1000,height:900}});await p.clock.setFixedTime(new Date("2026-12-05T00:00:00+09:00"));await p.goto(url+"/core-loop.html");
 const status=p.getByRole("status");await status.filter({hasText:"통합 저장소 준비"}).waitFor();
 const click=n=>p.getByRole("button",{name:n,exact:true}).click();const credits=n=>p.getByTestId("credits").filter({hasText:"Credits "+n}).waitFor();const wr=n=>p.getByTestId("world-revision").filter({hasText:"world rev "+n}).waitFor();
 const seedOld=await p.evaluate(async()=>{const old2=await import("/src/slice/store.mjs"),old3=await import("/src/learn/store.mjs");const a=await old2.openStore(),b=await old3.openStore();await a.init();await b.init();const c={eventId:"evt_0000000000000010",cardId:"crd_0000000000000001",contentRevision:1,occurredAtMs:Date.now(),grade:"good"};const x=(await a.execute(0,{id:"cmd_0000000000000010",kind:"recall",event:c})).snapshot;await b.execute(0,{id:"cmd_0000000000000011",kind:"start"});await b.execute(1,{id:"cmd_0000000000000012",kind:"expose",cardId:c.cardId});await b.execute(2,{id:"cmd_0000000000000013",kind:"prepare",cardId:c.cardId,unaided:true});const y=(await b.execute(3,{id:"cmd_0000000000000014",kind:"recall",attemptId:"cmd_0000000000000013",event:c})).snapshot;a.close();b.close();return [x,y];});
 await click("학습 시작");await click("세션 시작");
 for(let i=1;i<=10;i++){await click("최초 노출 완료");await click("회상 시도 후 정답 보기");await click("Good");await wr(i);}
 await credits(10);await click("세계");await p.getByTestId("model-status").filter({hasText:"GLB 6/6"}).waitFor();await click("건설 (10 Credits)");await wr(11);await credits(0);
 await p.getByRole("combobox",{name:"건축물 선택"}).selectOption("bld_0000000000000003");await p.getByRole("spinbutton",{name:"X",exact:true}).fill("3");await p.getByRole("spinbutton",{name:"Z",exact:true}).fill("3");await click("이동");await wr(12);await click("90° 회전");await wr(13);await credits(0);
 await p.reload();await status.filter({hasText:"통합 저장소 준비"}).waitFor();await wr(13);await click("세계");await p.getByTestId("buildings").filter({hasText:"7개"}).waitFor();await click("통계");assert.equal(await p.getByTestId("recalls").textContent(),"학습 이벤트 10");
 const oldAfter=await p.evaluate(async()=>{const old2=await import("/src/slice/store.mjs"),old3=await import("/src/learn/store.mjs");const a=await old2.openStore(),b=await old3.openStore();const x=await a.load(),y=await b.load();a.close();b.close();return [x,y];});assert.deepEqual(oldAfter,seedOld);
 // Exercise paid upgrade and expansion via UI using deterministic test-clock advancement, never synthetic currency injection.
 async function nextStudyDay(){
  await click("학습");await click("세션 종료");await p.getByRole("button",{name:"세션 시작",exact:true}).waitFor();
  const time=await p.evaluate(async()=>{const {openStore}=await import("/src/core-loop/store.mjs");const d=await openStore();try{const s=await d.load();return Math.max(Date.now()+86400000,...Object.values(s.states).map(st=>st.due));}finally{d.close();}});
  await p.clock.setFixedTime(new Date(time));await click("세션 시작");
 }
 await nextStudyDay();
 for(let i=14;i<=23;i++){await click("회상 시도 후 정답 보기");await click("Good");await wr(i);}
 await credits(10);await click("세계");await p.getByRole("combobox",{name:"건축물 선택"}).selectOption("bld_0000000000000003");await click("업그레이드");await wr(24);await credits(0);
 assert.match(await p.getByRole("combobox",{name:"건축물 선택"}).locator("option:checked").textContent(),/Lv 2/);
 await nextStudyDay();
 for(let i=25;i<=31;i++){await click("회상 시도 후 정답 보기");await click("Good");await wr(i);}
 await credits(7);await click("세계");await click("영역 확장");await wr(32);await credits(0);
 await p.reload();await status.filter({hasText:"통합 저장소 준비"}).waitFor();await wr(32);
 const final=await p.evaluate(async()=>{const {openStore}=await import("/src/core-loop/store.mjs");const d=await openStore();try{const s=await d.load();return {width:s.world.width,depth:s.world.depth,level:s.world.buildings.find(b=>b.instanceId==="bld_0000000000000003").level,credits:s.world.credits,events:s.events.length};}finally{d.close();}});
 assert.deepEqual(final,{width:9,depth:7,level:2,credits:0,events:27});
 const result=await p.evaluate(async()=>{
 const {openStore}=await import("/src/core-loop/store.mjs"),{backup}=await import("/src/core-loop/transaction.mjs"),{catalog}=await import("/src/core-loop/content.mjs");
 const name="core-fault-"+Date.now();let now=1000000;const clock=()=>now,cardId=catalog.keys().next().value;let i=0;const id=p=>p+"_"+(++i).toString(16).padStart(16,"0");const cmd=(kind,fields={})=>({id:id("cmd"),kind,...fields});
 const a=await openStore(name,{clock}),b=await openStore(name,{clock});let s=await a.init();const doIt=async c=>{s=(await a.execute(s.revision,c)).snapshot;};
 await doIt(cmd("start"));await doIt(cmd("expose",{cardId}));const prep=cmd("prepare",{cardId,unaided:true});await doIt(prep);
 const recall=(p,grade)=>cmd("recall",{attemptId:p.id,event:{eventId:id("evt"),cardId,contentRevision:1,occurredAtMs:now,grade}});const c=recall(prep,"again"),before=s;
 const fault=await openStore(name,{clock,afterPut:t=>t.abort()});let rejected=false;try{await fault.execute(s.revision,c);}catch{rejected=true;}const unchanged=await a.load();const absent=await a.readback(c);
 const race=await Promise.allSettled([a.execute(s.revision,c),b.execute(s.revision,cmd("end"))]);s=await a.load();const dup=await b.execute(before.revision,c);
 now+=600000;const p2=cmd("prepare",{cardId,unaided:true});await doIt(p2);await doIt(recall(p2,"good"));const zero=s.world.credits===1&&s.world.journal.length===2&&s.world.ledger.length===1;
 // Fill the rest of the day's ten fresh cards; build from ten actual credits.
 for(const cardId of [...catalog.keys()].slice(1,10)){await doIt(cmd("expose",{cardId}));const p3=cmd("prepare",{cardId,unaided:true});await doIt(p3);await doIt(cmd("recall",{attemptId:p3.id,event:{eventId:id("evt"),cardId,contentRevision:1,occurredAtMs:now,grade:"good"}}));}
 const build=cmd("world",{expectedWorldRevision:s.world.revision,payload:{kind:"build",instanceId:id("bld"),typeId:"research",x:0,z:0,turn:0}});build.payload.commandId=build.id;const beforeBuild=s;let buildRejected=false;try{await fault.execute(s.revision,build);}catch{buildRejected=true;}const afterFault=await a.load();await doIt(build);
 const target=await openStore(name+"-restore",{clock});const restored=await target.restoreEmpty(backup(s));let refused=false;try{await target.restoreEmpty(backup(before));}catch{refused=true;}
 a.close();b.close();fault.close();target.close();return {rejected,unchanged:JSON.stringify(unchanged)===JSON.stringify(before),absent:absent===null,winner:race[0].status,loser:race[1].status,dup:dup.status,zero,buildRejected,buildUnchanged:JSON.stringify(beforeBuild)===JSON.stringify(afterFault),credits:s.world.credits,buildings:s.world.buildings.length,restored:restored.revision===s.revision,refused};
 });
 assert.deepEqual(result,{rejected:true,unchanged:true,absent:true,winner:"fulfilled",loser:"rejected",dup:"duplicate",zero:true,buildRejected:true,buildUnchanged:true,credits:0,buildings:7,restored:true,refused:true});
 }finally{await b.close();}
});
