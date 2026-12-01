const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=process.env.VOCAB_BASELINE_ROOT||'.';
const {chromium,webkit}=require('playwright');
const seed={goal:10,target:990,exam:'',r:{},days:{},session:null,introDone:true,visuals:true};
const files={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/icon.svg':['icon.svg','image/svg+xml'],'/sw.js':['sw.js','application/javascript']};
for(const [name,engine] of Object.entries({chromium,webkit})){
 test('V3.3.9 baseline browser: '+name+' existing user and resume',{timeout:60000},async()=>{
  const server=http.createServer((req,res)=>{const f=files[new URL(req.url,'http://localhost').pathname];if(!f){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8'}).end(fs.readFileSync(path.join(root,f[0])))});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  let browser;
  try{
   browser=await engine.launch({headless:true});
   const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
   await context.addInitScript(s=>{if(localStorage.getItem('vocab990-v3')===null)localStorage.setItem('vocab990-v3',JSON.stringify(s))},seed);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.getByRole('button',{name:'스키밍 시작',exact:true}).click();
   await page.getByText('confirm',{exact:true}).waitFor();
   await page.getByRole('button',{name:'알고 있어요',exact:true}).click();
   await page.getByText('attend',{exact:true}).waitFor();
   await page.getByRole('button',{name:'←',exact:true}).click();
   await page.reload();
   await page.getByRole('button',{name:'이어서 학습',exact:true}).click();
   await page.getByText('attend',{exact:true}).waitFor();
   const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('vocab990-v3')));
   assert.equal(state.r[0].state,'known');assert.equal(state.session.i,1);assert.deepEqual(errors,[]);
   await context.close();
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
 });
}
