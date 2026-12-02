const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),{chromium,webkit}=require('playwright'),A=require('../data-safety.js');
const files=['index.html','data-safety.js','manifest.webmanifest','sw.js','icon.svg',"engram-xv-icon-512.png","engram-xv-icon-192.png","engram-xv-apple-touch-icon-180.png","engram-xv-icon-maskable-512.png"];
const legacy=JSON.stringify({goal:2,target:990,exam:'2027-03-01',r:{9:{star:true},0:{state:'learn',due:0,interval:1}},days:{},session:{mode:'review',ids:[0],i:0,picked:[],goal:2},introDone:true,visuals:true});
const ready=p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked());
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const raw=p=>p.evaluate(k=>localStorage.getItem(k),A.KEY);
async function layout(p){await p.waitForTimeout(300);const x=await p.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth,nav:document.querySelector('#nav').offsetHeight,fixed:getComputedStyle(document.querySelector('#nav')).position==='fixed',padding:parseFloat(getComputedStyle(document.querySelector('#app')).paddingBottom),buttons:[...document.querySelectorAll('#app.v350-ui button,#nav.v350-nav button')].filter(e=>!e.disabled&&e.getClientRects().length&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>e.textContent)}));assert.ok(x.s<=x.w+1,JSON.stringify(x));assert.deepEqual(x.buttons,[]);if(x.fixed&&x.nav)assert.ok(x.padding>=x.nav,JSON.stringify(x))}
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' integrated UI, exact real records, input guard and screenshot',{timeout:120000},async()=>{
 const server=http.createServer((req,res)=>{let f=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!files.includes(f)){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f.endsWith('.png')?'image/png':f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':f.endsWith('.svg')?'image/svg+xml':'application/manifest+json','Cache-Control':'no-store'}).end(fs.readFileSync(f))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await engine.launch();const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(({key,legacy})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,legacy)},{key:A.LEGACY,legacy});const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto('http://127.0.0.1:'+server.address().port+'/');await ready(p);
 fs.mkdirSync('test-results',{recursive:true});const shot=async n=>{await p.waitForTimeout(350);await p.screenshot({path:'test-results/v350-'+name+'-'+n+'.png',fullPage:true})};
 await shot('home');const before=await raw(p);await p.reload();await ready(p);await layout(p);assert.equal(await raw(p),before);assert.deepEqual(errors,[]);
 for(const w of [320,375,390,430]){await p.setViewportSize({width:w,height:844});for(const tab of ['홈','라이브러리','분석','설정']){await click(p,tab);await layout(p)}}
 await p.setViewportSize({width:390,height:844});await click(p,'라이브러리');await shot('library');await click(p,'분석');assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(0, 0, 0)');await shot('analysis');await click(p,'설정');await shot('settings');
 await p.evaluate(()=>document.documentElement.style.fontSize='32px');await click(p,'설정');await layout(p);await p.setViewportSize({width:740,height:320});await layout(p);await p.evaluate(()=>document.documentElement.style.fontSize='');await p.setViewportSize({width:390,height:844});await click(p,'홈');assert.equal(await raw(p),before);
 await click(p,'이어서 학습');await ready(p);assert.equal(await p.locator('.studycopy h2').count(),0);await shot('recall');await click(p,'정답 확인');await shot('answer');await p.waitForTimeout(300);const b=p.getByRole('button',{name:'기억했어요',exact:true}),rect=await b.boundingBox();await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);await ready(p);const after=A.state(await raw(p));assert.equal(after.revision,A.state(before).revision+1);assert.equal(after.data.session,null);assert.equal(after.data.r.v000001.correct,1);assert.equal(after.data.r.v000010.star,true);assert.equal(await p.locator('.ux-complete').count(),1,'completion banner persists across second touch');await shot('complete');assert.equal(await p.locator('.ux-complete path').evaluate(e=>getComputedStyle(e).animationName),'none');assert.deepEqual(errors,[]);await ctx.close()
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
});

for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' active motion, stale input and failed commit do not advance',{timeout:90000},async()=>{
 const server=http.createServer((req,res)=>{const f=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!files.includes(f)){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f.endsWith('.png')?'image/png':f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':f.endsWith('.svg')?'image/svg+xml':'application/manifest+json','Cache-Control':'no-store'}).end(fs.readFileSync(f))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await engine.launch();const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'no-preference'});
 const d=JSON.parse(legacy);d.r[1]={state:'learn',due:0,interval:1};d.session.ids=[0,1];
 await ctx.addInitScript(({key,legacy})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,legacy)},{key:A.LEGACY,legacy:JSON.stringify(d)});
 const p=await ctx.newPage();p.on('dialog',d=>d.accept());await p.goto('http://127.0.0.1:'+server.address().port+'/');await ready(p);const before=await raw(p);
 await click(p,'이어서 학습');await ready(p);await p.waitForTimeout(330);await click(p,'정답 확인');await p.waitForTimeout(330);
 const answer=p.getByRole('button',{name:'기억했어요',exact:true});await answer.dispatchEvent('pointerdown',{pointerId:1,pointerType:'mouse'});await p.evaluate(()=>render());await answer.dispatchEvent('click',{detail:1});assert.equal(await raw(p),before);assert.equal(await p.locator('.word').innerText(),'confirm');
 await p.waitForTimeout(330);await answer.click();await ready(p);const second=await raw(p);assert.equal(A.state(second).revision,A.state(before).revision+1);assert.equal(await p.locator('.word').innerText(),'attend');assert.equal(await p.locator('.studycopy h2').count(),0);
 assert.equal(await p.locator('.bar').getAttribute('aria-valuenow'),'1');
 await p.waitForTimeout(330);await click(p,'정답 확인');await p.waitForTimeout(330);
 await p.evaluate(key=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw Error('QA authoritative write denied');return set.call(this,k,v)}},A.KEY);
 await click(p,'기억했어요');await p.getByRole('heading',{name:'학습 기록 보호'}).waitFor();assert.equal(await raw(p),second);assert.equal(await p.locator('.ux-complete').count(),0);assert.equal(await p.evaluate(()=>store.blocked()),true);
 await ctx.close()
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
});
