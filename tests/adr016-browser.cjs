const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright'),A=require('../data-safety.js');
const ref='a9bf0865b172b632311f279cf8fcd8acda973233',files=['index.html','data-safety.js','manifest.webmanifest','sw.js','icon.svg','engram-xv-icon-512.png','engram-xv-icon-192.png','engram-xv-apple-touch-icon-180.png','engram-xv-icon-maskable-512.png'];
const frozen=Object.fromEntries(files.map(f=>[f,execFileSync('git',['show',ref+':'+f])]));
const legacy=JSON.stringify({goal:10,target:990,exam:'2027-03-02',r:{0:{state:'learn',due:0},9:{star:true}},days:{},session:{mode:'review',ids:[0],i:0,picked:[],goal:10},introDone:true,visuals:true});
const snapshot=()=>{const a=document.querySelector('#app'),b=a.querySelector('.brandBlock'),n=document.querySelector('#nav'),c=getComputedStyle(a),r=b.getBoundingClientRect(),m=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');return {rootAnimation:c.animationName,rootTransform:c.transform,rootOpacity:c.opacity,rootFill:c.animationFillMode,brandAnimation:getComputedStyle(b.parentElement).animationName,brandTop:r.top,brandLeft:r.left,brandWidth:r.width,paddingTop:c.paddingTop,navBackdrop:getComputedStyle(n).backdropFilter,viewport:[innerWidth,innerHeight,visualViewport.width,visualViewport.height],dpr:devicePixelRatio,statusBar:m?.content,standalone:matchMedia('(display-mode: standalone)').matches,scrollY:scrollY,scene:a.classList.contains('ux-enter'),contentAnimation:getComputedStyle(a.querySelector('h1')).animationName}};
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' ADR016 frozen/candidate A-B, static brand, animation cleanup, safe-area measurements',{timeout:90000},async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),parts=u.pathname.split('/'),version=parts[1],f=parts.slice(2).join('/')||'index.html';if(!['frozen','candidate'].includes(version)||!files.includes(f)){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f.endsWith('.png')?'image/png':f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':f.endsWith('.svg')?'image/svg+xml':'application/manifest+json','Cache-Control':'no-store'}).end(version==='frozen'?frozen[f]:fs.readFileSync(f))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await engine.launch();let settled;
 for(const version of ['frozen','candidate']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'no-preference'});
  await ctx.addInitScript(({key,legacy})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,legacy)},{key:A.LEGACY,legacy});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto('http://127.0.0.1:'+server.address().port+'/'+version+'/');await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked());
  const before=await p.evaluate(k=>localStorage.getItem(k),A.KEY);
  const active=await p.evaluate(fn=>{go('library');return (new Function('return ('+fn+')'))()()},snapshot.toString());
  await p.waitForTimeout(500);const idle=await p.evaluate(snapshot);
  console.log('ADR016',name,version,JSON.stringify({active,idle}));
  assert.equal(idle.statusBar,version==='frozen'?'black-translucent':undefined);assert.equal(idle.rootOpacity,'1');
  // A filled identity transform is geometrically unchanged, but can retain a compositing layer.
  if(version==='frozen')assert.match(idle.rootTransform,/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);else assert.equal(idle.rootTransform,'none');
  if(version==='frozen'){
   assert.equal(active.rootAnimation,'uxEnter');assert.equal(idle.rootAnimation,'uxEnter');assert.equal(idle.rootFill,'both');settled=idle;
   // One factor per probe, no persisted state or product changes.
   const isolated=await p.evaluate(fn=>{const a=document.querySelector('#app'),n=document.querySelector('#nav'),snap=(new Function('return ('+fn+')'))();a.classList.remove('ux-enter');const withoutRoot=snap();const prior=n.style.backdropFilter;n.style.backdropFilter='none';const withoutNavBackdrop=snap();n.style.backdropFilter=prior;const pad=a.style.paddingTop;a.style.paddingTop='calc(20px + env(safe-area-inset-top) + 12px)';const extraInset=snap();a.style.paddingTop=pad;return {withoutRoot,withoutNavBackdrop,extraInset}},snapshot.toString());
   console.log('ADR016 isolated layout probes (not actual iOS chrome)',JSON.stringify(isolated));assert.equal(isolated.withoutRoot.rootAnimation,'none');assert.ok(Math.abs(isolated.extraInset.brandTop-isolated.withoutRoot.brandTop-12)<1);
  }else{
   assert.equal(active.rootAnimation,'none');assert.equal(active.rootTransform,'none');assert.equal(active.rootOpacity,'1');assert.equal(active.brandAnimation,'none');assert.equal(active.contentAnimation,'uxEnter');assert.equal(idle.scene,false);assert.equal(idle.contentAnimation,'none');assert.equal(idle.brandAnimation,'none');
   assert.ok(Math.abs(idle.brandTop-settled.brandTop)<1);assert.ok(Math.abs(idle.brandWidth-settled.brandWidth)<1);assert.equal(idle.paddingTop,settled.paddingTop);
   await p.evaluate(()=>{go('analysis');go('settings')});await p.waitForTimeout(500);assert.equal((await p.evaluate(snapshot)).scene,false);
   await p.evaluate(()=>{go('home');const a=document.querySelector('#app');a.querySelector('h1').dispatchEvent(new AnimationEvent('animationcancel',{animationName:'uxEnter',bubbles:true}))});assert.equal((await p.evaluate(snapshot)).scene,false);
   await p.evaluate(()=>{for(const t of ['animationend','animationcancel'])document.addEventListener(t,e=>e.stopImmediatePropagation(),true);go('library')});await p.waitForTimeout(550);assert.equal((await p.evaluate(snapshot)).scene,false);
   await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>go('analysis'));assert.equal((await p.evaluate(snapshot)).scene,false);assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(0, 0, 0)');
   await p.setViewportSize({width:740,height:320});await p.evaluate(()=>document.documentElement.style.fontSize='32px');await p.evaluate(()=>go('settings'));const box=await p.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth,b:document.querySelector('.brandBlock').getBoundingClientRect().top}));assert.ok(box.s<=box.w+1);assert.ok(box.b>=0);
  }
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.KEY),before);assert.deepEqual(errors,[]);await ctx.close()
 }
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
});
