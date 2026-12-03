'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const engine=process.argv[2]||process.env.ENGINE||'chromium';
const type=require('playwright')[engine==='chrome'?'chromium':engine];
const alternate=process.env.SYNTHETIC_VP9==='1';
const mediaDir=process.env.RUNNER_TEMP+'/adr029-fixtures/assets/';
const out='test-results/adr029-'+engine;fs.mkdirSync(out,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const media=fs.readFileSync(mediaDir+(alternate?'vp9':'synthetic')+'-FHD.mp4'),sha=hash(media);
const four=fs.readFileSync(mediaDir+(alternate?'vp9':'synthetic')+'-4K.mp4');
const routes=new Set(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg',...fs.readdirSync('.').filter(n=>/^engram-xv-.*\.png$/.test(n))]);
const receipt=p=>p.evaluate(()=>window.VocabOpening.report());
test('actual host, synthetic FHD and user record protection', {timeout:120000},async()=>{
 const srv=http.createServer((req,res)=>{
   let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
   if(!routes.has(name)){res.writeHead(404).end();return}
   let body=fs.readFileSync(name);
   if(name==='index.html')body=body.toString().replace('bytes:935152','bytes:'+media.length).replace('bytes:2561082','bytes:'+four.length).replace('14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388',hash(four)).replace('a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07',sha);
   res.setHeader('Content-Type',name.endsWith('html')?'text/html; charset=utf-8':name.endsWith('js')?'application/javascript':name.endsWith('png')?'image/png':'application/json');res.end(body);
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 let b;try{b=await type.launch(engine==='chrome'?{channel:'chrome'}:{});const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('HOST ERROR',e.message));const url='http://127.0.0.1:'+srv.address().port+'/';await p.goto(url);
 await p.waitForFunction(()=>VocabOpening.report()?.phase==='done');
 assert.equal((await receipt(p)).events.at(-1).reason,'not-ready');
 await p.screenshot({path:out+'/onboarding.png'});
 await p.evaluate(async({sha,bytes})=>{const cache=await caches.open('ux02-optional-apotheosis-v1');await cache.put(new URL('assets/VOCAB990_XV_apotheosis_mobile.mp4?sha256='+sha,location.href),new Response(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),{headers:{'Content-Type':'video/mp4'}}))},{sha,bytes:media.toString('base64')});
 await p.evaluate(()=>introFinish());await p.waitForFunction(()=>intro===-1&&!introBusy);
 for(const w of [320,375,390,430,844]){await p.setViewportSize({width:w,height:w===844?390:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 await p.setViewportSize({width:390,height:844});
 await p.addStyleTag({content:'html {font-size:125%}'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const before=await p.evaluate(()=>localStorage.getItem(VocabSafety.KEY));assert.ok(before);
 for(const mode of ['ended','skip','background','denied','stall','media-error','protect']){
   await p.evaluate(()=>{go('settings')});await p.waitForFunction(()=>['ready','unavailable','done'].includes(VocabOpening.report()?.phase));
   const prep=await receipt(p);console.log('PREP',mode,JSON.stringify(prep),await p.evaluate(()=>({allowed:allowed(),visible:document.visibilityState,tab,intro,boot:VocabBoot.diagnostic(),codec:document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')})));assert.equal(prep.phase,'ready');
   if(mode==='stall')await p.evaluate(()=>{window.originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=()=>new Promise(()=>{})});
   if(mode==='denied')await p.evaluate(()=>{window.originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('QA','NotAllowedError'))}});
   await p.getByRole('button',{name:'오프닝 다시 보기'}).click();
   if(mode!=='denied')assert.equal(await p.locator('#openingDialog').evaluate(d=>d.open),true);
   if(mode==='ended')await p.screenshot({path:out+'/synthetic-opening.png'});
   if(mode==='skip'){
     assert.equal(await p.locator('#openingDialog video').evaluate(v=>v.muted),true);
     await p.locator('[data-opening-audio]').click();assert.equal(await p.locator('#openingDialog video').evaluate(v=>v.muted),false);
     await p.keyboard.press('Escape');
   }
   if(mode==='media-error')await p.locator('#openingDialog video').evaluate(v=>v.dispatchEvent(new Event('error')));
   if(mode==='background')await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
   if(mode==='protect')await p.evaluate(()=>VocabBoot.fail('RENDER_ERROR'));
   await p.waitForFunction(()=>VocabOpening.report()?.phase==='done');
   const r=await receipt(p);console.log('MEDIA',mode,JSON.stringify(r));assert.equal(r.finishCount,1);assert.equal(r.chosen,'FHD');assert.equal(await p.locator('#openingDialog').evaluate(d=>d.open),false);
   assert.equal(await p.evaluate(()=>localStorage.getItem(VocabSafety.KEY)),before);
   const reason=r.events.at(-1).reason;
   if(mode==='ended')assert.ok(['ended','deadline'].includes(reason));else assert.equal(reason,{stall:'deadline','media-error':'media-error',skip:'skip',protect:'host-stop',background:'pagehide',denied:'play-rejected'}[mode]);
   if(mode==='denied'||mode==='stall')await p.evaluate(()=>{HTMLMediaElement.prototype.play=originalPlay});
   if(mode==='protect'){await p.screenshot({path:out+'/protected.png'});await p.reload();await p.waitForFunction(()=>VocabOpening.report()?.phase==='done')}
   await p.waitForFunction(()=>!introBusy);await p.evaluate(()=>{intro=-1;render()});
 }
 // Cold host with verified bytes already available. Hold only the fixture server's module response.
 const cold=await ctx.newPage();
 await p.evaluate(async({sha,b64})=>{const c=await caches.open('ux02-optional-apotheosis-v1');await c.put(new URL('assets/VOCAB990_XV_apotheosis_4K.mp4?sha256='+sha,location.href),new Response(Uint8Array.from(atob(b64),c=>c.charCodeAt(0))))},{sha:hash(four),b64:four.toString('base64')});
 await cold.route('**/data-safety.js?*',async route=>{try{await cold.waitForFunction(()=>window.VocabOpening?.report()?.phase==='ready',null,{timeout:8000})}finally{await route.continue()}});
 await cold.goto(url);
 await cold.waitForFunction(()=>VocabOpening.report()?.phase==='done');
 const report=await receipt(cold);console.log('COLD',JSON.stringify(report));assert.equal(report.chosen,'4K');assert.equal(report.finishCount,1);
 assert.equal(report.events.find(e=>e.type==='play-request').muted,true);
 assert.equal(await cold.evaluate(()=>localStorage.getItem(VocabSafety.KEY)),before);
 await ctx.close();
 }finally{await b?.close();srv.closeAllConnections();await new Promise(ok=>srv.close(ok))}
});
