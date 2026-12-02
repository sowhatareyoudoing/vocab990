import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)), out=path.join(root,'qa-results');fs.mkdirSync(out,{recursive:true});
const entries=JSON.parse(fs.readFileSync(path.join(root,'map.json'),'utf8')).entries;
let fault=null,requests=[],manifestRequests=0;
const server=http.createServer((req,res)=>{
 try{const u=new URL(req.url,'http://localhost'),name=u.pathname.replace(/^\/lab\//,'/').slice(1);
 if(!/^[a-zA-Z0-9._/-]+$/.test(name)||name.split('/').includes('..')){res.writeHead(400).end();return}
 const full=path.resolve(root,name);if(!full.startsWith(root+path.sep)||!fs.statSync(full).isFile()){res.writeHead(404).end();return}
 if(name==='manifest.json'){manifestRequests++;if(fault==='manifest-missing'){res.writeHead(404).end();return}}
 const ext=path.extname(full),type={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'}[ext];if(!type){res.writeHead(403).end();return}
 if(ext==='.svg'){requests.push(u.pathname);if(fault==='missing'){res.writeHead(404).end();return}if(fault==='corrupt'){res.writeHead(200,{'content-type':type}).end('<svg/>');return}if(fault==='oversize'){res.writeHead(200,{'content-type':type}).end('x'.repeat(8193));return}}
 const send=()=>{if(!res.destroyed)res.writeHead(200,{'content-type':type,'cache-control':'no-store'}).end(fs.readFileSync(full))};
 if(ext==='.svg'&&fault==='slow')setTimeout(send,650);else if(ext==='.svg'&&fault==='timeout'||name==='manifest.json'&&fault==='manifest-slow')setTimeout(send,9000);else send();
 }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
let passed=0,failed=0;
const check=(name,v)=>{assert.ok(v,name);passed++;console.log('PASS',name)};
const wait=async(page,fn)=>page.waitForFunction(fn,{},{timeout:10000});
try{
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const b=await engine.launch();try{
   console.log(JSON.stringify({engine:name,version:b.version(),origin}));
   for(const prefix of ['','/lab']){
    const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce',colorScheme:'light'});const page=await c.newPage();
    const label=name+(prefix?' subpath':' root'),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.text().startsWith('VISUAL_QA'))console.log(label,msg.text())});const select=async i=>{await page.locator('#pick').selectOption(String(i));await page.locator('#card h2').waitFor();};
    const revealed=async()=>{await page.locator('#correct').click();await page.locator('#reveal').click()};
    const loaded=async()=>wait(page,()=>{const im=document.querySelector('#card img');return im&&im.complete&&im.naturalWidth>0&&/시각 자료 (캐시|로드)/.test(document.querySelector('#status').textContent)});
    const overflow=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    try{
     requests=[];manifestRequests=0;const response=await page.goto(origin+prefix+'/gallery.html');check(label+' exact HTTP 200',response.status()===200);await page.locator('#pick:not([disabled])').waitFor();
     check(label+' no startup SVG',requests.length===0);check(label+' optional manifest lazy',manifestRequests===0);
     for(const [i,e] of entries.entries()){
      await select(i);const start=requests.length;const card=page.locator('#card');
      check(label+' '+e.id+' no pre-reveal DOM',await card.locator('figure,img,figcaption').count()===0&&!(await card.innerText()).includes(e.meaning)&&!(await card.innerText()).includes(e.collocation));
      check(label+' '+e.id+' no pre-reveal request or a11y image',requests.length===start&&await card.getByRole('img').count()===0);
      check(label+' '+e.id+' attempt gate',await page.locator('#reveal').isDisabled());
      await revealed();check(label+' '+e.id+' meaning', (await card.innerText()).includes(e.meaning));
      if(e.asset){await loaded();check(label+' '+e.id+' alt',await card.getByRole('img',{name:e.alt,exact:true}).count()===1);check(label+' '+e.id+' semantic figure',await card.locator('figure figcaption').count()===1);}else check(label+' '+e.id+' text-only',await card.locator('img').count()===0);
      await page.locator('#enabled').uncheck();check(label+' '+e.id+' off retains text',await card.locator('img,figure').count()===0&&(await card.innerText()).includes(e.meaning));await page.locator('#reveal').click();
      check(label+' '+e.id+' hidden but exposed',await card.locator('img,figure').count()===0&&(await page.locator('#status').innerText()).includes('이미 노출됨'));
      await page.locator('#enabled').check();
     }
     for(const [i,e] of entries.entries())if(e.asset){await select(i);await page.locator('#learn').click();await loaded();for(const width of [320,375,390,430]){await page.setViewportSize({width,height:844});check(label+' '+e.id+' width '+width,await overflow());}await page.locator('#card').screenshot({path:path.join(out,name+(prefix?'-sub':'-root')+'-'+e.id+'.png')});}
     await page.setViewportSize({width:320,height:650});await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});await page.evaluate(()=>document.documentElement.style.fontSize='125%');check(label+' dark large text width',await overflow());await page.locator('#card').screenshot({path:path.join(out,name+(prefix?'-sub':'-root')+'-dark.png')});
     await page.setViewportSize({width:844,height:390});check(label+' landscape width',await overflow());await page.evaluate(()=>document.documentElement.style.fontSize='');
     await select(4);await page.locator('#correct').focus();await page.keyboard.press('Enter');check(label+' keyboard attempt',await page.locator('#reveal').isEnabled());await page.locator('#reveal').focus();await page.keyboard.press('Enter');await loaded();check(label+' keyboard feedback',await page.locator('#card').getByRole('img').count()===1);
     const tree=await page.locator('#card').ariaSnapshot();fs.writeFileSync(path.join(out,name+(prefix?'-sub':'-root')+'-a11y.txt'),tree);check(label+' accessibility snapshot',tree.includes(entries[4].alt));
     // Read-only cache and decoder diagnostics: do not seed or repair the target cache.
     const probeCache=async(phase)=>{const info=await page.evaluate(async()=>{
      const timeout=(fn)=>Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>setTimeout(()=>reject(Error('probe deadline')),2500))]);
      const result={secure:isSecureContext,online:navigator.onLine,api:typeof caches,steps:{}};
      const step=async(name,fn)=>{try{result.steps[name]=await timeout(fn)}catch(e){result.steps[name]={error:e.name+': '+e.message}}};
      let a,store,hit,bytes;
      await step('open',async()=>{store=await caches.open('vocab990-visual-lab-preview4-only');return true});
      await step('keys',async()=>{const keys=await store.keys();return keys.map(k=>new URL(k.url).pathname+'?'+new URL(k.url).searchParams.get('sha256'))});
      await step('metadata',async()=>{const {AssetManager}=await import('./assets.mjs');const keys=await store.keys();const key=keys.find(k=>new URL(k.url).pathname.endsWith('/v000005.svg'));if(!key)throw Error('target not cached');const url=new URL(key.url);a={bytes:1127,sha256:'54d96b6d02fe4b2f38a31ee48b7be9dc0012db224bbc96a4aca1de2e97c84ebe'};if(url.searchParams.get('sha256')!==a.sha256)throw Error('wrong digest');hit=await store.match(key);return {ok:hit?.ok,type:hit?.type,redirected:hit?.redirected,mime:hit?.headers.get('content-type'),size:hit?.headers.get('x-visual-bytes'),body:!!hit?.body};});
      await step('verify',async()=>{const {verifyResponse}=await import('./assets.mjs');bytes=await verifyResponse(hit,a);return bytes.length});
      await step('blobDecode',async()=>{if(!bytes)throw Error('no verified bytes');const url=URL.createObjectURL(new Blob([bytes],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();return {width:img.naturalWidth,height:img.naturalHeight}}finally{URL.revokeObjectURL(url)}});
      return result;
     });console.log(JSON.stringify({label,phase,cacheProbe:info}));return info;};
     await probeCache('before-offline');
     // Network offline in already loaded shell, not cold offline navigation.
     await c.setOffline(true);await probeCache('during-offline');await select(4);await page.locator('#learn').click();await loaded();check(label+' offline cached visual',(await page.locator('#status').innerText()).includes('캐시'));
     await page.locator('#cache').uncheck();await wait(page,()=>document.querySelector('#card .fallback'));check(label+' offline cache bypass fallback',(await page.locator('#card').innerText()).includes(entries[4].meaning));
     await c.setOffline(false);await page.locator('#cache').check();await loaded();
     await page.evaluate(async()=>{const cache=await caches.open('vocab990-visual-lab-preview4-only');for(const key of await cache.keys())await cache.put(key,new Response('corrupt',{headers:{'content-type':'image/svg+xml','x-visual-bytes':'7'}}));});
     await select(4);await page.locator('#learn').click();await loaded();check(label+' corrupt cache refetched',(await page.locator('#status').innerText()).includes('로드'));
     await page.locator('#cache').uncheck();await loaded();for(const mode of ['missing','corrupt','oversize']){
      fault=mode;await select(4);await page.locator('#learn').click();await wait(page,()=>document.querySelector('#card .fallback'));check(label+' '+mode+' HTTP fault text fallback',(await page.locator('#card').innerText()).includes(entries[4].meaning));fault=null;
     }
     fault='timeout';await select(4);await page.locator('#learn').click();await page.locator('#card .fallback').waitFor({timeout:15000});check(label+' timeout text fallback',(await page.locator('#card').innerText()).includes(entries[4].meaning));fault=null;
     fault='slow';await select(4);await page.locator('#learn').click();await page.locator('#next').click();await page.waitForTimeout(800);check(label+' stale response cannot reveal current card',await page.locator('#card').locator('img,figure,.fallback').count()===0);fault=null;
     // Cache quota failure is injected, not real quota exhaustion.
     await page.evaluate(async()=>{const store=await caches.open('vocab990-visual-lab-preview4-only');for(const k of await store.keys())if(new URL(k.url).pathname.endsWith('/v000006.svg'))await store.delete(k);window.__quotaAttempts=0;window.__originalCachePut=Cache.prototype.put;Cache.prototype.put=async()=>{window.__quotaAttempts++;throw new DOMException('fixture','QuotaExceededError')}});
     
     await page.locator('#cache').check();await select(5);await page.locator('#learn').click();await loaded();check(label+' injected quota failure nonblocking',await page.locator('#card img').count()===1);check(label+' quota fault actually invoked',await page.evaluate(()=>window.__quotaAttempts>0));
     // Old-version cache is a separate key; it must not satisfy a new digest.
     await page.evaluate(async()=>{Cache.prototype.put=window.__originalCachePut;const store=await caches.open('vocab990-visual-lab-preview4-only');for(const k of await store.keys())if(new URL(k.url).pathname.endsWith('/v000005.svg'))await store.delete(k);const u=new URL('assets/phase4/v000005.svg',location.href);u.searchParams.set('sha256','0'.repeat(64));await store.put(u.href,new Response('old-revision',{headers:{'content-type':'image/svg+xml','x-visual-bytes':'12'}}));});
     await c.setOffline(true);await select(4);await page.locator('#learn').click();await page.locator('#card .fallback').waitFor();check(label+' old digest offline never reused',(await page.locator('#card').innerText()).includes(entries[4].meaning)&&await page.locator('#card img').count()===0);
     await c.setOffline(false);await page.locator('#cache').uncheck();await loaded();check(label+' reconnect restores correct revision',(await page.locator('#status').innerText()).includes('로드'));
     const unsafe=await page.evaluate(async()=>{const {safeSvg}=await import('./assets.mjs');return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 224"><script/></svg>','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 224"><rect onclick="x"/></svg>','<!DOCTYPE svg><svg/>','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 224"><foreignObject/></svg>'].every(x=>{try{safeSvg(x);return false}catch{return true}})});
     check(label+' unsafe XML rejected',unsafe);
     // Standalone diagnostic for the exact SVG served by the isolated HTTP origin.
     // Verify the default native fetch receiver using a real HTTP asset, not an injected fetch.
     const nativeLoad=await page.evaluate(async()=>{const {AssetManager}=await import('./assets.mjs');const manifest=await (await fetch('manifest.json')).json();const a=manifest.assets.find(x=>x.wordId==='v000005');const result=await new AssetManager().load(a,{permitted:true,cache:false});return result.source==='network'&&result.bytes.length===a.bytes;});
     check(label+' default native fetch receiver',nativeLoad);
     const geometry=await page.evaluate(async()=>{const {safeSvg}=await import('./assets.mjs');const response=await fetch('assets/phase4/v000019.svg',{cache:'no-store'});if(!response.ok)throw Error('geometry response');const raw=await response.text();safeSvg(raw);const root=new DOMParser().parseFromString(raw,'image/svg+xml').documentElement;const svg=document.importNode(root,true);svg.style.cssText='position:absolute;left:-10000px;width:360px;height:224px';document.body.append(svg);try{const labels=[...svg.querySelectorAll('text')].filter(n=>['No','Yes'].includes(n.textContent));return labels.length===2&&labels.every(n=>{const b=n.getBBox();return b.y>=83&&b.y+b.height<=114;})}finally{svg.remove()}});
     check(label+' contingent label bounds clear of strokes',geometry);
     const scale=await page.evaluate(async()=>{const {syntheticScale,indexSynthetic}=await import('./core.mjs');const raw=JSON.stringify(syntheticScale(4000)),a=performance.now(),rows=JSON.parse(raw),b=performance.now(),m=indexSynthetic(rows),d=performance.now();return {size:m.size,bytes:new TextEncoder().encode(raw).length,parseMs:b-a,indexMs:d-b,heap:performance.memory?.usedJSHeapSize??null,paint:performance.getEntriesByType('paint').map(p=>({name:p.name,startTime:p.startTime}))}});
     check(label+' browser 4000 synthetic mappings',scale.size===4000);console.log(JSON.stringify({label,scale}));
     fault='manifest-missing';await page.goto(origin+prefix+'/gallery.html');await page.locator('#pick:not([disabled])').waitFor();await select(4);await revealed();await page.locator('#card .fallback').waitFor();check(label+' missing manifest never blocks text',(await page.locator('#card').innerText()).includes(entries[4].meaning)&&await page.locator('#card img').count()===0);fault=null;await page.locator('#enabled').uncheck();await page.locator('#enabled').check();await loaded();check(label+' restored manifest retries',await page.locator('#card img').count()===1);
     fault='manifest-slow';await page.goto(origin+prefix+'/gallery.html');await page.locator('#pick:not([disabled])').waitFor({timeout:5000});await select(4);await revealed();check(label+' slow manifest text immediately',(await page.locator('#card').innerText()).includes(entries[4].meaning));await page.locator('#card .fallback').waitFor({timeout:15000});check(label+' slow manifest bounded fallback',await page.locator('#card img').count()===0);fault=null;
     await page.goto(origin+prefix+'/experiment.html');await page.locator('#simulate').click();check(label+' synthetic UI only',(await page.locator('#output').innerText()).includes('"syntheticOnly": true'));
     check(label+' no page errors',errors.length===0);
    }catch(e){failed++;console.error('FAIL',label,e.stack);console.error('DIAG',label,JSON.stringify(await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,hasImage:!!document.querySelector('#card img'),naturalWidth:document.querySelector('#card img')?.naturalWidth??null,figure:!!document.querySelector('#card figure'),fallback:!!document.querySelector('#card .fallback'),online:navigator.onLine})).catch(()=>null)));await page.screenshot({path:path.join(out,name+(prefix?'-sub':'-root')+'-FAIL.png')}).catch(()=>{});}finally{fault=null;await c.close()}
   }
  }finally{await b.close()}
 }
}finally{await new Promise(resolve=>server.close(resolve))}
console.log(JSON.stringify({passed,failed,scope:'actual loopback HTTP exact source, no deployment'}));if(failed)process.exitCode=1;
