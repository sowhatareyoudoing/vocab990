import {chromium} from '../design/design02/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('.'),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+sep))throw Error('path');const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='http://127.0.0.1:'+server.address().port+'/wor12d/cinema-01/lifecycle-preview.html';
const page=(o={})=>browser.newPage({viewport:{width:390,height:844},...o});
const ready=p=>p.waitForFunction(()=>window.cinemaLifecycle?.snapshot().phase==='idle',{},{timeout:15000});
const get=p=>p.evaluate(()=>window.cinemaLifecycle.snapshot());
async function closed(p,reason,hadRenderer=true,complete=false){await p.waitForFunction(()=>window.cinemaLifecycle?.snapshot().phase==='done',{},{timeout:16000});const s=await get(p);assert.equal(s.outcome.reason,reason,JSON.stringify(s));assert.equal(s.outcome.completed,complete);assert.equal(s.live,0);assert.equal(s.listeners,0);assert.equal(s.cleanups,0);assert.equal(s.frames,0);assert.equal(s.timers,0);assert.equal(s.aborted,true);assert.deepEqual(s.errors,[]);assert.equal(s.rendererReleased,hadRenderer);if(hadRenderer){assert.equal(s.contextLost,true);assert.ok(s.disposed.geometry>0&&s.disposed.material>0);}assert.equal(await p.locator('canvas').count(),0);assert.equal(await p.locator('#play').isDisabled(),true);const before=JSON.stringify(s);await p.keyboard.press('Escape');await p.waitForTimeout(50);assert.equal(JSON.stringify(await get(p)),before);console.log('PASS '+reason+' '+JSON.stringify(s));await p.close();}
let p=await page();await p.goto(url);await ready(p);await p.click('#skip');await closed(p,'skip');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>window.cinemaLifecycle.snapshot().seen>0);await p.keyboard.press('Escape');await closed(p,'skip');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>window.cinemaLifecycle.snapshot().seen>0);await p.emulateMedia({reducedMotion:'reduce'});await closed(p,'reduced');
p=await page();await p.goto(url);await ready(p);await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await closed(p,'background');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>window.cinemaLifecycle.snapshot().seen>0);await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('extension unavailable');ext.loseContext();});await closed(p,'error');
p=await page();await p.route('**/command.glb',async r=>{const response=await r.fetch(),b=await response.body();b[0]^=1;await r.fulfill({response,body:b});});await p.goto(url);await closed(p,'error');
p=await page();let pendingResolve;const requested=new Promise(r=>pendingResolve=r);let allow;const delayed=new Promise(r=>allow=r);await p.route('**/command.glb',async r=>{pendingResolve();await delayed;try{await r.continue();}catch{}});await p.goto(url);await requested;assert.equal((await get(p)).phase,'preparing');await p.click('#skip');allow();await closed(p,'skip');
p=await page();await p.route('**/lifecycle-preview.mjs',r=>r.abort());await p.goto(url);await closed(p,'error',false);
p=await page({reducedMotion:'reduce'});let requests=0;p.on('request',r=>{if(/lifecycle-preview\.mjs|\.glb$/.test(r.url()))requests++;});await p.goto(url);assert.equal(requests,0);await closed(p,'reduced',false);
p=await page();await p.goto(url);await ready(p);await p.click('#play');await closed(p,'ended',true,true);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
