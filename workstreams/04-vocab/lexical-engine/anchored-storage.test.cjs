'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{spawnSync,spawn}=require('node:child_process'),{test}=require('node:test');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {priorValue,digest,DIRECT}=require('./validate-review-delta.cjs');
const {read,submit,wire}=require('./synthetic-ledger.cjs');
const {readTrusted,publish,verifyPublished}=require('./anchored-storage.cjs');
const {make}=require('./export-review.cjs');
const g=fs.readFileSync(process.env.LEXICAL_GENESIS),{state,checkpoint}=replay(g),root=fs.realpathSync(os.tmpdir());
const snap=state.sources.find(x=>x.key===DIRECT).payload,ri=snap.original.evidence.findIndex(x=>x.id==='v000031'),row=snap.original.evidence[ri],wordId=row.id,slotId=row.senses[0].senseId;
const w=state.words.find(x=>x.key===wordId).payload,s=state.slots.find(x=>x.key===slotId).payload,src=row.sources[0];
const evidence=[{snapshot:DIRECT,blob:snap.blob,version:snap.original.version,rowIndex:ri,sourceIndex:0,locator:src.locator,recordSha256:digest(src),rights:'REFERENCE_ONLY_PENDING'}];
function delta(tag='A'){
 const change=(field,value,kind)=>({wordId,slotId,field,kind,priorSha256:digest(priorValue(w,s,field)),value,evidence,rights:'ORIGINAL_FIXTURE_ONLY_PENDING',status:'HOLD'});
 const b={schemaVersion:1,parentCheckpointSha256:digest(checkpoint),mode:'SYNTHETIC_ONLY',status:'HOLD',actor:{id:'fixture-editor',role:'AI_EDITOR'},reviewer:{id:'fixture-reviewer',role:'AI_REVIEWER'},changes:[change('meaningKo','합성 시험 '+tag,'REPLACE_PROPOSAL'),change('grammar','fixture '+tag,'REVIEW_FINDING')]};
 return {...b,batchId:'review-'+digest(b)};
}
function req(cp,action='APPLY',d=delta(),target=null){const b={schemaVersion:1,mode:'SYNTHETIC_ONLY',parentCheckpointSha256:digest(cp),action,delta:d,targetBatchId:target};return {...b,requestId:'request-'+digest(b)};}
const mk=p=>fs.mkdtempSync(path.join(root,p));
const withDirs=fn=>async()=>{const trial=mk('lexical-b5-'),out=mk('lexical-b7-out-'),control=mk('lexical-b7-control-');try{await fn(trial,out,control);}finally{for(const d of [trial,out,control])fs.rmSync(d,{recursive:true,force:true});}};
const events=d=>fs.readdirSync(d).filter(n=>/^\d{8}\.json$/.test(n));
const original=v=>{a.equal(v.originalStateSha256,digest(state));a.deepEqual(v.originalCounts,{words:500,slots:616,proposals:25});a.equal(v.status,'HOLD');a.equal(v.releaseReady,false);a.equal(v.permanentIdAllocated,false);a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),g);};
const child=(module,args,env={})=>spawnSync(process.execPath,[path.join(__dirname,module),...args],{env:{...process.env,...env},timeout:60000,maxBuffer:16*1024*1024});
for(const phase of ['partial-stage','before-publish','after-publish','after-sync'])test('multi-field actual SIGKILL '+phase,withDirs((trial,out,control)=>{
 const r=req(read(g,trial).checkpoint),f=path.join(control,'request.json');fs.writeFileSync(f,wire(r));
 const x=child('synthetic-ledger.cjs',[process.env.LEXICAL_GENESIS,trial,'submit',f],{LEXICAL_B5_KILL:phase});a.ifError(x.error);a.equal(x.signal,'SIGKILL');a.equal(x.status,null);
 const published=['after-publish','after-sync'].includes(phase),v=read(g,trial);
 a.equal(events(trial).length,published?1:0);a.equal(v.overlay.length,published?2:0);original(v);
 if(published)a.equal(v.events[0].changes.length,2);
 const y=child('synthetic-ledger.cjs',[process.env.LEXICAL_GENESIS,trial,'submit',f]);a.equal(y.status,0,y.stderr.toString());a.equal(JSON.parse(y.stdout).status,published?'NOOP':'COMMITTED');
 const final=read(g,trial);a.equal(final.events.length,1);a.equal(final.overlay.length,2);a.deepEqual(final.events[0].request.delta,r.delta);original(final);
 const z=child('synthetic-ledger.cjs',[process.env.LEXICAL_GENESIS,trial,'read']);a.equal(z.status,0);a.deepEqual(z.stdout,wire(final));
}));
const worker="const fs=require('node:fs'),path=require('node:path');const [module,g,trial,file,control,id]=process.argv.slice(1);const {submit,wire}=require(module);try{const result=submit(fs.readFileSync(g),trial,fs.readFileSync(file),p=>{if(p!=='before-publish')return;fs.writeFileSync(path.join(control,'ready-'+id),'ready',{flag:'wx'});const until=Date.now()+30000;while(!fs.existsSync(path.join(control,'go'))){if(Date.now()>until)throw Error('barrier timeout');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10);}});process.stdout.write(wire(result));}catch(e){console.error(e.message);process.exitCode=1;}";
function launch(args){
 const p=spawn(process.execPath,args);let stdout='',stderr='';p.stdout.on('data',b=>stdout+=b);p.stderr.on('data',b=>stderr+=b);
 const done=new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',(status,signal)=>resolve({status,signal,stdout,stderr}));});return {p,done};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const same of [false,true])test('forced before-link barrier '+(same?'same request':'competing requests'),withDirs(async(trial,out,control)=>{
 const cp=read(g,trial).checkpoint,r=req(cp),q=same?r:req(cp,'APPLY',delta('B'));
 const requests=[r,q],children=requests.map((r,i)=>{const f=path.join(control,'req-'+i);fs.writeFileSync(f,wire(r));return launch(['-e',worker,path.join(__dirname,'synthetic-ledger.cjs'),process.env.LEXICAL_GENESIS,trial,f,control,String(i)]);});
 try{
  const end=Date.now()+30000;while(![0,1].every(i=>fs.existsSync(path.join(control,'ready-'+i)))){a.ok(Date.now()<end,'barrier timeout');await sleep(10);}
  a.equal(events(trial).length,0);
  const stages=fs.readdirSync(trial).filter(n=>n.startsWith('.stage-')).map(n=>JSON.parse(fs.readFileSync(path.join(trial,n))));
  a.equal(stages.length,2);for(const e of stages){a.equal(e.sequence,1);a.equal(e.parentEventId,null);a.equal(e.request.parentCheckpointSha256,digest(cp));a.equal(e.changes.length,2);}
  a.deepEqual(stages.map(e=>e.request.requestId).sort(),requests.map(r=>r.requestId).sort());
  fs.writeFileSync(path.join(control,'go'),'go',{flag:'wx'});const results=await Promise.all(children.map(x=>x.done));
  a.equal(results.filter(x=>x.status===0&&JSON.parse(x.stdout).status==='COMMITTED').length,1);
  if(same)a.equal(results.filter(x=>x.status===0&&JSON.parse(x.stdout).status==='NOOP').length,1);
  else a.equal(results.filter(x=>x.status===1&&x.stderr.trim()==='concurrent write conflict').length,1);
  const v=read(g,trial);a.equal(v.events.length,1);a.equal(v.overlay.length,2);original(v);
  a.equal(fs.readFileSync(path.join(trial,'00000001.json'),'utf8'),canonical(v.events[0])+'\n');
 }finally{for(const x of children)if(x.p.exitCode===null&&x.p.signalCode===null)x.p.kill('SIGKILL');await Promise.allSettled(children.map(x=>x.done));}
}));
test('independently retained checkpoint rejects valid-prefix tail removal',withDirs((trial,out,control)=>{
 const r=req(read(g,trial).checkpoint);submit(g,trial,wire(r));
 submit(g,trial,wire(req(read(g,trial).checkpoint,'CANCEL',null,r.delta.batchId)));
 submit(g,trial,wire(req(read(g,trial).checkpoint,'RESTORE',null,r.delta.batchId)));
 const v=read(g,trial),f=path.join(control,'anchor.json');fs.writeFileSync(f,wire(v.checkpoint),{flag:'wx'});
 const anchor=JSON.parse(fs.readFileSync(f));a.deepEqual(readTrusted(g,trial,anchor),v);
 a.throws(()=>readTrusted(g,trial,{...anchor,headEventId:'0'.repeat(64)}),/trusted checkpoint mismatch/);
 a.throws(()=>readTrusted(g,trial,null),/expected checkpoint/);
 fs.renameSync(path.join(trial,'00000003.json'),path.join(control,'removed-event'));
 a.equal(read(g,trial).events.length,2);
 a.throws(()=>readTrusted(g,trial,anchor),/trusted checkpoint mismatch/);
 a.throws(()=>publish(g,trial,anchor,out),/trusted checkpoint mismatch/);a.equal(fs.readdirSync(out).length,0);
 fs.renameSync(path.join(control,'removed-event'),path.join(trial,'00000003.json'));a.deepEqual(readTrusted(g,trial,anchor),v);original(v);
}));
for(const phase of ['partial-file','first-file','before-publish','after-publish','after-sync'])test('atomic bundle actual SIGKILL '+phase,withDirs((trial,out,control)=>{
 const r=req(read(g,trial).checkpoint);submit(g,trial,wire(r));const v=read(g,trial),f=path.join(control,'anchor.json');fs.writeFileSync(f,wire(v.checkpoint));
 const args=[process.env.LEXICAL_GENESIS,trial,f,'publish',out],x=child('anchored-storage.cjs',args,{LEXICAL_B7_KILL:phase});
 a.ifError(x.error);a.equal(x.signal,'SIGKILL');a.equal(x.status,null);
 const published=['after-publish','after-sync'].includes(phase);a.equal(fs.existsSync(path.join(out,'published')),published);
 if(published)a.deepEqual(verifyPublished(g,trial,v.checkpoint,out),make(g,trial).manifest);
 else{a.throws(()=>verifyPublished(g,trial,v.checkpoint,out),/no published bundle/);a.ok(fs.readdirSync(out).some(n=>n.startsWith('.stage-')));}
 const y=child('anchored-storage.cjs',args);a.ifError(y.error);a.equal(y.status,0,y.stderr.toString());a.equal(JSON.parse(y.stdout).status,published?'NOOP':'COMMITTED');
 const b=make(g,trial);a.deepEqual(verifyPublished(g,trial,v.checkpoint,out),b.manifest);
 for(const [n,bytes] of Object.entries(b.files))a.deepEqual(fs.readFileSync(path.join(out,'published',n)),bytes);
 original(readTrusted(g,trial,v.checkpoint));
}));
test('published incomplete or tampered bundle rejected, never overwritten',withDirs((trial,out)=>{
 const cp=read(g,trial).checkpoint;publish(g,trial,cp,out);const p=path.join(out,'published','slots.csv'),bytes=fs.readFileSync(p);fs.unlinkSync(p);
 a.throws(()=>verifyPublished(g,trial,cp,out),/file set mismatch/);a.throws(()=>publish(g,trial,cp,out),/file set mismatch/);a.equal(fs.existsSync(p),false);
 fs.writeFileSync(p,Buffer.concat([bytes,Buffer.from('x')]));a.throws(()=>verifyPublished(g,trial,cp,out),/bundle bytes mismatch/);
 a.throws(()=>publish(g,trial,cp,root),/temporary B7 output root/);
}));
test('anchored atomic bundle is byte-identical to B6 and deterministic',withDirs((trial,out,control)=>{
 const r=req(read(g,trial).checkpoint);submit(g,trial,wire(r));const cp=read(g,trial).checkpoint;
 const b=make(g,trial),x=publish(g,trial,cp,out);a.equal(x.status,'COMMITTED');a.deepEqual(x.manifest,b.manifest);a.equal(publish(g,trial,cp,out).status,'NOOP');
 const f=path.join(control,'anchor.json');fs.writeFileSync(f,wire(cp));const y=child('anchored-storage.cjs',[process.env.LEXICAL_GENESIS,trial,f,'verify',out]);a.equal(y.status,0,y.stderr.toString());a.deepEqual(y.stdout,wire(b.manifest));
 console.log('B7_1_RESULT '+JSON.stringify({multiFieldSigkill:4,forcedBarrierCases:2,bundleSigkill:5,files:Object.keys(b.files).length,manifestSha256:hash(wire(b.manifest)),checkpoint:cp,originalStateSha256:digest(state)}));
}));
