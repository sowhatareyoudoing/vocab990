import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "playwright";
const url=process.env.WOR12D_TEST_URL||"http://127.0.0.1:5173";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" C narrow keyboard focus after durable ack and clock recheck",{timeout:90000},async()=>{
 const b=await engine.launch();try{
 const p=await b.newPage({viewport:{width:320,height:568}});const T=Date.parse("2026-12-05T00:00:00+09:00");await p.clock.setFixedTime(new Date(T));await p.goto(url+"/core-loop.html");await p.getByRole("status").filter({hasText:"통합 저장소 준비"}).waitFor();
 const button=n=>p.getByRole("button",{name:n,exact:true});const active=()=>p.evaluate(()=>({text:document.activeElement?.textContent,tag:document.activeElement?.tagName}));
 const press=async(from,to,rev)=>{await button(from).focus();await p.keyboard.press("Enter");await p.getByTestId("revision").filter({hasText:new RegExp("^rev "+rev+"$")}).waitFor();const target=button(to);await target.waitFor();await p.waitForFunction(t=>document.activeElement?.textContent===t,to);assert.equal((await active()).tag,"BUTTON");};
 await button("학습 시작").click();await press("세션 시작","최초 노출 완료",1);await press("최초 노출 완료","회상 시도 후 정답 보기",2);await press("모르겠음 · 정답 보기","Again",3);assert.equal(await button("Good").isDisabled(),true);await press("Again","최초 노출 완료",4);
 assert.equal(await p.getByTestId("credits").textContent(),"Credits 1");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.waitForTimeout(1100);assert.equal((await active()).text,"최초 노출 완료");
 // The explicit focus path must not steal focus from navigation when time refreshes.
 await button("통계").focus();await p.waitForTimeout(1100);assert.equal((await active()).text,"통계");
 await p.clock.setFixedTime(new Date(T+30*86400000));await button("세션 종료").click();await p.getByTestId("revision").filter({hasText:/^rev 5$/}).waitFor();
 await p.clock.setFixedTime(new Date(T));await p.getByRole("alert").filter({hasText:"clock-rollback"}).waitFor();assert.equal(await button("세션 시작").isDisabled(),true);await button("기록과 시각 다시 확인").click();await p.getByRole("status").filter({hasText:"저장된 상태 확인"}).waitFor();assert.equal(await p.getByTestId("credits").textContent(),"Credits 1");assert.equal(await p.getByTestId("revision").textContent(),"rev 5");
 await p.clock.setFixedTime(new Date(T+30*86400000));await p.waitForFunction(()=>!document.querySelector("[data-learning-recovery]"));await press("세션 시작","회상 시도 후 정답 보기",6);
 assert.equal(await p.getByTestId("credits").textContent(),"Credits 1");await p.reload();await p.getByRole("status").filter({hasText:"통합 저장소 준비"}).waitFor();assert.equal(await p.getByTestId("revision").textContent(),"rev 6");
 }finally{await b.close();}
});
