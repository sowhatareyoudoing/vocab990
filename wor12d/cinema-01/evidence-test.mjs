import {chromium} from '../design/design02/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('.'),out=resolve(process.env.RUNNER_TEMP||'.','cinema-evidence'),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+sep))throw Error('path');res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='http://127.0.0.1:'+server.address().port+'/wor12d/cinema-01/index.html';
const page=()=>browser.newPage({viewport:{width:390,height:844}});
const ready=p=>p.waitForFunction(()=>!document.querySelector('#play').disabled,{},{timeout:15000});
const fallback=async(p,pattern)=>{await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('사용 불가'));assert.equal(await p.locator('#play').isDisabled(),true);assert.equal(await p.locator('#title').isVisible(),true);console.log('PASS '+pattern);await p.close();};
let p=await page();await p.goto(url+'?evidence=1');await ready(p);const samples=[];
for(const [t,shot] of [[1.1,'space'],[3.6,'fleet'],[6.3,'frontier'],[9,'landing'],[11.4,'logo']]){
const info=await p.evaluate(t=>window.cinemaEvidence.capture(t),t);assert.equal(info.shot,shot);assert.ok(info.calls>0&&info.triangles>0&&info.colors>4,JSON.stringify(info));samples.push({t,...info});await p.locator('#stage').screenshot({path:resolve(out,shot+'.png')});}
assert.equal(new Set(samples.slice(0,4).map(x=>x.pixelFingerprint)).size,4);await writeFile(resolve(out,'shots.json'),JSON.stringify(samples,null,2));console.log('PASS five shot render readbacks + screenshots '+JSON.stringify(samples));await p.close();
p=await page();await p.route('**/command.glb',async r=>{const response=await r.fetch(),b=await response.body();b[0]^=1;await r.fulfill({response,body:b});});await p.goto(url);await fallback(p,'same-length corrupted GLB');
p=await page();await p.route('**/asset-manifest.json',async r=>{const response=await r.fetch(),j=await response.json();j.assets.find(a=>a.id==='command').sha256='0'.repeat(64);await r.fulfill({response,json:j});});await p.goto(url);await fallback(p,'manifest pin tamper');
p=await page();await p.route('**/power.glb',r=>r.abort());await p.goto(url);await fallback(p,'missing GLB');
p=await browser.newPage({reducedMotion:'reduce'});let requests=0;p.on('request',r=>{if(/preview\.mjs|\.glb$/.test(r.url()))requests++;});await p.goto(url);assert.equal(await p.locator('canvas').count(),0);assert.equal(requests,0);assert.equal(await p.locator('#play').isDisabled(),true);await p.close();console.log('PASS reduced motion bypass GPU and media requests');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>document.querySelector('canvas').style.visibility==='visible');await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>document.querySelector('#status').textContent.endsWith('reduced'));await p.waitForFunction(()=>document.querySelector('canvas').style.visibility==='hidden');await p.close();console.log('PASS mid-play reduced motion');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>document.querySelector('canvas').style.visibility==='visible');await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await p.waitForFunction(()=>document.querySelector('#status').textContent.endsWith('background'));await p.close();console.log('PASS synthetic pagehide');
p=await page();await p.goto(url);await ready(p);await p.click('#play');await p.waitForFunction(()=>document.querySelector('canvas').style.visibility==='visible');await p.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true})));await p.waitForFunction(()=>document.querySelector('#status').textContent.endsWith('error'));await p.close();console.log('PASS synthetic WebGL context-loss handler');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
