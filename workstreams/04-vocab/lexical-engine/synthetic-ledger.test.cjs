'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{spawnSync,spawn}=require('node:child_process'),{test}=require('node:test');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {priorValue,digest,DIRECT}=require('./validate-review-delta.cjs');
const {read,submit,wire}=require('./synthetic-ledger.cjs');
const g=fs.readFileSync(process.env.LEXICAL_GENESIS),{state,checkpoint}=replay(g),snap=state.sources.find(x=>x.key===DIRECT).payload;
const rowIndex=snap.original.evidence.findIndex(x=>x.id==='v000031'),row=snap.original.evidence[rowIndex],wordId=row.id,slotId=row.senses[0].senseId;
const w=state.words.find(x=>x.key===wordId).payload,s=state.slots.find(x=>x.key===slotId).payload;
const evidence=row.sources.map((x,sourceIndex)=>({snapshot:DIRECT,blob:snap.blob,version:snap.original.version,rowIndex,sourceIndex,locator:x.locator,recordSha256:digest(x),rights:'REFERENCE_ONLY_PENDING'}));
const change=(field='meaningKo',value='합성 시험 문구',kind='REPLACE_PROPOSAL')=>({wordId,slotId,field,kind,priorSha256:digest(priorValue(w,s,field)),value,evidence:structuredClone(evidence),rights:'ORIGINAL_FIXTURE_ONLY_PENDING',status:'HOLD'});
const delta=(changes=[change()])=>{const b={schemaVersion:1,parentCheckpointSha256:digest(checkpoint),mode:'SYNTHETIC_ONLY',status:'HOLD',actor:{id:'fixture-editor',role:'AI_EDITOR'},reviewer:{id:'fixture-reviewer',role:'AI_REVIEWER'},changes};return {...b,batchId:'review-'+digest(b)};};
const request=(cp,action='APPLY',d=delta(),target=null)=>{const r={schemaVersion:1,mode:'SYNTHETIC_ONLY',parentCheckpointSha256:digest(cp),action,delta:d,targetBatchId:target};return {...r,requestId:'request-'+digest(r)};};
const withDir=fn=>async()=>{const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'lexical-b5-'));try{await fn(dir);}finally{fs.rmSync(dir,{recursive:true,force:true});}};
const send=(dir,r,hook)=>submit(g,dir,wire(r),hook);
const events=dir=>fs.readdirSync(dir).filter(x=>/^\d{8}\.json$/.test(x));
const child=(dir,mode,file,env={})=>spawnSync(process.execPath,[path.join(__dirname,'synthetic-ledger.cjs'),process.env.LEXICAL_GENESIS,dir,mode,...(file?[file]:[])],{env:{...process.env,...env},maxBuffer:8*1024*1024,timeout:30000});
const requestFile=(dir,r)=>{const f=path.join(path.dirname(dir),path.basename(dir)+'-request.json');fs.writeFileSync(f,wire(r));return f;};
test('atomic multi-field application, original state and evidence unchanged',withDir(dir=>{
 const before=read(g,dir),d=delta([change(),change('examples',[{en:'Synthetic fixture.',ko:'합성 시험.'}])]),r=request(before.checkpoint,'APPLY',d);
 const out=send(dir,r),after=read(g,dir);a.equal(out.status,'COMMITTED');a.equal(after.overlay.length,2);a.equal(after.events.length,1);a.deepEqual(after.checkpoint,out.checkpoint);
 a.equal(after.originalStateSha256,before.originalStateSha256);a.deepEqual(after.originalCounts,{words:500,slots:616,proposals:25});a.deepEqual(replay(g),{state,checkpoint});a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),g);
 a.deepEqual(after.events[0].request.delta,d);a.equal(after.status,'HOLD');a.equal(after.releaseReady,false);a.equal(after.permanentIdAllocated,false);
}));
test('identical request retry NOOP even after later commit; no duplicate batch with new parent',withDir(dir=>{
 const r=request(read(g,dir).checkpoint);send(dir,r);
 const r2=request(read(g,dir).checkpoint,'APPLY',delta([change('grammar','fixture finding','REVIEW_FINDING')]));send(dir,r2);
 const before=read(g,dir);a.equal(send(dir,r).status,'NOOP');a.deepEqual(read(g,dir),before);
 a.throws(()=>send(dir,request(before.checkpoint,'APPLY',r.delta)),/batch already recorded/);
}));
test('stale parent and conflicting current field rejected',withDir(dir=>{
 const cp=read(g,dir).checkpoint,r=request(cp);send(dir,r);
 const d=delta([change('meaningKo','다른 합성 문구')]);a.throws(()=>send(dir,request(cp,'APPLY',d)),/stale parent/);
 a.throws(()=>send(dir,request(read(g,dir).checkpoint,'APPLY',d)),/conflicting active field/);a.equal(events(dir).length,1);
}));
test('invalid member rejects entire batch; B2 unchanged',withDir(dir=>{
 const cp=read(g,dir).checkpoint;
 for(const c of [{...change('pos','noun'),priorSha256:'0'.repeat(64)},{...change(),field:'grade'},{...change(),evidence:[]},{...change(),status:'PASS'}]){
  const d=delta([change('grammar','fixture finding','REVIEW_FINDING'),c]);a.throws(()=>send(dir,request(cp,'APPLY',d)));a.equal(events(dir).length,0);
 }
 a.deepEqual(read(g,dir).checkpoint,cp);
}));
test('cancel then restore by compensation, preserve all event bytes',withDir(dir=>{
 const first=request(read(g,dir).checkpoint);send(dir,first);const committed=read(g,dir),old=fs.readFileSync(path.join(dir,events(dir)[0]));
 const cancel=request(committed.checkpoint,'CANCEL',null,first.delta.batchId);send(dir,cancel);const off=read(g,dir);a.equal(off.overlay.length,0);
 a.equal(send(dir,cancel).status,'NOOP');a.throws(()=>send(dir,request(off.checkpoint,'CANCEL',null,first.delta.batchId)),/not active/);
 const restore=request(off.checkpoint,'RESTORE',null,first.delta.batchId);send(dir,restore);const on=read(g,dir);
 a.deepEqual(on.overlay,committed.overlay);a.equal(on.events.length,3);a.equal(send(dir,restore).status,'NOOP');a.deepEqual(fs.readFileSync(path.join(dir,events(dir)[0])),old);
 a.notDeepEqual(on.checkpoint,committed.checkpoint);a.equal(on.checkpoint.overlaySha256,committed.checkpoint.overlaySha256);
}));
test('restore conflict and unknown compensation rejected',withDir(dir=>{
 const r=request(read(g,dir).checkpoint);send(dir,r);send(dir,request(read(g,dir).checkpoint,'CANCEL',null,r.delta.batchId));
 send(dir,request(read(g,dir).checkpoint,'APPLY',delta([change('meaningKo','다른 합성 문구')])));
 const cp=read(g,dir).checkpoint;a.throws(()=>send(dir,request(cp,'RESTORE',null,r.delta.batchId)),/restore conflict/);
 a.throws(()=>send(dir,request(cp,'CANCEL',null,'unknown')),/unknown compensation/);a.equal(events(dir).length,3);
}));
for(const phase of ['before-stage','partial-stage','before-publish','after-publish','after-sync'])test('simulated exception '+phase,withDir(dir=>{
 const r=request(read(g,dir).checkpoint);
 a.throws(()=>send(dir,r,p=>{if(p===phase)throw Error('simulated');}),/simulated/);
 const published=['after-publish','after-sync'].includes(phase);a.equal(events(dir).length,published?1:0);
 a.equal(read(g,dir).overlay.length,published?1:0);a.equal(send(dir,r).status,published?'NOOP':'COMMITTED');a.equal(read(g,dir).events.length,1);
}));
for(const phase of ['partial-stage','before-publish','after-publish','after-sync'])test('actual SIGKILL '+phase,withDir(dir=>{
 const r=request(read(g,dir).checkpoint),f=requestFile(dir,r);
 try{const x=child(dir,'submit',f,{LEXICAL_B5_KILL:phase});a.ifError(x.error);a.equal(x.signal,'SIGKILL');a.equal(x.status,null);
  const published=['after-publish','after-sync'].includes(phase);a.equal(events(dir).length,published?1:0);
  a.equal(read(g,dir).overlay.length,published?1:0);a.ok(fs.readdirSync(dir).some(n=>n.startsWith('.stage-')));
  const y=child(dir,'submit',f);a.ifError(y.error);a.equal(y.status,0,y.stderr.toString());a.equal(JSON.parse(y.stdout).status,published?'NOOP':'COMMITTED');a.equal(read(g,dir).events.length,1);
 }finally{fs.unlinkSync(f);}
}));
const asyncChild=(dir,f)=>new Promise((resolve,reject)=>{
 const x=spawn(process.execPath,[path.join(__dirname,'synthetic-ledger.cjs'),process.env.LEXICAL_GENESIS,dir,'submit',f]);let stdout='',stderr='';
 x.stdout.on('data',b=>stdout+=b);x.stderr.on('data',b=>stderr+=b);x.on('error',reject);x.on('close',(status,signal)=>resolve({status,signal,stdout,stderr}));
});
for(const same of [false,true])test('concurrent separate process '+(same?'same request':'competing request'),withDir(async dir=>{
 const cp=read(g,dir).checkpoint,r=request(cp),q=same?r:request(cp,'APPLY',delta([change('meaningKo','다른 합성 문구')]));
 const f=requestFile(dir,r),h=f+'.other';fs.writeFileSync(h,wire(q));
 try{const out=await Promise.all([asyncChild(dir,f),asyncChild(dir,h)]);
  a.equal(out.filter(x=>x.status===0&&JSON.parse(x.stdout).status==='COMMITTED').length,1);
  if(same)a.equal(out.filter(x=>x.status===0&&JSON.parse(x.stdout).status==='NOOP').length,1);
  else{a.equal(out.filter(x=>x.status===1&&/concurrent write conflict|stale parent/.test(x.stderr)).length,1);}
  a.equal(read(g,dir).events.length,1);a.equal(read(g,dir).overlay.length,1);
 }finally{fs.unlinkSync(f);fs.unlinkSync(h);}
}));
test('deterministic independent replay and identical history in separate dirs',withDir(dir=>{
 const other=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'lexical-b5-'));
 try{const r=request(read(g,dir).checkpoint);send(dir,r);send(other,r);
  const c=request(read(g,dir).checkpoint,'CANCEL',null,r.delta.batchId);send(dir,c);send(other,c);
  const x=child(dir,'read'),y=child(other,'read');a.equal(x.status,0,x.stderr.toString());a.equal(y.status,0,y.stderr.toString());a.deepEqual(x.stdout,y.stdout);
  console.log('B5_RESULT '+JSON.stringify({eventCount:2,viewSha256:hash(x.stdout),checkpoint:JSON.parse(x.stdout).checkpoint,originalStateSha256:JSON.parse(x.stdout).originalStateSha256,simulatedFaultPhases:5,actualSigkillPhases:4,concurrentCases:2}));
 }finally{fs.rmSync(other,{recursive:true,force:true});}
}));
test('reject tampered event, even rehashed',withDir(dir=>{
 const r=request(read(g,dir).checkpoint);send(dir,r);const f=path.join(dir,events(dir)[0]),e=JSON.parse(fs.readFileSync(f));e.changes[0].value='변조';delete e.eventId;e.eventId=digest(e);fs.writeFileSync(f,wire(e));
 a.throws(()=>read(g,dir),/event tamper/);
}));
test('reject missing sequence, noncanonical event and unsafe dir',withDir(dir=>{
 const r=request(read(g,dir).checkpoint);send(dir,r);const f=path.join(dir,events(dir)[0]),data=fs.readFileSync(f);fs.writeFileSync(f,Buffer.concat([Buffer.from(' '),data]));a.throws(()=>read(g,dir),/noncanonical/);fs.writeFileSync(f,data);fs.renameSync(f,path.join(dir,'00000002.json'));a.throws(()=>read(g,dir),/ledger gap/);a.throws(()=>read(g,path.dirname(dir)),/temporary test directory/);
}));
