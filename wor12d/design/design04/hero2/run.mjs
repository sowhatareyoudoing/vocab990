import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import validator from 'gltf-validator';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'out','hero2');
const sum=bytes=>createHash('sha256').update(bytes).digest('hex');
for (const [id,hash] of Object.entries({
  command:'e744776ae84da6c9ade0217d1aa644340478114a8a8cb9e8fabfaf6c41d9fcc6',
  terrain:'2f4ade88fb9a7d3de6233a2746e5566d8026368e8d87dfa5da5ea7421f9e65b5',
})) assert.equal(sum(await fs.readFile(path.join(root,'out',id+'.glb'))),hash,'Hero.1 baseline '+id);

const server=http.createServer(async(req,res)=>{
  try {
    const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    assert(file.startsWith(root));
    const bytes=await fs.readFile(file);
    const type={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json'};
    res.writeHead(200,{'Content-Type':type[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});
    res.end(bytes);
  } catch {res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message); console.error(e)});
  await page.exposeFunction('saveAsset',async(id,bytes)=>{
    assert(['command','terrain'].includes(id) && bytes.length<4000000);
    await fs.writeFile(path.join(out,id+'.glb'),Buffer.from(bytes));
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/hero2/index.html');
  await page.waitForFunction(()=>window.bench,undefined,{timeout:60000});
  const {views,turns}=await page.evaluate(()=>window.bench);
  const report={browser:browser.version(),turns,boardRays:1024,source:JSON.parse(await fs.readFile(path.join(out,'source.json'))),assets:{},frames:{}};
  for (const id of ['command','terrain']) {
    const bytes=await fs.readFile(path.join(out,id+'.glb'));
    const {issues}=await validator.validateBytes(new Uint8Array(bytes),{uri:id+'.glb'});
    assert.equal(issues.numErrors+issues.numWarnings,0,id+' Khronos validator');
    report.assets[id]={bytes:bytes.length,sha256:sum(bytes),issues};
  }
  for (const [name,{w,h,world}] of Object.entries(views)) {
    await page.setViewportSize({width:w,height:h});
    const pair={};
    for (const version of ['hero1','hero2']) {
      const render=pass=>page.evaluate(a=>window.renderEvidence(...a),[version,name,pass]);
      const capture=suffix=>page.locator('canvas').screenshot({path:path.join(out,version+'-'+name+suffix+'.png')});
      const beauty=await render('beauty');
      await capture('');
      const mask=await render('mask');
      await capture('-mask');
      const negative=await render('negative');
      const terrain=world?await render('terrain-mask'):undefined;
      if (version==='hero2' && ['rear','front'].includes(name)) {
        for (const control of ['hero1-pbr','hero1-light']) {
          await render(control);
          await capture('-'+control);
        }
      }
      pair[version]={...beauty,mask,groundOnlyPixels:negative.pixels,terrainMask:terrain};
      console.log(name,version,mask);
    }
    assert.deepEqual(pair.hero1.cameraWorld,pair.hero2.cameraWorld);
    assert.deepEqual(pair.hero1.projection,pair.hero2.projection);
    report.frames[name]=pair;
  }
  report.originalHero1Portrait=await page.evaluate(()=>window.originalPortraitMask());
  await page.locator('canvas').screenshot({path:path.join(out,'original-hero1-portrait-mask.png')});
  assert(report.frames.portrait.hero2.mask.pixels>1.4*report.originalHero1Portrait.pixels,
    'full-terrain portrait must materially increase subject pixels over the pinned framing');
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
} finally {
  await browser?.close();
  await new Promise(r=>server.close(r));
}
