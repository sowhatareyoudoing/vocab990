import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {serve} from './pwa-static.mjs';import {chromium,webkit} from '../arch-01/node_modules/playwright/index.mjs';
const out=new URL('evidence/',import.meta.url);await fs.mkdir(out,{recursive:true});
async function run(engine,name){
 const {server,url}=await serve();let browser;
 try{
 browser=await engine.launch();const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});let p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 const status=(page,s)=>page.locator('#save-status[data-state="'+s+'"]').waitFor({timeout:60000});
 const click=(page,id)=>page.locator('#'+id).click();const eq=async(page,id,v)=>{await page.waitForFunction(([id,v])=>document.getElementById(id).textContent===String(v),[id,v]);};
 p.on('dialog',d=>d.accept());await p.goto(url);await status(p,'absent');assert(await p.locator('#start').isDisabled());await click(p,'save-create');await status(p,'ready');
 await click(p,'start');await p.getByRole('button',{name:'확인 완료'}).click();await p.getByRole('button',{name:'모르겠음 · 정답 보기'}).click();await eq(p,'revision',3);
 await p.reload();await status(p,'ready');await eq(p,'revision',3);await click(p,'start');await p.getByRole('button',{name:'Again · 다시 학습'}).click();await eq(p,'home-count',1);
 const other=await c.newPage();await other.goto(url);await status(other,'ready');await eq(other,'revision',4);
 for(let i=1;i<10;i++){await p.getByRole('button',{name:'확인 완료'}).click();await p.getByRole('button',{name:'회상 시도 후 정답 보기'}).click();await p.getByRole('button',{name:'Good · 정확히 회상'}).click();await eq(p,'home-count',i+1);}
 await eq(p,'world-credits',10);await p.locator('[data-tab="world"]').click();await click(p,'build');await eq(p,'revision',32);await eq(p,'world-count',7);await eq(p,'world-credits',0);
 await click(other,'start');await click(other,'end');await status(other,'conflict');await click(other,'save-reload');await status(other,'ready');await eq(other,'revision',32);
 await p.reload();await status(p,'ready');await eq(p,'revision',32);await eq(p,'home-count',10);await eq(p,'world-count',7);await p.locator('[data-tab="stats"]').click();await click(p,'retry-command');await p.locator('#receipt-status').filter({hasText:'추가 보상 및 차감 없음'}).waitFor();await eq(p,'revision',32);
 // Read-only observation of only this new synthetic DB. No legacy database or storage access.
 const dbName='wor12d-alpha02-save-v1-primary';
 const read=page=>page.evaluate(name=>new Promise((resolve,reject)=>{const q=indexedDB.open(name,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('trial','readonly'),r=tx.objectStore('trial').get('aggregate');tx.oncomplete=()=>{db.close();resolve(r.result);};tx.onabort=()=>{db.close();reject(tx.error);};};}),dbName);
 const before=await read(p);assert.equal(before.snapshot.revision,32);assert.equal(before.journal.length,32);assert.equal(Object.keys(before.snapshot.states).length,10);assert(before.snapshot.session);
 const dlPromise=p.waitForEvent('download');await click(p,'save-export');const dl=await dlPromise,raw=await fs.readFile(await dl.path(),'utf8');
 await p.locator('#save-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(raw.replace('"version":1','"version":2'))});await p.locator('#save-validation').filter({hasText:'복원 검증 거부'}).waitFor();assert(await p.locator('#save-confirm').isDisabled());
 await p.locator('#save-file').setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(raw)});await p.locator('#save-validation').filter({hasText:'검증 완료'}).waitFor();await click(p,'save-confirm');await p.locator('#save-validation').filter({hasText:'복원 완료'}).waitFor();assert.deepEqual(await read(p),before);
 assert(await p.locator('#save-confirm').isDisabled());
 await click(p,'save-restored');await status(p,'ready');await eq(p,'revision',32);await eq(p,'home-count',10);await eq(p,'world-count',7);
 // Abort actual write transaction after put has been requested; no commit acknowledgment or partial mutation.
 const fault=await c.newPage();await fault.addInitScript(()=>{const old=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const req=old.apply(this,args);if(this.name==='trial'){this.transaction.abort();}return req;};});await fault.goto(url);await status(fault,'ready');await click(fault,'start');await click(fault,'end');await status(fault,'hold');assert(await fault.locator('#start').isDisabled());assert.deepEqual(await read(other),before);await fault.close();
 // Remove only the synthetic aggregate record, leaving existing DB schema; reopening must HOLD, never recreate.
 await other.evaluate(name=>new Promise((resolve,reject)=>{const q=indexedDB.open(name,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('trial','readwrite');tx.objectStore('trial').delete('aggregate');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};};}),dbName);
 await other.reload();await status(other,'hold');assert(await other.locator('#save-create').isHidden());assert(await other.locator('#start').isDisabled());assert.equal(await read(other),undefined);
 assert.deepEqual(errs,[]);const report={engine:name,create:true,sessionRecovery:true,recalls:10,revision:32,credits:0,buildings:7,duplicate:true,staleTab:true,backup:true,restoreSeparate:true,abortHold:true,missingRecordHold:true};console.log('ALPHA02_SAVE_PASS '+JSON.stringify(report));await fs.writeFile(new URL(name+'-save.json',out),JSON.stringify(report,null,2));
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
test('Chromium durable synthetic trial',{timeout:240000},()=>run(chromium,'chromium'));
test('WebKit durable synthetic trial',{timeout:240000},()=>run(webkit,'webkit'));