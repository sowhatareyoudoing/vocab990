import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
import {chromium} from '../design04/node_modules/playwright/index.mjs';import validator from '../design04/node_modules/gltf-validator/index.js';
const here=fileURLToPath(new URL('.',import.meta.url)),root=path.resolve(here,'..'),out=path.join(here,'out');
const bytes=await fs.readFile(path.join(here,'research-l1-v2.glb')),old=await fs.readFile(path.join(root,'design05/p1/assets/research.glb'));
assert.equal(createHash('sha1').update('blob '+old.length+'\0').update(old).digest('hex'),'97fea343634e8e3c35838259eb3086dd0b0234e3');
const {issues}=await validator.validateBytes(new Uint8Array(bytes),{uri:'research-l1-v2.glb'});assert.equal(issues.numErrors+issues.numWarnings,0);
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);assert(p.startsWith(root+path.sep));res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json'})[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});const page=await browser.newPage({deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port+'/alpha06-voxel-prototype/index.html');try{await page.waitForFunction(()=>window.previewReady===true,{},{timeout:60000})}catch(e){throw Error(errors.join('\n')||String(e))}
 const results=[];for(const [view,w,h] of [['front',1000,800],['rear',1000,800],['mobile',390,420],['context',390,500]])for(const version of ['old','new']){await page.setViewportSize({width:w,height:h});const r=await page.evaluate(args=>window.renderCandidate(...args),[version,view,w,h]);results.push(r);await page.locator('canvas').screenshot({path:path.join(out,version+'-'+view+'.png')});}
 for(let i=0;i<results.length;i+=2){assert.deepEqual(results[i].camera,results[i+1].camera);assert.deepEqual(results[i].projection,results[i+1].projection);assert.deepEqual(results[i].labBounds,results[i+1].labBounds)}
 assert.deepEqual(errors,[]);const report={scope:'isolated actual GLB preview, no app runtime',validation:issues,results};await fs.writeFile(path.join(out,'browser.json'),JSON.stringify(report,null,2));console.log('ALPHA06_RENDER_V2 '+JSON.stringify(report));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
