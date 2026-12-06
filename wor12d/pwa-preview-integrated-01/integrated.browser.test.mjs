import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {serve,route} from './pwa-static.mjs';
import {chromium,webkit} from '../arch-01/node_modules/playwright/index.mjs';
const out=new URL('evidence/',import.meta.url);await fs.mkdir(out,{recursive:true});
const click=(p,id)=>p.locator('#'+id).click(),tab=(p,t)=>p.locator('[data-tab="'+t+'"]').click();
const text=(p,id)=>p.locator('#'+id).textContent();
async function equals(p,id,v){assert.equal(await text(p,id),String(v),id);}
async function ready(p,s){await p.locator('#render-status[data-state="'+s+'"]').waitFor({timeout:60000});}
async function metrics(p,events,credits,buildings,revision){for(const [id,v] of [['home-count',events],['stat-total',events],['home-credits',credits],['world-credits',credits],['home-world-count',buildings],['world-count',buildings],['revision',revision]])await equals(p,id,v);}
async function layout(p){const r=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,nav:document.querySelector('.tabs').getBoundingClientRect().bottom}));assert(r.scroll<=r.width+1&&r.nav<=845,JSON.stringify(r));return r;}
async function run(engine,name){
 const {server,url}=await serve();let browser;
 try{
  browser=await engine.launch(name==='chromium'?{args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[],requests=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.push(r.url()));
  await p.goto(url+'?qa=1');await p.locator('#fixture-count').waitFor();await metrics(p,0,0,6,0);
  const manifest=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]'),r=await fetch(l.href),m=await r.json();const i=new Image();i.src=document.querySelector('link[rel=apple-touch-icon]').href;await i.decode();return {id:m.id,scope:new URL(m.scope,l.href).href,start:new URL(m.start_url,l.href).href,display:m.display,apple:[i.naturalWidth,i.naturalHeight],secure:isSecureContext,controller:!!navigator.serviceWorker?.controller,warning:document.querySelector('.preview-info').textContent};});
  assert.equal(manifest.id,route);assert.equal(manifest.scope,url);assert.equal(manifest.start,url);assert.equal(manifest.display,'standalone');assert.deepEqual(manifest.apple,[180,180]);assert(manifest.secure&&!manifest.controller&&manifest.warning.includes('영구 저장되지 않습니다'));
  assert.equal((await p.request.get(new URL('/',url).href)).status(),404);
  const layouts={home:await layout(p)};await tab(p,'lexicon');await p.locator('#search').fill('orbit');assert.equal(await p.locator('.word').count(),1);await p.locator('#search').fill('');assert.equal(await p.locator('.word').count(),12);layouts.lexicon=await layout(p);
  // Controlled graphic failure must not prevent the actual learning/build path.
  let blocked=true;await p.route('**/models/std-research-l1.glb',r=>blocked?r.abort():r.continue());
  await tab(p,'world');await ready(p,'failed');assert(await p.locator('#build').isDisabled());assert.equal(await p.locator('#buildings button').count(),6);
  await tab(p,'home');await click(p,'start');layouts.practice=await layout(p);
  for(let i=0;i<10;i++){
   await p.getByRole('button',{name:'확인 완료'}).click();assert.equal(await p.locator('#study-answer').isVisible(),false);
   await p.getByRole('button',{name:i===0?'모르겠음 · 정답 보기':'회상 시도 후 정답 보기'}).click();assert.equal(await p.locator('#study-answer').isVisible(),true);
   if(i===0)assert.equal(await p.getByRole('button',{name:'Good · 정확히 회상'}).count(),0);
   await p.getByRole('button',{name:i===0?'Again · 다시 학습':'Good · 정확히 회상'}).click();await equals(p,'home-count',i+1);await equals(p,'world-credits',i+1);
  }
  await metrics(p,10,10,6,31);await tab(p,'stats');await equals(p,'stat-good',9);await equals(p,'stat-again',1);layouts.stats=await layout(p);
  await tab(p,'world');await ready(p,'failed');assert(!(await p.locator('#build').isDisabled()));await click(p,'build');await metrics(p,10,0,7,32);assert.equal(await p.locator('#buildings button').count(),7);assert(await p.locator('#build').isDisabled());
  blocked=false;await click(p,'retry');await ready(p,'ready');const canvas=p.locator('#scene canvas');assert.equal(await canvas.count(),1);const qa=JSON.parse(await canvas.getAttribute('data-qa'));assert.equal(qa.loaded.length,19);assert.equal(Object.keys(qa.picks).length,7);
  layouts.world=await layout(p);await p.screenshot({path:new URL(name+'-world.png',out).pathname,fullPage:true});
  await tab(p,'stats');await click(p,'retry-command');assert((await text(p,'receipt-status')).includes('추가 보상 및 차감 없음'));await metrics(p,10,0,7,32);
  await p.screenshot({path:new URL(name+'-stats.png',out).pathname,fullPage:true});
  await tab(p,'home');await p.reload();await metrics(p,0,0,6,0);assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert(requests.every(x=>x.startsWith(url)||x.startsWith('data:')),JSON.stringify(requests));assert.deepEqual(errors,[]);
  const report={engine:name,manifest,layouts,recalls:10,earned:10,credits:0,buildings:7,revision:32,duplicate:true,graphicFailureLearning:true,graphicFailureBuild:true,recoveredModels:19,reloadMemoryReset:true};
  await fs.writeFile(new URL(name+'-integrated.json',out),JSON.stringify(report,null,2));console.log('PWA_INTEGRATED_PASS '+JSON.stringify(report));
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
test('Chromium integrated PWA actual learning/build/retry/subpath',{timeout:180000},()=>run(chromium,'chromium'));
test('WebKit integrated PWA actual learning/build/retry/subpath',{timeout:180000},()=>run(webkit,'webkit'));
