import assert from 'node:assert/strict';
import {chromium} from '../arch-01/node_modules/playwright/index.mjs';
import {serve} from './server.mjs';
const {server,url}=await serve();let b;
try{
 b=await chromium.launch({channel:process.env.WOR12D_BROWSER_CHANNEL || undefined});const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(6000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const click=name=>p.getByRole('button',{name,exact:true}).click();
 await p.goto(url);await p.locator('[href="manual.html"]').click();await click('오늘의 학습 시작');
 let built=false;
 for(let i=0;i<90;i++){
   await p.waitForFunction(()=>document.querySelector('#actions button:not(:disabled)'));
   let label=await p.locator('#status').innerText();
   if(label.includes('24 / 24')&&built){console.log(label);break;}
   if(!built&&await p.getByRole('button',{name:'연구소 배치하기',exact:true}).isVisible()){
     await click('연구소 배치하기');await click('연구소 건설 · 10 Credits');
     await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('건물 7개'));
     await click('학습');built=true;continue;
   }
   if(await p.getByText('다음 시험일',{exact:true}).count()){await click('다음 시험일');continue;}
   await click('회상 시도');await p.getByText('정답 공개',{exact:true}).waitFor();
   if(i===0){await p.reload();await click('학습');}
   await click('정답 공개');await click(i===0?'다시 학습':'기억함');
 }
 await p.reload();await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('24 / 24'));
 assert.match(await p.locator('#status').innerText(),/건물 7개/);
 console.log('manual reopen PASS');assert.deepEqual(errors,[]);
} finally {await b?.close();server.close();}

