'use strict';
const {fork,execFileSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs/promises');
const os=require('node:os');
const assert=require('node:assert/strict');
const type=require('playwright')[process.argv[2]];
const {server}=require('./server.cjs');
const launch=dir=>type.launchPersistentContext(dir,{headless:true});
function timeout(p,ms){let t;return Promise.race([p,new Promise((_,bad)=>{t=setTimeout(()=>bad(Error('bounded wait expired')),ms)})]).finally(()=>clearTimeout(t))}
async function child(){
  const [,dir,url,boundary]=process.argv.slice(3);
  const ctx=await launch(dir);
  try {
    const page=await ctx.newPage();await page.goto(url);
    const expected=await page.evaluate(async boundary=>{
      if(boundary!=='settled')await qa.seed('kill');
      const original=qa.oldWriter('kill').read();
      const receipt=boundary==='before-prepare'?null:await qa.scope('kill').client.prepare(qa.f.words(24));
      const digest=receipt?(await qa.scope('kill').client.exportPrepared(receipt.sourceHash)).sha256:null;
      return {original,receipt,digest};
    },boundary);
    const finish=new Promise(ok=>process.once('message',ok));
    process.send(expected);await finish;
  } finally { await ctx.close().catch(()=>{}); }
}
async function boundary(mode){
  const host=await server(),dir=await fs.mkdtemp(path.join(os.tmpdir(),'phase4-kill-'));
  let childProcess,ctx,done;
  try{
    if(mode==='settled'){ctx=await launch(dir);const p=await ctx.newPage();await p.goto(host.url);await p.evaluate(()=>qa.seed('kill'));await ctx.close();ctx=null}
    childProcess=fork(__filename,[process.argv[2],'child',dir,host.url,mode],{env:{...process.env,DEBUG:'pw:browser'},stdio:['ignore','ignore','pipe','ipc']});
    let log='';
    childProcess.stderr.on('data',b=>{log=(log+b.toString()).slice(-64000)});
    done=new Promise(ok=>childProcess.once('exit',ok));
    const expected=await timeout(Promise.race([new Promise(ok=>childProcess.once('message',ok)),done.then(()=>{throw Error('worker exited early')})]),90000);
    const pid=Number(log.match(/<launched> pid=(\d+)/)?.[1]);
    assert(Number.isSafeInteger(pid)&&pid>1);
    const ownership=execFileSync('ps',['-o','pid=,ppid=,pgid=','-p',String(pid)],{encoding:'utf8'}).trim().split(/\s+/).map(Number);
    assert.deepEqual(ownership,[pid,childProcess.pid,pid]);
    process.kill(-pid,'SIGKILL');childProcess.send('finish',()=>{});await timeout(done,20000);
    ctx=await launch(dir);const p=await ctx.newPage();await p.goto(host.url);
    const observed=await p.evaluate(async expected=>{
      const raw=qa.oldWriter('kill').read();
      let review=null;if(expected.receipt)review=await qa.scope('kill').client.review(expected.receipt.sourceHash);
      const rescueMatches=expected.receipt?(await qa.scope('kill').client.exportPrepared(expected.receipt.sourceHash)).sha256===expected.digest:null;
      return {rescueMatches,exact:Object.keys(raw).every(k=>raw[k]===expected.original[k]),present:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,v!==null])),review};
    },expected);
    console.log('SIGKILL',mode,JSON.stringify({ownership,observed}));
    if(expected.receipt)assert.equal(observed.rescueMatches,true);
    assert(observed.exact,'original source bytes lost after process termination');
    if(expected.receipt)assert.equal(observed.review.decision,'HOLD_LEGACY_WRITER');
  } finally{
    if(childProcess?.connected)childProcess.send('finish',()=>{});
    if(done)await timeout(done,10000).catch(()=>childProcess.kill());
    await ctx?.close();await host.close();await fs.rm(dir,{recursive:true,force:true});
  }
}
async function run(){
  if(process.platform!=='linux')throw Error('verified Linux group ownership required');
  for(const mode of ['before-prepare','immediate','settled'])try{await boundary(mode);console.log(mode,'PASS')}catch(e){console.error(mode,'FAIL',e);process.exitCode=1}
}
(process.argv[3]==='child'?child():run()).catch(e=>{console.error(e);process.exitCode=1});
