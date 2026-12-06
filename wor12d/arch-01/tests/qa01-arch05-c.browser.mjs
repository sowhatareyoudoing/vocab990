import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const url=process.env.WOR12D_TEST_URL||'http://127.0.0.1:5173';
const T=Date.parse('2026-12-05T00:00:00+09:00');
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' independent C keyboard cancel after pending expiry, normal recall, end and navigation focus',{timeout:90000},async()=>{
 const browser=await engine.launch();try{
 const p=await browser.newPage({viewport:{width:320,height:568}});
 await p.clock.setFixedTime(new Date(T));await p.goto(url+'/core-loop.html');
 await p.getByRole('status').filter({hasText:'통합 저장소 준비'}).waitFor();
 const button=n=>p.getByRole('button',{name:n,exact:true});
 const revision=async n=>p.getByTestId('revision').filter({hasText:new RegExp('^rev '+n+'$')}).waitFor();
 const focus=async n=>p.waitForFunction(t=>document.activeElement?.tagName==='BUTTON'&&document.activeElement.textContent===t,n);
 const press=async(n,next,rev)=>{await button(n).focus();await p.keyboard.press('Enter');await revision(rev);await focus(next);};
 await button('학습 시작').click();
 await press('세션 시작','최초 노출 완료',1);
 await press('최초 노출 완료','회상 시도 후 정답 보기',2);
 await press('회상 시도 후 정답 보기','Again',3);
 await p.clock.setFixedTime(new Date(T+300000));
 await button('대기 평가 취소').waitFor();
 await press('대기 평가 취소','회상 시도 후 정답 보기',4);
 assert.equal(await p.getByTestId('credits').textContent(),'Credits 0');
 await press('회상 시도 후 정답 보기','Again',5);
 assert.equal(await button('Good').isEnabled(),true);
 await press('Good','최초 노출 완료',6);
 assert.equal(await p.getByTestId('credits').textContent(),'Credits 1');
 await press('세션 종료','세션 시작',7);
 await button('통계').focus();await p.waitForTimeout(1200);await focus('통계');
 await p.keyboard.press('Enter');await p.getByTestId('recalls').waitFor();assert.equal(await p.getByTestId('recalls').textContent(),'학습 이벤트 1');
 await focus('통계');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.reload();await p.getByRole('status').filter({hasText:'통합 저장소 준비'}).waitFor();
 await revision(7);assert.equal(await p.getByTestId('credits').textContent(),'Credits 1');
 console.log('QA_C_UI '+name+' cancelled expired pending without reward; normal recall/end/navigation/reopen passed');
 }finally{await browser.close();}
});
