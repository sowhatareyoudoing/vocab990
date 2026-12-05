import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import validator from 'gltf-validator';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here),out=path.join(here,'out');
const names=['command','power','research','data','bio','hangar','terrain'];
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep))throw Error('outside root');const ext=path.extname(p);res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json'})[ext]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1200,height:900}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.exposeFunction('saveEvidence',async(name,bytes)=>{assert(names.map(x=>x+'.glb').includes(name));assert(bytes.length<4_000_000);await fs.writeFile(path.join(out,name),Buffer.from(bytes))});
 await page.goto('http://127.0.0.1:'+server.address().port+'/preview/index.html');
 try{await page.waitForFunction(()=>window.previewReady===true,{},{timeout:60000})}catch(e){throw Error(errors.join('\n')||String(e))}
 const r=await page.evaluate(()=>window.renderPreview(1200,900));await page.screenshot({path:path.join(out,'landscape.png')});
 await page.setViewportSize({width:390,height:844});const p=await page.evaluate(()=>window.renderPreview(390,844));await page.screenshot({path:path.join(out,'portrait.png')});
 assert.deepEqual(errors,[]);const validation=[];
 for(const id of names){const bytes=await fs.readFile(path.join(out,id+'.glb'));const v=await validator.validateBytes(new Uint8Array(bytes),{uri:id+'.glb'});validation.push({id,bytes:bytes.length,issues:v.issues});}
 await fs.writeFile(path.join(out,'khronos.json'),JSON.stringify(validation,null,2));await fs.writeFile(path.join(out,'browser.json'),JSON.stringify(p,null,2));
 console.log(JSON.stringify({browser:p,khronos:validation.map(x=>({id:x.id,bytes:x.bytes,errors:x.issues.numErrors,warnings:x.issues.numWarnings,infos:x.issues.numInfos}))},null,2));
 assert(validation.every(v=>v.issues.numErrors===0&&v.issues.numWarnings===0),'GLB validator gate');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
