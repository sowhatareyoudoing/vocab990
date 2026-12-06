import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
import {openRevisionJournal} from '../src/arch05-revision/sqlite.mjs';
import {harness} from './fixtures/arch05-revision-harness.mjs';
const old=await import(new URL('../../../.qa-d-baseline/wor12d/arch-01/src/arch05-revision/sqlite.mjs',import.meta.url));
const port=5197,url='http://127.0.0.1:'+port+'/core-loop.html?journal=1&qa=1';
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' D independent actual journal UI: previous C learning, data building edge rotation, pointer selection, downloaded backup', {timeout:180000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-d-ui-')),path=join(dir,'journal.db');let server,browser;
 try{
 const time=Date.now()-2000,seed=old.openRevisionJournal(path,{mode:'create',clock:()=>time,checkpointEvery:7});
 let initial;
 try{const h=await harness(seed);h.now=time;await h.doIt('start');for(let i=0;i<9;i++){await h.prep();await h.commit(h.recall('good'));}initial=structuredClone(h.s);assert.equal(initial.world.credits,9);}finally{seed.close();}
 process.env.WOR12D_ARCH05_DB=path;process.env.WOR12D_ARCH05_MODE='existing';
 server=await createServer({server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();
 browser=await engine.launch(name==='chromium'&&process.env.CI?{args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}:{});
 const p=await browser.newPage({viewport:{width:820,height:900},acceptDownloads:true});
 const button=n=>p.getByRole('button',{name:n,exact:true}),click=n=>button(n).click(),status=p.getByRole('status');
 const wr=n=>p.getByTestId('world-revision').filter({hasText:new RegExp('^world rev '+n+'$')}).waitFor();
 const load=()=>p.evaluate(async()=>{const r=await fetch('/__wor12d_arch05/load',{method:'POST',headers:{'Content-Type':'application/json','X-WOR12D-Local':'synthetic-test'},body:'{}'});const o=await r.json();if(!o.ok)throw Error(o.error);return o.value;});
 await p.goto(url);await status.filter({hasText:'통합 저장소 준비'}).waitFor();assert.match(await p.locator('header').textContent(),/SQLite 502/);assert.deepEqual(await load(),initial);
 await click('학습 시작');await click('최초 노출 완료');await click('회상 시도 후 정답 보기');await click('Good');await wr(10);
 assert.equal(await p.getByTestId('credits').textContent(),'Credits 10');
 await click('세계');await p.getByTestId('model-status').filter({hasText:'GLB 6/6'}).waitFor();
 const canvas=p.locator('.stage canvas'),qa=async()=>JSON.parse(await canvas.getAttribute('data-qa'));
 const pick=async id=>{await p.waitForFunction(id=>{const q=document.querySelector('.stage canvas')?.dataset.qa;return q&&JSON.parse(q).picks[id];},id);const xy=(await qa()).picks[id];await canvas.click({position:{x:xy[0],y:xy[1]}});await p.waitForFunction(id=>document.querySelector('select[aria-label="건축물 선택"]')?.value===id,id);};
 const coord=async(x,z)=>{await p.getByRole('spinbutton',{name:'X',exact:true}).fill(String(x));await p.getByRole('spinbutton',{name:'Z',exact:true}).fill(String(z));};
 const original='bld_0000000000000004';
 await p.getByRole('combobox',{name:'건설 유형'}).selectOption('data');await coord(7,0);await click('건설 (10 Credits)');await wr(11);
 const built=await load(),created=built.world.buildings.at(-1).instanceId;
 assert.notEqual(created,original);assert.equal(built.world.credits,0);assert.deepEqual(built.world.buildings.at(-1),{instanceId:created,typeId:'data',x:7,z:0,turn:0,level:1});
 await pick(created);await click('90° 회전');await status.filter({hasText:'out-of-bounds'}).waitFor();assert.deepEqual(await load(),built);
 await click('상태 다시 읽기');await status.filter({hasText:'저장된 상태 확인'}).waitFor();
 await pick(created);await coord(2,0);await click('이동');await wr(12);await click('90° 회전');await wr(13);
 const stable=await load();assert.deepEqual(stable.world.buildings.find(x=>x.instanceId===created),{instanceId:created,typeId:'data',x:2,z:0,turn:1,level:1});assert.deepEqual(stable.world.buildings.find(x=>x.instanceId===original),initial.world.buildings.find(x=>x.instanceId===original));
 await pick(original);await pick(created);
 // Two data instances selected via real canvas pointer, not dropdown.
 assert.equal(stable.world.credits,0);assert.equal(stable.events.length,10);assert.equal(stable.world.ledger.filter(x=>x.kind==='reward').length,10);assert.equal(stable.world.ledger.filter(x=>x.kind==='build').length,1);
 await click('통계');const pending=p.waitForEvent('download');await click('시험 백업 내보내기');const download=await pending;const raw=readFileSync(await download.path(),'utf8');assert.equal(download.suggestedFilename(),'wor12d-arch05-synthetic.json');
 await p.reload();await status.filter({hasText:'통합 저장소 준비'}).waitFor();await wr(13);await click('세계');await p.getByTestId('model-status').filter({hasText:'GLB 6/6'}).waitFor();await pick(created);assert.deepEqual(await load(),stable);
 await server.close();server=null;
 const stored=openRevisionJournal(path);let anchor;
 try{anchor=await stored.receipt();assert.deepEqual(await stored.load(),stable);assert.equal(await stored.exportBackup(),raw);const build=stable.commands.find(x=>x.command.kind==='world'&&x.command.payload.kind==='build').command;assert.equal((await stored.execute(0,build)).status,'duplicate');assert.equal(await stored.exportBackup(),raw);}finally{stored.close();}
 const target=openRevisionJournal(join(dir,'restored.db'),{mode:'create'});try{assert.deepEqual(await target.restoreEmpty(raw,{anchor}),stable);assert.equal(await target.exportBackup(),raw);}finally{target.close();}
 console.log('QA_D_UI '+JSON.stringify({engine:name,storage:'SQLite 502',priorCredits:9,finalCredits:0,events:10,buildings:7,worldRevision:13,rotatedEdgeRejected:true,pointerBoth:true,downloadRestoreIdentical:true}));
 }finally{await browser?.close();await server?.close();delete process.env.WOR12D_ARCH05_DB;delete process.env.WOR12D_ARCH05_MODE;rmSync(dir,{recursive:true,force:true});}
});
