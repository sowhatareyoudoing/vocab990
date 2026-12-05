import {chromium} from '../design/design02/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('.'),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+sep))throw Error('path');const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='http://127.0.0.1:'+server.address().port+'/wor12d/cinema-01/index.html';
async function open(options={},block=false){const p=await browser.newPage({viewport:{width:390,height:844},...options});if(block)await p.route('**/preview.mjs',r=>r.abort());await p.goto(url);return p;}
let p=await open();await p.waitForFunction(()=>!document.querySelector('#play').disabled,{},{timeout:12000});await p.click('#play');await p.waitForFunction(()=>document.querySelector('canvas')?.style.visibility==='visible');await p.waitForTimeout(700);assert.equal(await p.locator('canvas').count(),1);await p.click('#skip');await p.waitForFunction(()=>document.querySelector('canvas').style.visibility==='hidden');assert.match(await p.locator('#status').innerText(),/skip|건너뜀/);await p.close();console.log('PASS browser load/render-loop entry/skip');
p=await open({reducedMotion:'reduce'});await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Reduced Motion'));assert.equal(await p.locator('#play').isDisabled(),true);await p.close();console.log('PASS reduced motion');
p=await open({},true);await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('사용 불가'));assert.equal(await p.locator('#title').isVisible(),true);await p.click('#skip');assert.match(await p.locator('#status').innerText(),/건너뜀/);await p.close();console.log('PASS blocked module fallback');
p=await open();await p.waitForFunction(()=>!document.querySelector('#play').disabled,{},{timeout:12000});await p.click('#play');await p.waitForFunction(()=>document.querySelector('#status').textContent.endsWith('ended'),{},{timeout:16000});assert.equal(await p.locator('#title').isVisible(),true);await p.close();console.log('PASS procedural 12s completion');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
