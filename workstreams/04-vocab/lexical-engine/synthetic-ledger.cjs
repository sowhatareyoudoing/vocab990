'use strict';
// B5 synthetic-only append ledger. Immutable event publication by same-directory hard link.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {validate,priorValue,digest}=require('./validate-review-delta.cjs');
const wire=v=>Buffer.from(canonical(v)+'\n');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
const fieldKey=c=>canonical([['ipaUS','ipaVariants'].includes(c.field)?'word':'slot',['ipaUS','ipaVariants'].includes(c.field)?c.wordId:c.slotId,c.field]);
const fileName=n=>String(n).padStart(8,'0')+'.json';
function temporaryDir(dir){
 const p=path.resolve(dir),root=fs.realpathSync(os.tmpdir());
 check(path.dirname(p)===root&&/^lexical-b5-[A-Za-z0-9]+$/.test(path.basename(p)),'temporary test directory required');
 check(fs.lstatSync(p).isDirectory()&&fs.realpathSync(p)===p,'unsafe directory');
 return p;
}
function parse(bytes){
 check(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=2*1024*1024,'wire size');
 const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 check(wire(v).equals(bytes),'noncanonical wire');return v;
}
function context(genesis){
 const {state,checkpoint}=replay(genesis);
 return {genesis,state,base:digest(checkpoint),words:new Map(state.words.map(x=>[x.key,x.payload])),slots:new Map(state.slots.map(x=>[x.key,x.payload]))};
}
function initial(ctx){
 return {events:[],requests:new Map(),batches:new Map(),active:new Map(),fields:new Map(),checkpoint:{schemaVersion:1,baseCheckpointSha256:ctx.base,eventCount:0,headEventId:null,overlaySha256:digest([]),status:'HOLD'}};
}
const sortedOverlay=s=>[...s.fields.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,value])=>({key,...value}));
function requestBody(r){
 check(keys(r,['schemaVersion','mode','parentCheckpointSha256','action','delta','targetBatchId','requestId']),'request keys');
 check(r.schemaVersion===1&&r.mode==='SYNTHETIC_ONLY','request scope');
 const {requestId,...b}=r;check(requestId==='request-'+digest(b),'request identity');return b;
}
function changesFor(ctx,b){
 validate(ctx.genesis,wire(b)); // B2 unchanged: genesis parent and original field priors
 return b.changes.map(c=>{
  const prior=priorValue(ctx.words.get(c.wordId),ctx.slots.get(c.slotId),c.field);
  check(digest(prior)===c.priorSha256,'original field mismatch');
  return {key:fieldKey(c),wordId:c.wordId,slotId:c.slotId,field:c.field,kind:c.kind,priorSha256:c.priorSha256,value:c.value};
 });
}
function plan(ctx,s,r){
 requestBody(r);
 check(r.parentCheckpointSha256===digest(s.checkpoint),'stale parent checkpoint');
 if(r.action==='APPLY'){
  check(r.targetBatchId===null&&r.delta!==null,'apply request shape');
  const cs=changesFor(ctx,r.delta);
  check(!s.batches.has(r.delta.batchId),'batch already recorded');
  for(const c of cs)check(!s.fields.has(c.key),'conflicting active field');
  return {batchId:r.delta.batchId,changes:cs};
 }
 check(['CANCEL','RESTORE'].includes(r.action)&&r.delta===null&&typeof r.targetBatchId==='string','compensation request shape');
 const b=s.batches.get(r.targetBatchId);check(b,'unknown compensation target');
 const active=s.active.get(r.targetBatchId);
 if(r.action==='CANCEL'){
  check(active===true,'batch not active');
  for(const c of b.changes)check(s.fields.get(c.key)?.batchId===r.targetBatchId,'compensation conflict');
 }else{
  check(active===false,'batch not cancelled');
  for(const c of b.changes)check(!s.fields.has(c.key),'restore conflict');
 }
 return {batchId:r.targetBatchId,changes:b.changes};
}
function makeEvent(ctx,s,r){
 const p=plan(ctx,s,r),body={schemaVersion:1,sequence:s.events.length+1,parentEventId:s.checkpoint.headEventId,baseCheckpointSha256:ctx.base,request:r,batchId:p.batchId,changes:p.changes,status:'HOLD'};
 return {...body,eventId:digest(body)};
}
function advance(ctx,s,event){
 check(!s.requests.has(event.request?.requestId),'duplicate request in ledger');
 const expected=makeEvent(ctx,s,event.request);
 check(canonical(expected)===canonical(event),'event tamper or invalid replay');
 const {request:r,batchId,changes}=event;
 if(r.action==='APPLY')s.batches.set(batchId,{changes});
 const active=r.action!=='CANCEL';s.active.set(batchId,active);
 for(const c of changes)if(active)s.fields.set(c.key,{batchId,change:c});else s.fields.delete(c.key);
 s.events.push(event);s.requests.set(r.requestId,event);
 s.checkpoint={schemaVersion:1,baseCheckpointSha256:ctx.base,eventCount:s.events.length,headEventId:event.eventId,overlaySha256:digest(sortedOverlay(s)),status:'HOLD'};
}
function load(ctx,dir){
 const s=initial(ctx);
 // Only exact numbered immutable publications count; interrupted staging files are never replayed.
 const entries=fs.readdirSync(dir).sort();
 for(const name of entries)check(/^\d{8}\.json$/.test(name)||/^\.stage-[a-f0-9-]+$/.test(name),'unexpected ledger file');
 const files=entries.filter(n=>/^\d{8}\.json$/.test(n));
 for(const [i,n] of files.entries()){
  check(n===fileName(i+1),'ledger gap');
  const p=path.join(dir,n);check(fs.lstatSync(p).isFile(),'unsafe event file');
  advance(ctx,s,parse(fs.readFileSync(p)));
 }
 return s;
}
function view(ctx,s){
 return {schemaVersion:1,checkpoint:s.checkpoint,originalStateSha256:digest(ctx.state),originalCounts:{words:ctx.state.words.length,slots:ctx.state.slots.length,proposals:ctx.state.proposals.length},overlay:sortedOverlay(s),events:s.events,status:'HOLD',linguisticCertification:false,releaseReady:false,permanentIdAllocated:false};
}
function read(genesis,dir){const ctx=context(genesis);return view(ctx,load(ctx,temporaryDir(dir)));}
function syncDir(dir){const fd=fs.openSync(dir,'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function submit(genesis,dir,requestBytes,hook=()=>{}){
 const ctx=context(genesis);dir=temporaryDir(dir);const r=parse(requestBytes);requestBody(r);
 const s=load(ctx,dir),existing=s.requests.get(r.requestId);
 if(existing){check(canonical(existing.request)===canonical(r),'request identity collision');syncDir(dir);return {status:'NOOP',eventId:existing.eventId,checkpoint:s.checkpoint};}
 const event=makeEvent(ctx,s,r); // validate entire batch before touching disk
 const data=wire(event),stage=path.join(dir,'.stage-'+randomUUID()),target=path.join(dir,fileName(event.sequence));
 check(data.length<=2*1024*1024,'event size');
 let fd;
 try{
  hook('before-stage');
  fd=fs.openSync(stage,'wx',0o600);
  const half=Math.floor(data.length/2);fs.writeFileSync(fd,data.subarray(0,half));hook('partial-stage');
  fs.writeFileSync(fd,data.subarray(half));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
  hook('before-publish');
  try{fs.linkSync(stage,target);}catch(e){
   if(e.code!=='EEXIST')throw e;
   const latest=load(ctx,dir),same=latest.requests.get(r.requestId);
   if(same){check(canonical(same.request)===canonical(r),'request identity collision');syncDir(dir);return {status:'NOOP',eventId:same.eventId,checkpoint:latest.checkpoint};}
   throw Error('concurrent write conflict');
  }
  hook('after-publish');
  syncDir(dir);hook('after-sync');
  advance(ctx,s,event);
  return {status:'COMMITTED',eventId:event.eventId,checkpoint:s.checkpoint};
 }finally{
  if(fd!==undefined)fs.closeSync(fd);
  try{fs.unlinkSync(stage);}catch(e){if(e.code!=='ENOENT')throw e;}
 }
}
module.exports={read,submit,wire};
if(require.main===module){
 try{
  const [genesis,dir,mode,file]=process.argv.slice(2),g=fs.readFileSync(genesis);
  // Test-only fault injection; real SIGKILL leaves stage files, never a partial published event.
  const hook=p=>{if(process.env.LEXICAL_B5_KILL===p)process.kill(process.pid,'SIGKILL');if(process.env.LEXICAL_B5_THROW===p)throw Error('simulated fault '+p);};
  const out=mode==='read'?read(g,dir):mode==='submit'?submit(g,dir,fs.readFileSync(file),hook):(()=>{throw Error('unknown mode');})();
  process.stdout.write(wire(out));
 }catch(e){console.error('B5 rejected: '+e.message);process.exitCode=1;}
}
