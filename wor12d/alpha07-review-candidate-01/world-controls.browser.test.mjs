import {fileURLToPath} from 'node:url';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import {chromium} from '../arch-01/node_modules/playwright/index.mjs';import {serve} from './server.mjs';import {V3_PIN} from './world-preview.mjs';
await fs.mkdir(new URL('world-controls-evidence/',import.meta.url),{recursive:true});
test('actual ALPHA07 V3 selection, nonwriting previews, existing durable build and upgrade',{timeout:240000},async()=>{const {server,url}=await serve();let browser;try{
 browser=await chromium.launch({channel:process.env.WOR12D_BROWSER_CHANNEL || undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});const p=await c.newPage();p.on('dialog',d=>d.accept());const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const response=await p.request.get(url+'models/candidate-research-l1-v3.glb');assert.equal(response.status(),200);assert.equal(createHash('sha256').update(await response.body()).digest('hex'),V3_PIN.sha256);
 await p.goto(url+'world.html?qa=1');await p.waitForFunction(()=>window.trial);await p.locator('#create').click();await p.waitForFunction(()=>trial.get());
 const read=()=>p.evaluate(()=>trial.get().snapshot());const rev=n=>p.waitForFunction(n=>document.querySelector('#revision').textContent===String(n),n);
 const click=async(id,n)=>{await p.locator('#'+id).click();if(n!==undefined)await rev(n);};
 const action=async(t,n)=>{await p.locator('#actions button').filter({hasText:t}).click();await rev(n);};
 const canvas=p.locator('#scene canvas');const qa=async()=>JSON.parse(await canvas.getAttribute('data-qa'));
 const render=async()=>{await click('show-3d');await p.waitForFunction(()=>document.querySelector('#graphics').textContent.includes('19/19'));await canvas.waitFor();};
 const shot=async n=>{await canvas.scrollIntoViewIfNeeded();await canvas.screenshot({path:fileURLToPath(new URL('world-controls-evidence/'+n+'.png',import.meta.url))});};
 const pick=async id=>{await canvas.scrollIntoViewIfNeeded();const q=await qa();assert(q.picks[id]);await canvas.click({position:{x:q.picks[id][0],y:q.picks[id][1]}});await p.waitForFunction(id=>Array.from(document.querySelectorAll('#world-list button')).some(b=>b.dataset.id===id&&b.getAttribute('aria-pressed')==='true'),id);};
 await render();const initial=await read(),id='bld_0000000000000003';assert.equal((await qa()).instances[id],'std-research-l1');await shot('01-initial');
 await pick(id);await click('preview-rotate');assert.equal((await qa()).transforms[id].rotationY,Math.PI/2);assert.deepEqual(await read(),initial);await shot('02-rotation-preview');await click('preview-clear');assert.equal((await qa()).transforms[id].rotationY,0);
 await click('clear-selection');await click('preview-build');assert.match(await p.locator('#preview-status').textContent(),/건설 예정 영역/);assert.deepEqual(await read(),initial);await shot('03-build-preview');await click('preview-clear');
 await click('virtual-resume');let n=0;await action('시험 학습 시작',++n);for(let i=0;i<10;i++){await action('확인',++n);await action('회상 시도',++n);await action('Good',++n);}await click('build',++n);
 const built=await read(),target=built.snapshot.world.buildings.at(-1).instanceId;assert.equal(built.snapshot.world.buildings.length,7);assert.equal(built.snapshot.world.credits,0);assert.equal((await qa()).instances[target],'std-research-l1');await pick(target);await shot('04-built');
 await action('세션 종료',++n);await click('virtual-advance');await action('시험 학습 시작',++n);for(let i=0;i<10;i++){await action('회상 시도',++n);await action('Good',++n);}
 await pick(target);const before=await read();assert.equal(before.snapshot.world.credits,10);const tr=(await qa()).transforms[target];await click('upgrade',++n);assert.equal(n,55);const after=await read();assert.equal(after.snapshot.world.credits,0);assert.equal(after.snapshot.world.buildings.at(-1).instanceId,target);assert.equal(after.snapshot.world.buildings.at(-1).level,2);assert.equal((await qa()).instances[target],'std-research-l2');assert.deepEqual((await qa()).transforms[target],tr);await shot('05-upgraded');
 await click('retry');await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('원래 명령 확인'));assert.deepEqual(await read(),after);
 await p.reload();await p.waitForFunction(()=>trial.get());assert.deepEqual(await read(),after);await render();assert.equal((await qa()).instances[target],'std-research-l2');await shot('06-reloaded');
 assert.deepEqual(errors,[]);console.log('ALPHA07_WORLD_CONTROLS_PASS '+JSON.stringify({assets:19,previewNonwriting:true,pick:true,built:true,upgrade:true,reload:true,retry:true,revision:n,credits:0,target}));await c.close();
 }finally{await browser?.close();await new Promise(r=>server.close(r));}});

