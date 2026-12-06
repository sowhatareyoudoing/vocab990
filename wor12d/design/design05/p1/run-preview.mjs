import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
import {chromium} from '../../design04/node_modules/playwright/index.mjs';import validator from '../../design04/node_modules/gltf-validator/index.js';
const here=fileURLToPath(new URL('.',import.meta.url)),root=path.resolve(here,'../..'),out=path.join(here,'out');
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);assert(p.startsWith(root+path.sep));res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json'})[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const validation={};for(const id of ['data','bio','research','hangar']){const bytes=await fs.readFile(path.join(here,'assets',id+'.glb'));const {issues}=await validator.validateBytes(new Uint8Array(bytes),{uri:id+'.glb'});validation[id]={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,issues};assert.equal(issues.numErrors+issues.numWarnings,0,'validator '+id)}
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});const page=await browser.newPage({deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port+'/design05/p1/index.html');try{await page.waitForFunction(()=>window.previewReady===true,{},{timeout:60000})}catch(e){throw Error(errors.join('\n')||String(e))}
 const jobs=[];for(const id of ['data','bio','research','hangar'])for(const v of ['old','p0'])jobs.push([v,id,'front',900,720,false],[v,id,'rear',900,720,false],[v,id,'mobile',390,420,false]);
 jobs.push(['old','context','overviewClose',390,844,false],['p0','context','overviewClose',390,844,false],['p0','context','overviewClose',390,844,true]);
 let result;for(const j of jobs){const [v,id,view,w,h,gray]=j;await page.setViewportSize({width:w,height:h});try{result=await page.evaluate(args=>window.renderP0(...args),j)}catch(e){throw Error(JSON.stringify(j)+' '+e.message)}await page.locator('canvas').screenshot({path:path.join(out,[v,id,view,w,gray?'gray':'color'].join('-')+'.png')})}
 for(const a of result.frames.filter(f=>f.version==='old')){const b=result.frames.find(f=>f.version==='p0'&&f.id===a.id&&f.view===a.view&&f.w===a.w&&!f.gray);assert.deepEqual(a.camera,b.camera);assert.deepEqual(a.projection,b.projection)}
 
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(out,'browser.json'),JSON.stringify(result,null,2));await fs.writeFile(path.join(out,'khronos.json'),JSON.stringify(validation,null,2));console.log(JSON.stringify({checks:result.checks,stats:result.stats,frames:result.frames.map(({camera,projection,...f})=>f),validation},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
