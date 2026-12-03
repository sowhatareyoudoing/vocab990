'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process'),{test}=require('node:test');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {build}=require('./build-risk-queue.cjs');
const {priorValue,digest,validate,DIRECT}=require('./validate-review-delta.cjs');
const {prepare,verifyPacket,verifySet,template,verifyResponse,wire}=require('./build-review-packets.cjs');
const g=fs.readFileSync(process.env.LEXICAL_GENESIS),{state,checkpoint}=replay(g),risk=build(g);
const p=prepare(g,8),all=p.packets.flatMap(x=>x.words),slots=all.flatMap(w=>w.slots);
const ordered=[...new Set(risk.queue.map(s=>s.wordId))];
const sorted=x=>x.slice().sort();
const wm=new Map(state.words.map(x=>[x.key,x.payload])),sm=new Map(state.slots.map(x=>[x.key,x.payload]));
const snap=state.sources.find(x=>x.key===DIRECT).payload;
const eligible=p.packets.find(x=>x.words.some(w=>w.slots.some(s=>s.b2EvidenceRefs.length)));
const target=eligible.words.find(w=>w.slots.some(s=>s.b2EvidenceRefs.length)),s=target.slots.find(s=>s.b2EvidenceRefs.length);
const packetBytes=wire(eligible);
const fixtureDelta=(w,t)=>{const b={schemaVersion:1,parentCheckpointSha256:digest(checkpoint),mode:'SYNTHETIC_ONLY',status:'HOLD',actor:{id:'fixture-editor',role:'AI_EDITOR'},reviewer:{id:'fixture-reviewer',role:'AI_REVIEWER'},changes:[{wordId:w.wordId,slotId:t.slotId,field:'meaningKo',kind:'REVIEW_FINDING',priorSha256:t.fields.meaningKo.priorSha256,value:'synthetic fixture only',evidence:[t.b2EvidenceRefs[0]],rights:'ORIGINAL_FIXTURE_ONLY_PENDING',status:'HOLD'}]};return {...b,batchId:'review-'+digest(b)};};
const rehashPacket=x=>{const {packetId,...b}=x;return {...b,packetId:'packet-'+digest(b)};};
test('all sizes 5–10, exact full partition and B3 first occurrence order',()=>{
 for(let size=5;size<=10;size++){
  const r=size===8?p:prepare(g,size),words=r.packets.flatMap(x=>x.words),ss=words.flatMap(w=>w.slots),pp=words.flatMap(w=>w.proposals);
  a.deepEqual(words.map(w=>w.wordId),ordered);
  a.deepEqual(sorted(ss.map(x=>x.slotId)),sorted(state.slots.map(x=>x.key)));a.deepEqual(sorted(pp.map(x=>x.proposalId)),sorted(state.proposals.map(x=>x.key)));
  for(const x of r.packets)a.ok(x.words.length>=5&&x.words.length<=size);
  a.equal(r.manifest.metrics.totalPacketBytes,r.packets.reduce((n,x)=>n+wire(x).length,0));
  for(const [i,x] of r.packets.entries()){const e=r.manifest.entries[i];a.equal(e.bytes,wire(x).length);a.equal(e.sha256,hash(wire(x)));a.equal(x.parentCheckpointSha256,digest(checkpoint));a.equal(x.riskQueueSha256,hash(wire(risk)));}
  if(size===5||size===8||size===10)console.log('B4_RESULT '+JSON.stringify({requestedSize:size,...r.manifest.metrics,manifestBytes:wire(r.manifest).length,manifestSha256:hash(wire(r.manifest)),bundleBytes:wire(r).length,bundleSha256:hash(wire(r))}));
 }
});
test('HOLD, full field priors, original status, grades, reasons, rights and proposals',()=>{
 const rm=new Map(risk.queue.map(x=>[x.slotId,x])),pm=new Map(state.proposals.map(x=>[x.key,x.payload]));
 for(const w of all){const original=wm.get(w.wordId);const {senses,...disp}=original.disposition;a.deepEqual(w.originalDisposition,disp);a.deepEqual(w.originalRights,original.original.rights??null);a.equal(w.status,'HOLD');
  for(const t of w.slots){const orig=sm.get(t.slotId),rq=rm.get(t.slotId);a.equal(t.status,'HOLD');a.deepEqual(t.originalQueue,orig.queue);a.deepEqual(t.originalDisposition,orig.disposition);a.deepEqual(t.riskReasons,rq.reasons);a.deepEqual(t.originalRights,orig.original.rights??null);for(const [k,f] of Object.entries(t.fields)){const v=priorValue(original,orig,k);a.deepEqual(f.value,v);a.equal(f.priorSha256,digest(v));}
   for(const [key,records] of Object.entries(t.originalEvidence)){if(key==='toeic'||key==='toeicGrade')continue;const input=orig.original[key];a.equal(records.length,input.length);for(let i=0;i<input.length;i++){a.equal(records[i].recordSha256,digest(input[i]));a.deepEqual(records[i].rights,input[i].rights??null);}}
   const te=orig.original.toeic?.currentEvidence??[];a.equal(t.originalEvidence.toeic.currentEvidence?.length??0,te.length);for(let i=0;i<te.length;i++){a.equal(t.originalEvidence.toeic.currentEvidence[i].recordSha256,digest(te[i]));a.deepEqual(t.originalEvidence.toeic.currentEvidence[i].rights,te[i].rights??null);}
  }
  for(const pr of w.proposals){const o=pm.get(pr.proposalId);a.deepEqual(pr.originalDisposition,o.disposition);a.equal(pr.originalPayloadSha256,digest(o));a.equal(pr.status,'HOLD');}
 }
 a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),g);
});
test('B2 evidence refs resolve exactly, missing refs remain HOLD',()=>{
 let n=0;for(const w of all)for(const t of w.slots){
  const expected=snap.original.evidence.flatMap((r,rowIndex)=>r.id===w.wordId&&r.senses.some(x=>x.senseId===t.slotId)?r.sources.map((x,sourceIndex)=>({x,rowIndex,sourceIndex})).filter(({x})=>x.access==='body'&&x.rights==='reference only; no source sentences or audio reproduced'&&['publisher','url','locator','accessed'].every(k=>typeof x[k]==='string'&&x[k].length)):[]);
  a.equal(t.b2EvidenceRefs.length,expected.length);
  for(const [i,e] of t.b2EvidenceRefs.entries()){const {x,rowIndex,sourceIndex}=expected[i];a.equal(e.rowIndex,rowIndex);a.equal(e.sourceIndex,sourceIndex);a.equal(e.recordSha256,digest(x));a.equal(e.locator,x.locator);a.equal(e.blob,snap.blob);a.equal(e.version,snap.original.version);a.equal(e.rights,'REFERENCE_ONLY_PENDING');}
  if(expected.length)n++;else a.equal(t.deltaEligibility,'HOLD_NO_B2_EVIDENCE');
 }
 a.equal(n,p.manifest.metrics.b2EligibleSlots);a.equal(616-n,p.manifest.metrics.b2NoEvidenceSlots);
});
test('packet set and single packet roundtrip',()=>{a.deepEqual(verifySet(g,wire(p)),p.manifest.metrics);a.deepEqual(verifyPacket(g,packetBytes),eligible);});
test('response template HOLD and real B2 synthetic compatibility',()=>{
 const r=template(eligible);a.equal(verifyResponse(g,packetBytes,wire(r)).holds,r.holds.length);
 r.delta=fixtureDelta(target,s);const v=verifyResponse(g,packetBytes,wire(r));a.deepEqual(v.syntheticDelta,validate(g,wire(r.delta)));a.equal(v.applied,false);
});
test('independent CLI processes deterministic and byte metrics',()=>{
 const run=()=>{const r=spawnSync(process.execPath,[path.join(__dirname,'build-review-packets.cjs'),process.env.LEXICAL_GENESIS,'all','8'],{maxBuffer:32*1024*1024,timeout:30000});a.ifError(r.error);a.equal(r.status,0,r.stderr.toString());return r.stdout;};
 const x=run(),y=run();a.deepEqual(x,y);a.deepEqual(x,wire(p));
});
for(const [name,fn,why] of [
 ['duplicate packet',x=>x.packets[1]=x.packets[0],/packet set mismatch/],
 ['omitted packet',x=>x.packets.pop(),/packet set mismatch/],
 ['duplicate word',x=>x.packets[0].words[1]=x.packets[0].words[0],/packet set mismatch/],
 ['omitted slot',x=>x.packets[0].words[0].slots.pop(),/packet set mismatch/],
 ['manifest bytes tamper',x=>x.manifest.entries[0].bytes++,/packet set mismatch/],
 ['stale manifest parent',x=>x.manifest.parentCheckpointSha256='0'.repeat(64),/stale checkpoint/],
 ['stale manifest risk',x=>x.manifest.riskQueueSha256='0'.repeat(64),/stale risk queue/]
])test('reject '+name,()=>{const x=structuredClone(p);fn(x);a.throws(()=>verifySet(g,wire(x)),why);});
for(const [name,fn,why] of [
 ['rehash altered gloss',x=>x.words[0].slots[0].fields.meaningKo.value='변조',/packet mismatch/],
 ['rehash invented evidence',x=>x.words[0].slots[0].b2EvidenceRefs.push({url:'invented'}),/packet mismatch/],
 ['rehash rights promotion',x=>x.rightsScope='CLEARED',/packet mismatch/],
 ['rehash stale parent',x=>x.parentCheckpointSha256='0'.repeat(64),/stale checkpoint/],
 ['rehash stale risk',x=>x.riskQueueSha256='0'.repeat(64),/stale risk queue/],
 ['rehash omitted word',x=>x.words.pop(),/packet mismatch/],
 ['rehash reordered words',x=>x.words.reverse(),/packet mismatch/]
])test('reject '+name,()=>{const x=structuredClone(eligible);fn(x);a.throws(()=>verifyPacket(g,wire(rehashPacket(x))),why);});
test('reject noncanonical packet and invalid partition',()=>{
 a.throws(()=>verifyPacket(g,Buffer.concat([Buffer.from(' '),packetBytes])),/noncanonical/);
 for(const n of [4,11,5.5,NaN])a.throws(()=>prepare(g,n),/packet size/);
 a.throws(()=>prepare(Buffer.concat([g,Buffer.from('x')]),8),/unapproved genesis bytes/);
});
test('reject duplicate/omitted HOLD, promotion and wrong packet response',()=>{
 for(const mutate of [r=>r.holds[1]=r.holds[0],r=>r.holds.pop(),r=>r.holds[0].status='PASS',r=>r.packetId='wrong']){
  const r=template(eligible);mutate(r);a.throws(()=>verifyResponse(g,packetBytes,wire(r)),/response/);
 }
});
test('reject valid B2 delta targeting another packet',()=>{
 const other=p.packets.find(x=>x.packetId!==eligible.packetId&&x.words.some(w=>w.slots.some(s=>s.b2EvidenceRefs.length)));
 a.ok(other,'fixture requires multiple eligible packets');
 const w=other.words.find(w=>w.slots.some(s=>s.b2EvidenceRefs.length)),t=w.slots.find(s=>s.b2EvidenceRefs.length);
 const r=template(eligible);r.delta=fixtureDelta(w,t);a.equal(validate(g,wire(r.delta)).status,'VALID_HOLD_ONLY');
 a.throws(()=>verifyResponse(g,packetBytes,wire(r)),/out-of-packet delta/);
});
test('reject B2 invented evidence or change without evidence',()=>{
 for(const mutate of [b=>b.changes[0].evidence[0].locator='invented',b=>b.changes[0].evidence=[]]){
  const r=template(eligible),b=fixtureDelta(target,s);mutate(b);delete b.batchId;b.batchId='review-'+digest(b);r.delta=b;a.throws(()=>verifyResponse(g,packetBytes,wire(r)),/source locator|evidence count/);
 }
});
