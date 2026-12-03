'use strict';
// B7-2 ONLY: generated nonlexical fixtures, never a B1/B2-compatible data source.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{performance}=require('node:perf_hooks');
const {canonical,hash,replay}=require('./replay-genesis.cjs');
const {digest,priorValue,validate}=require('./validate-review-delta.cjs');
const {wordReasons,slotReasons,tier,order}=require('./build-risk-queue.cjs');
const {csv}=require('./export-review.cjs');
const MODE='SCALE_FIXTURE_ONLY',sizes=[500,1000,2000,4000],cmp=(a,b)=>a<b?-1:a>b?1:0;
const wire=v=>Buffer.from(canonical(v)+'\n'),check=(ok,msg)=>{if(!ok)throw Error(msg);};
const id=i=>'fixture-word-'+String(i).padStart(6,'0'),sid=(i,j)=>id(i)+':fixture-slot-'+j,srcid=(s,k)=>s+':fixture-ref-'+k;
const normalized=v=>v.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
const gates={status:'HOLD',grade:'U',rights:'SYNTHETIC_REFERENCE_ONLY',humanReviewed:false,releaseReady:false,permanentIdAllocated:false,actualFrequency:null,actualRank:null,actualCoverage:null};
const fields=['meaningKo','grammar'];
const key=c=>canonical([c.slotId,c.field]);
const counts=n=>{let slots=0,refs=0,eligible=0;for(let i=0;i<n;i++){const k=1+i%3;slots+=k;if(i%5!==0){refs+=2*k;eligible+=k;}}return {words:n,slots,refs,eligible};};
function generate(n){
 check(sizes.includes(n),'fixture size');const words=[],slots=[],sources=[];
 for(let i=0;i<n;i++){
  const wordId=id(i),headword='  '+wordId.toUpperCase().replace('F','Ｆ')+'  ',slotIds=[];
  for(let j=0;j<1+i%3;j++){
   const slotId=sid(i,j),refs=[];slotIds.push(slotId);
   if(i%5!==0)for(let k=0;k<2;k++){
    const sourceId=srcid(slotId,k),record={sourceId,slotId,mode:MODE,locator:'fixture-locator-'+k,rights:gates.rights,access:'fixture-only',status:'HOLD'};
    sources.push(record);refs.push({sourceId,recordSha256:digest(record)});
   }
   const pos=j%2?'verb':'noun',original={pos,meaningKo:'합성 표식 '+i+' '+j,collocations:[{en:'fixture pair '+i,ko:'합성 연어'}],examples:[{en:'Fixture sentence '+j+'.',ko:'합성 문장'}],grammar:null};
   slots.push({key:slotId,payload:{wordId,original,refs,disposition:{...gates,id:slotId,priorGrade:'U',directFollowupLinked:false},queue:{wordId,senseId:slotId,priority:i%4,priorGrade:'U',sourceState:'fixture-only; not lexical evidence',blockers:['independent evidence and rights pending'],disposition:'HOLD',...gates}}});
  }
  words.push({key:wordId,payload:{kind:MODE,original:{headword,ipaUS:null,topic:i%7===0?'finance':i%11===0?'legal':'fixture'},slotIds,disposition:{...gates,id:wordId,disposition:'HOLD'}}});
 }
 return {schemaVersion:1,mode:MODE,n,words,slots,sources};
}
function indexed(rows,get,label){
 const m=new Map();for(const r of rows){const k=get(r);check(typeof k==='string'&&!m.has(k),'duplicate '+label);m.set(k,r);}return m;
}
function normalize(raw,n){
 check(raw.mode===MODE&&raw.n===n&&sizes.includes(n),'fixture scope');
 const c=counts(n),wm=indexed(raw.words,x=>x.key,'word ID'),sm=indexed(raw.slots,x=>x.key,'slot ID'),sources=indexed(raw.sources,x=>x.sourceId,'source ID'),heads=new Set(),used=new Set();
 check(wm.size===c.words&&sm.size===c.slots&&sources.size===c.refs,'missing or excess fixture record');
 const words=[],slots=[];
 for(let i=0;i<n;i++){
  const w=wm.get(id(i));check(w,'missing word ID');
  const h=normalized(w.payload.original.headword);check(!heads.has(h),'duplicate normalized headword');heads.add(h);check(h===id(i),'normalized fixture identity');
  check(w.payload.kind===MODE&&w.payload.disposition.disposition==='HOLD','word scope');
  for(const [k,v] of Object.entries(gates))check(w.payload.disposition[k]===v,'word gate');
  const expected=Array.from({length:1+i%3},(_,j)=>sid(i,j));check(canonical(w.payload.slotIds)===canonical(expected),'slot membership');
  words.push({...w,payload:{...w.payload,original:{...w.payload.original,headword:h}}});
  for(const slotId of expected){
   const s=sm.get(slotId);check(s&&s.payload.wordId===w.key&&s.payload.disposition.id===slotId&&s.payload.queue.senseId===slotId&&s.payload.queue.wordId===w.key,'slot reference');
   for(const [k,v] of Object.entries(gates))check(s.payload.disposition[k]===v&&s.payload.queue[k]===v,'slot gate');
   check(s.payload.refs.length===(i%5===0?0:2),'missing reference');
   for(const [k,r] of s.payload.refs.entries()){
    const src=sources.get(r.sourceId);check(src&&r.sourceId===srcid(slotId,k)&&src.slotId===slotId&&src.mode===MODE&&src.rights===gates.rights&&src.status==='HOLD'&&r.recordSha256===digest(src),'reference corruption');
    check(!used.has(r.sourceId),'duplicate reference');used.add(r.sourceId);
   }
   slots.push(s);
  }
 }
 check(used.size===sources.size,'unused reference');
 return {schemaVersion:1,mode:MODE,n,words,slots,sources:[...sources.values()].sort((a,b)=>cmp(a.sourceId,b.sourceId)),counts:c};
}
function buildQueue(base){
 const groups=new Map(base.words.map(w=>[w.key,[]]));for(const s of base.slots){check(groups.has(s.payload.wordId),'orphan slot');groups.get(s.payload.wordId).push(s);}
 const queue=[];
 for(const w of base.words){
  const ss=groups.get(w.key),wr=wordReasons(w.payload,ss,[]);
  for(const s of ss){const reasons=[...wr,...slotReasons(s.payload)].sort((a,b)=>cmp(canonical(a),canonical(b)));queue.push({wordId:w.key,slotId:s.key,riskTier:tier(reasons),reasons,originalQueue:s.payload.queue,originalPayloadSha256:digest(s.payload),status:'HOLD'});}
 }
 queue.sort(order);check(queue.length===base.counts.slots&&new Set(queue.map(r=>r.slotId)).size===queue.length,'queue coverage');
 return {mode:MODE,baseSha256:digest(base),queue};
}
function packets(base,q){
 check(q.mode===MODE&&q.baseSha256===digest(base),'stale queue');
 const expected=buildQueue(base);check(canonical(q)===canonical(expected),'queue corruption');
 const wm=indexed(base.words,x=>x.key,'word'),sm=indexed(base.slots,x=>x.key,'slot'),qm=indexed(q.queue,x=>x.slotId,'queue slot');
 const ids=[...new Set(q.queue.map(x=>x.wordId))],groups=Math.ceil(ids.length/8),min=Math.floor(ids.length/groups),extra=ids.length%groups;
 const baseSha256=q.baseSha256,queueSha256=digest(q),out=[];let offset=0;
 for(let i=0;i<groups;i++){
  const size=min+(i<extra?1:0),wordIds=ids.slice(offset,offset+size);offset+=size;check(size>=5&&size<=8,'packet size');
  const words=wordIds.map(wordId=>{const w=wm.get(wordId);return {wordId,original:w.payload,slots:w.payload.slotIds.map(slotId=>{const s=sm.get(slotId);return {slotId,original:s.payload,risk:qm.get(slotId),prior:Object.fromEntries(fields.map(f=>[f,digest(priorValue(w.payload,s.payload,f))]))};})};});
  const b={schemaVersion:1,mode:MODE,index:i,baseSha256,queueSha256,status:'HOLD',words};out.push({...b,packetId:'fixture-packet-'+digest(b)});
 }
 check(offset===base.n,'packet word omission');const ss=out.flatMap(p=>p.words.flatMap(w=>w.slots.map(s=>s.slotId)));check(ss.length===base.counts.slots&&new Set(ss).size===ss.length,'packet slot omission/duplication');
 return {mode:MODE,baseSha256,queueSha256,packets:out};
}
function context(base,p){
 check(p.mode===MODE&&p.baseSha256===digest(base),'fixture parent');
 return {base,baseSha256:p.baseSha256,words:indexed(base.words,w=>w.key,'word'),slots:indexed(base.slots,s=>s.key,'slot'),packets:indexed(p.packets,p=>p.packetId,'packet')};
}
function init(ctx){return {sequence:0,head:null,baseSha256:ctx.baseSha256,active:new Map(),batches:new Map(),seen:new Map(),events:[]};}
function req(s,action,packetId,batchId,changes){
 const b={schemaVersion:1,mode:MODE,parent:s.head,sequence:s.sequence+1,baseSha256:s.baseSha256,action,packetId,batchId,changes,status:'HOLD'};
 return {...b,requestId:'fixture-request-'+digest(b)};
}
function changesFor(p){
 return p.words.flatMap(w=>w.slots.filter(s=>s.original.refs.length===2).flatMap(s=>fields.map(field=>({wordId:w.wordId,slotId:s.slotId,field,priorSha256:s.prior[field],value:field==='meaningKo'?'합성 변경 '+s.slotId:'fixture finding '+s.slotId,kind:field==='meaningKo'?'REPLACE_PROPOSAL':'REVIEW_FINDING',refs:s.original.refs,status:'HOLD',rights:gates.rights}))));
}
function planned(ctx,s,r){
 const {requestId,...b}=r;check(requestId==='fixture-request-'+digest(b)&&r.mode===MODE&&r.status==='HOLD'&&r.schemaVersion===1,'request identity');
 check(r.baseSha256===ctx.baseSha256&&r.parent===s.head&&r.sequence===s.sequence+1,'stale fixture checkpoint');
 const p=ctx.packets.get(r.packetId);check(p,'unknown packet');
 let changes;
 if(r.action==='APPLY'){
  check(r.batchId==='fixture-batch-'+digest([p.packetId,r.changes])&&!s.batches.has(r.batchId),'duplicate batch');
  changes=changesFor(p);check(changes.length>0&&canonical(changes)===canonical(r.changes),'invalid fixture changes');
  for(const c of changes){
   const sl=ctx.slots.get(c.slotId),w=ctx.words.get(c.wordId);check(sl&&w&&sl.payload.wordId===c.wordId&&c.priorSha256===digest(priorValue(w.payload,sl.payload,c.field)),'stale field or target');
   check(!s.active.has(key(c)),'active field conflict');
  }
 }else{
  const prior=s.batches.get(r.batchId);check(prior&&prior.packetId===r.packetId&&r.changes.length===0,'unknown compensation');
  changes=prior.changes;
  if(r.action==='CANCEL'){check(prior.active&&changes.every(c=>s.active.get(key(c))?.batchId===r.batchId),'cancel conflict');}
  else if(r.action==='RESTORE'){check(!prior.active&&changes.every(c=>!s.active.has(key(c))),'restore conflict');}
  else throw Error('unknown action');
 }
 const e={schemaVersion:1,mode:MODE,sequence:r.sequence,parent:s.head,request:r,changes,status:'HOLD'};
 return {...e,eventId:digest(e)};
}
function advance(ctx,s,e){
 check(!s.seen.has(e.request.requestId),'duplicate request');check(canonical(planned(ctx,s,e.request))===canonical(e),'event tamper');
 const r=e.request;if(r.action==='APPLY')s.batches.set(r.batchId,{packetId:r.packetId,changes:e.changes,active:true});
 const b=s.batches.get(r.batchId);b.active=r.action!=='CANCEL';
 for(const c of e.changes)if(b.active)s.active.set(key(c),{batchId:r.batchId,change:c});else s.active.delete(key(c));
 s.sequence=e.sequence;s.head=e.eventId;s.seen.set(r.requestId,e.eventId);s.events.push(e);
}
const overlay=s=>[...s.active.entries()].sort(([a],[b])=>cmp(a,b)).map(([key,v])=>({key,...v}));
const checkpoint=s=>({schemaVersion:1,mode:MODE,baseSha256:s.baseSha256,eventCount:s.sequence,headEventId:s.head,overlaySha256:digest(overlay(s)),status:'HOLD'});
function replayEvents(ctx,events){const s=init(ctx);for(const e of events)advance(ctx,s,e);return s;}
const eventName=n=>String(n).padStart(8,'0')+'.json';
function loadEvents(io,dir){const names=fs.readdirSync(dir).filter(n=>/^\d{8}\.json$/.test(n)).sort();return names.map((name,i)=>{check(name===eventName(i+1),'event sequence gap');return io.json(path.join(dir,name));});}
function syncDir(dir){const fd=fs.openSync(dir,'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function commit(io,ctx,s,r,dir,fault=null){
 if(s.seen.has(r.requestId))return 'NOOP';
 const e=planned(ctx,s,r),stage=path.join(dir,'.stage-'+randomUUID()),target=path.join(dir,eventName(e.sequence));
 try{
  io.write(stage,wire(e),true);
  if(fault==='before')throw Error('simulated before publication');
  fs.linkSync(stage,target);syncDir(dir);
  if(fault==='after')throw Error('simulated after publication');
  advance(ctx,s,e);return 'COMMITTED';
 }finally{if(fs.existsSync(stage))fs.unlinkSync(stage);}
}
function commitAll(io,base,q,p,dir){
 check(canonical(p)===canonical(packets(base,q)),'packet corruption');
 const ctx=context(base,p);let s=init(ctx),faults=0,apply=0;
 fs.mkdirSync(dir);
 for(const [i,packet] of p.packets.entries()){
  const cs=changesFor(packet);if(!cs.length)continue;
  const batchId='fixture-batch-'+digest([packet.packetId,cs]),r=req(s,'APPLY',packet.packetId,batchId,cs);
  const fault=i===0?'before':i===Math.floor(p.packets.length/2)?'after':null;
  if(fault){
   const before=s.sequence;a.throws(()=>commit(io,ctx,s,r,dir,fault),/simulated/);
   s=replayEvents(ctx,loadEvents(io,dir));a.equal(s.sequence,before+(fault==='after'?1:0));
   a.equal(commit(io,ctx,s,r,dir),fault==='after'?'NOOP':'COMMITTED');faults++;
  }else a.equal(commit(io,ctx,s,r,dir),'COMMITTED');
  apply++;
  if(i%10===0){
   a.equal(commit(io,ctx,s,req(s,'CANCEL',packet.packetId,batchId,[]),dir),'COMMITTED');
   a.equal(commit(io,ctx,s,req(s,'RESTORE',packet.packetId,batchId,[]),dir),'COMMITTED');
  }
 }
 check(faults===2,'fault coverage');check(s.active.size===base.counts.eligible*fields.length,'active field coverage');
 return {checkpoint:checkpoint(s),apply,events:s.sequence,faults,activeFields:s.active.size};
}
function verifyHistory(base,q,p,events,expected){
 check(canonical(p)===canonical(packets(base,q)),'packet corruption');
 const ctx=context(base,p),s=replayEvents(ctx,events);check(canonical(checkpoint(s))===canonical(expected),'trusted fixture checkpoint mismatch');
 check(s.active.size===base.counts.eligible*fields.length,'active field omission');
 return {schemaVersion:1,mode:MODE,status:'HOLD',checkpoint:checkpoint(s),events,overlay:overlay(s)};
}
function output(base,q,p,v){
 const rows=base.slots.map(s=>({slotId:s.key,wordId:s.payload.wordId,originalPayload:s.payload,status:'HOLD'}));
 const review={mode:MODE,status:'HOLD',counts:base.counts,queue:q.queue,packetCount:p.packets.length,checkpoint:v.checkpoint};
 const files={'original.json':wire(base),'review.json':wire(review),'synthetic.json':wire(v),'slots.csv':csv(['slotId','wordId','originalPayload','status'],rows),'events.csv':csv(['sequence','eventId','event'],v.events.map(e=>({sequence:e.sequence,eventId:e.eventId,event:e}))), 'report.md':Buffer.from('# Synthetic scale fixture only — NOT FOR RELEASE\n\n'+canonical({counts:base.counts,packets:p.packets.length,events:v.events.length,activeFields:v.overlay.length,status:'HOLD'})+'\n')};
 const manifest={schemaVersion:1,mode:MODE,status:'HOLD',releaseReady:false,checkpoint:v.checkpoint,files:Object.keys(files).sort(cmp).map(name=>({name,bytes:files[name].length,sha256:hash(files[name])}))};
 files['manifest.json']=wire(manifest);return {files,manifest};
}
function publishFixture(io,dir,b,fault=false){
 const target=path.join(dir,'published');if(fs.existsSync(target)){verifyOutput(io,target,b);return 'NOOP';}
 const stage=path.join(dir,'.stage-'+randomUUID());fs.mkdirSync(stage);
 try{for(const [i,name] of Object.keys(b.files).sort(cmp).entries()){io.write(path.join(stage,name),b.files[name],true);if(fault&&i===0)throw Error('simulated output failure');}
  verifyOutput(io,stage,b);syncDir(stage);fs.renameSync(stage,target);syncDir(dir);return 'COMMITTED';
 }finally{if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});}
}
function verifyOutput(io,dir,b){
 check(fs.existsSync(dir),'unpublished fixture bundle');a.deepEqual(fs.readdirSync(dir).sort(cmp),Object.keys(b.files).sort(cmp),'output file set');
 for(const [name,bytes] of Object.entries(b.files))check(io.read(path.join(dir,name)).equals(bytes),'output bytes mismatch');
}
function ioCounters(){
 let readBytes=0,writeBytes=0;const read=p=>{const b=fs.readFileSync(p);readBytes+=b.length;return b;};
 return {read,json:p=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(read(p))),write:(p,b,sync=false)=>{const fd=fs.openSync(p,'wx',0o600);try{fs.writeFileSync(fd,b);writeBytes+=b.length;if(sync)fs.fsyncSync(fd);}finally{fs.closeSync(fd);}},counts:()=>({readBytes,writeBytes})};
}
function stage(n,dir,phase){
 check(sizes.includes(n),'unsupported fixture scale');const io=ioCounters(),start=performance.now(),p=x=>path.join(dir,x),get=x=>io.json(p(x)),put=(x,v)=>io.write(p(x),wire(v));
 let units=0,unit='words',extra={};
 if(phase==='generate'){const raw=generate(n);put('raw.json',raw);units=n;}
 else if(phase==='normalize'){const b=normalize(get('raw.json'),n);put('base.json',b);units=b.counts.words+b.counts.slots+b.counts.refs;unit='records';}
 else if(phase==='queue'){const b=get('base.json'),q=buildQueue(b);put('queue.json',q);units=q.queue.length;unit='slots';}
 else if(phase==='packets'){const b=get('base.json'),q=get('queue.json'),v=packets(b,q);put('packets.json',v);units=v.packets.length;unit='packets';}
 else if(phase==='commit'){const b=get('base.json'),q=get('queue.json'),pk=get('packets.json'),r=commitAll(io,b,q,pk,p('ledger'));put('anchor.json',r);units=r.events;unit='events';extra={...r};}
 else if(phase==='replay'){const b=get('base.json'),q=get('queue.json'),pk=get('packets.json'),anchor=get('anchor.json'),v=verifyHistory(b,q,pk,loadEvents(io,p('ledger')),anchor.checkpoint);put('replay.json',v);units=v.events.length;unit='events';}
 else if(phase==='export'){const b=get('base.json'),q=get('queue.json'),pk=get('packets.json'),v=get('replay.json'),out=output(b,q,pk,v);fs.mkdirSync(p('out'));a.throws(()=>publishFixture(io,p('out'),out,true),/simulated output failure/);a.throws(()=>verifyOutput(io,p('out/published'),out),/unpublished/);a.equal(publishFixture(io,p('out'),out),'COMMITTED');a.equal(publishFixture(io,p('out'),out),'NOOP');units=out.manifest.files.reduce((n,f)=>n+f.bytes,0)+wire(out.manifest).length;unit='output bytes';extra={bundleBytes:units,manifestSha256:hash(wire(out.manifest)),files:Object.keys(out.files).length};}
 else if(phase==='verify'){
  const b=get('base.json'),q=get('queue.json'),pk=get('packets.json'),anchor=get('anchor.json'),v=verifyHistory(b,q,pk,loadEvents(io,p('ledger')),anchor.checkpoint);
  a.deepEqual(v,get('replay.json'));const out=output(b,q,pk,v);verifyOutput(io,p('out/published'),out);units=v.events.length;unit='events';extra={counts:b.counts,packets:pk.packets.length,activeFields:v.overlay.length,checkpoint:v.checkpoint,manifestSha256:hash(wire(out.manifest))};
 }else if(phase==='negative'){
  const raw=get('raw.json'),b=get('base.json'),q=get('queue.json'),pk=get('packets.json'),events=loadEvents(io,p('ledger')),anchor=get('anchor.json'),ctx=context(b,pk);
  let negatives=0;const reject=(fn,re)=>{a.throws(fn,re);negatives++;};
  const mutate=(x,fn)=>{const y=structuredClone(x);fn(y);return y;};
  reject(()=>normalize(mutate(raw,x=>x.words[1].key=x.words[0].key),n),/duplicate word ID/);
  reject(()=>normalize(mutate(raw,x=>x.words[1].payload.original.headword=x.words[0].payload.original.headword),n),/duplicate normalized headword/);
  reject(()=>normalize(mutate(raw,x=>x.slots.pop()),n),/missing or excess/);
  reject(()=>normalize(mutate(raw,x=>x.sources[0].slotId='fixture-broken'),n),/reference corruption/);
  reject(()=>normalize(mutate(raw,x=>x.slots.find(s=>s.payload.refs.length).payload.refs.pop()),n),/missing reference/);
  reject(()=>packets(b,mutate(q,x=>x.queue.pop())),/queue corruption/);
  reject(()=>verifyHistory(b,q,mutate(pk,x=>x.packets.pop()),events,anchor.checkpoint),/packet corruption/);
  reject(()=>verifyHistory(b,q,pk,events.slice(0,-1),anchor.checkpoint),/trusted fixture checkpoint mismatch/);
  reject(()=>replayEvents(ctx,mutate(events,x=>{x[0].changes[0].value='tampered';delete x[0].eventId;x[0].eventId=digest(x[0]);})),/event tamper/);
  const first=events[0].request,s=replayEvents(ctx,[events[0]]);
  reject(()=>planned(ctx,s,first),/stale fixture checkpoint/);
  reject(()=>planned(ctx,s,req(s,'APPLY',first.packetId,first.batchId,first.changes)),/duplicate batch/);
  // Active claim conflict: simulate a distinct packet referencing the same eligible targets;
  // the real fixture packet validator rejects such overlap earlier. Test the lower guard too.
  const original=ctx.packets.get(first.packetId),other={...original,packetId:'fixture-conflict-probe'};ctx.packets.set(other.packetId,other);
  reject(()=>planned(ctx,s,req(s,'APPLY',other.packetId,'fixture-batch-'+digest([other.packetId,first.changes]),first.changes)),/active field conflict/);
  reject(()=>replay(wire(raw)),/unapproved genesis bytes/);
  reject(()=>validate(wire(raw),wire(first)),/unapproved genesis bytes/);
  units=negatives;unit='negative cases';extra={negatives};
 }else throw Error('unknown phase');
 const elapsedMs=performance.now()-start;return {phase,elapsedMs,maxRssKiB:process.resourceUsage().maxRSS,...io.counts(),units,unit,unitsPerSecond:units/(elapsedMs/1000),...extra};
}
function safeDir(dir){const p=path.resolve(dir),parent=path.dirname(p),root=fs.realpathSync(os.tmpdir());check(path.dirname(parent)===root&&/^lexical-b7-scale-[A-Za-z0-9]+$/.test(path.basename(parent))&&/^run-[ab]$/.test(path.basename(p))&&fs.realpathSync(p)===p,'fixture temporary directory required');return p;}
if(require.main===module){
 try{const [n,dir,phase]=process.argv.slice(2);check(process.argv.length===5,'fixture stage arguments');process.stdout.write(JSON.stringify(stage(Number(n),safeDir(dir),phase))+'\n');}
 catch(e){console.error(e.stack);process.exitCode=1;}
}
