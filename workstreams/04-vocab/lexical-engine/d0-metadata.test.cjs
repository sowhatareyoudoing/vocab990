'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),{test}=require('node:test'),{spawnSync}=require('node:child_process');
const {load,validate,fixtureRequest,wire,pin,PINS}=require('./d0-metadata.cjs'),{digest}=require('./validate-review-delta.cjs');
const g=fs.readFileSync(process.env.LEXICAL_GENESIS),ctx=load(g),p=ctx.packets(),all=p.packets.flatMap(w=>w.slots);
const standard=all.find(s=>!s.highRisk),high=all.find(s=>s.highRisk),target=high.slotId;
const make=(labels,field='meaningKo',id=target)=>fixtureRequest(ctx,id,field,labels);
const check=r=>validate(ctx,wire(r));
const amend=(r,fn)=>{const x=structuredClone(r);fn(x);delete x.requestId;return {...x,requestId:'d0-fixture-'+digest(x)};};
const good=['lex-a','lex-b','context'];
test('pinned registry, 500/616 and fixed sample metadata parity',()=>{
 a.deepEqual(p.counts,{registry:163,words:500,slots:616,sampleWords:30,sampleSlots:35});a.equal(new Set(p.packets.map(w=>w.wordId)).size,30);a.equal(new Set(all.map(s=>s.slotId)).size,35);
 a.equal(all.filter(s=>s.b2Class==='SYNTHETIC_ONLY').length,6);a.equal(all.filter(s=>s.b2Class==='HISTORICAL_LINK_NOT_ADMITTED').length,15);a.equal(all.filter(s=>s.b2Class==='NO_DIRECT_LINK').length,14);
 a.ok(all.every(s=>s.status==='HOLD'&&s.reviewStatus==='NOT_RUN'&&!s.actualUseApproved&&s.b2Unchanged));a.equal(p.packets.flatMap(w=>w.proposalIds).length,4);
 a.ok(p.packets.every(w=>w.status==='HOLD'&&!w.releaseReady&&!w.linguisticCertification));a.ok(standard&&high);
});
test('actual registry is fail closed even matching pinned WordNet metadata',()=>{
 const r=ctx.resolve({sourceKey:'wordnet-3.0',publisher:'Princeton University',version:'3.0 (2006)',sourceSha256:'cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59',hashScope:'Historical NLTK archive SHA-256; not a newly obtained file hash',locator:'기존 NLTK archive / synset offsets'});
 a.equal(r.status,'HOLD');a.equal(r.actualUseApproved,false);a.ok(r.blockers.includes('APPROVAL_MISSING'));a.ok(r.blockers.includes('EXACT_RECORD_UNVERIFIED'));
 const u=ctx.resolve({sourceKey:'unknown-host.example',publisher:null,version:null,sourceSha256:null,hashScope:null,locator:null});a.deepEqual(u.blockers,['UNKNOWN_SOURCE']);
});
test('CMU actual version alone insufficient; no host inference',()=>{
 const r=ctx.resolve({sourceKey:'cmudict-7479086',publisher:null,version:'74790861f652b15e4ac49015a90074ad62a27690',sourceSha256:'0'.repeat(64),hashScope:'dict',locator:'unverified'});a.equal(r.status,'HOLD');a.ok(r.blockers.includes('SOURCE_DIGEST_MISMATCH'));a.ok(r.blockers.includes('APPROVAL_MISSING'));
});
test('fixture-only standard and high risk shape controls',()=>{
 for(const r of [make(['lex-a','lex-b'],'meaningKo',standard.slotId),make(good),make([...good,'pron-a','pron-b'],'ipaUS')]){
  const x=check(r);a.equal(x.fixtureGate,'FIXTURE_STRUCTURE_PASS');a.equal(x.status,'HOLD');a.ok(!x.actualUseApproved&&!x.applied&&!x.linguisticCertification&&!x.releaseReady);
 }
});
for(const [label,expected] of [['unknown','RIGHTS_UNKNOWN'],['denied','RIGHTS_DENIED'],['restricted','RIGHTS_RESTRICTED'],['unapproved','APPROVAL_MISSING'],['expired','APPROVAL_EXPIRED'],['unknown-lineage','INDEPENDENCE_UNKNOWN'],['snippet','BODY_NOT_OBSERVED'],['ai-blocked','AI_TRANSFER_BLOCKED'],['notice-unmet','NOTICE_UNMET'],['region-unknown','REGION_UNCLEARED'],['conflicting','RIGHTS_CONFLICT']])test('blocked '+label,()=>{
 const x=check(make(['lex-a','lex-b','context',label]));a.equal(x.fixtureGate,'BLOCKED');a.ok(x.blockers.includes(expected));a.equal(x.actualUseApproved,false);
});
for(const label of ['lex-mirror','lex-reprint','lex-upstream'])test('same origin '+label,()=>{
 const x=check(make(['lex-a',label,'context']));a.equal(x.fixtureGate,'BLOCKED');a.ok(x.blockers.includes('SAME_LINEAGE'));
});
for(const [labels,field,id] of [[['lex-a'],'meaningKo',standard.slotId],[['lex-a','lex-b'],'meaningKo',target],[good,'ipaUS',target],[[],'context',target]])test('insufficient roles '+field+' '+labels.length,()=>{
 a.ok(check(make(labels,field,id)).blockers.includes('EVIDENCE_INSUFFICIENT'));
});
const mutations=[
 ['wrong word',r=>r.wordId='wrong',/SLOT_POS_MISMATCH/],['wrong slot',r=>r.slotId='wrong',/SLOT_POS_MISMATCH/],['wrong POS',r=>r.pos='wrong',/SLOT_POS_MISMATCH/],['wrong field',r=>r.field='releaseReady',/UNKNOWN_FIELD/],
 ['stale registry',r=>r.bindings.registryBlob='0'.repeat(40),/STALE_CHECKPOINT/],['stale sample',r=>r.bindings.sampleBlob='0'.repeat(40),/STALE_CHECKPOINT/],['stale prior',r=>r.priorPayloadSha256='0'.repeat(64),/STALE_PRIOR/],['stale word',r=>r.priorWordSha256='0'.repeat(64),/STALE_PRIOR/],
 ['real mode',r=>r.mode='ACTUAL',/SCOPE/],['release claim',r=>r.status='PASS',/SCOPE/],['raw text',r=>r.evidence[0].sourceText='fixture forbidden payload',/SCHEMA_FIELDS/],['extra field',r=>r.value='fixture forbidden payload',/SCHEMA_FIELDS/],
 ['unknown source',r=>r.evidence[0].sourceKey='wordnet-3.0',/UNKNOWN_SOURCE/],['wrong version',r=>r.evidence[0].version='wrong',/EVIDENCE_METADATA_MISMATCH/],['wrong hash',r=>r.evidence[0].sourceSha256='0'.repeat(64),/EVIDENCE_METADATA_MISMATCH/],['wrong scope',r=>r.evidence[0].hashScope='actual body',/EVIDENCE_METADATA_MISMATCH/],['wrong locator',r=>r.evidence[0].locator='wrong',/EVIDENCE_METADATA_MISMATCH/],['wrong publisher',r=>r.evidence[0].publisher='wrong',/EVIDENCE_METADATA_MISMATCH/],['swapped slot',r=>r.evidence[0].slotId=standard.slotId,/EVIDENCE_METADATA_MISMATCH/],['wrong ref POS',r=>r.evidence[0].pos='wrong',/EVIDENCE_METADATA_MISMATCH/],['forged lineage',r=>r.evidence[0].lineageGroup='fake-independent',/EVIDENCE_METADATA_MISMATCH/],['forged approval',r=>r.evidence[0].approvalRef='fake-approval',/EVIDENCE_METADATA_MISMATCH/],['wrong record digest',r=>r.evidence[0].recordSha256='0'.repeat(64),/EVIDENCE_METADATA_MISMATCH/],['duplicate',r=>r.evidence.push(r.evidence[0]),/DUPLICATE_CONFLICT/],['conflicting duplicate',r=>r.evidence.push({...r.evidence[0],version:'wrong'}),/DUPLICATE_CONFLICT/]
];
for(const [name,fn,re] of mutations)test('reject '+name,()=>a.throws(()=>check(amend(make(good),fn)),re));
test('request digest, canonical bytes and invalid UTF8 fail',()=>{
 const r=make(good);r.requestId='wrong';a.throws(()=>check(r),/REQUEST_DIGEST/);a.throws(()=>validate(ctx,Buffer.from(JSON.stringify(make(good)))),/NONCANONICAL/);a.throws(()=>validate(ctx,Buffer.from([0xff])));
});
test('pinned source map/registry/sample raw bytes cannot be replaced',()=>{
 for(const [n,h] of Object.entries(PINS)){const b=fs.readFileSync(path.join(__dirname,'..',n));a.ok(pin(b,h).equals(b));a.throws(()=>pin(Buffer.concat([b,Buffer.from(' ')]),h),/STALE_PIN/);}
});
test('immutable packet output and independent process exact reproducibility',()=>{
 const bytes=wire(p);a.throws(()=>{p.packets[0].status='PASS';},TypeError);a.deepEqual(wire(ctx.packets()),bytes);
 for(let i=0;i<2;i++){const r=spawnSync(process.execPath,[path.join(__dirname,'d0-metadata.cjs'),process.env.LEXICAL_GENESIS,'packets'],{timeout:30000,maxBuffer:4*1024*1024});a.ifError(r.error);a.equal(r.status,0,r.stderr.toString());a.deepEqual(r.stdout,bytes);}
 a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),g);
 console.log('D0_RESULT '+JSON.stringify({counts:p.counts,bytes:bytes.length,packetSha256:require('./replay-genesis.cjs').hash(bytes),actualUseApproved:0,linguisticCertification:false,status:'HOLD'}));
});
