'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process'),{test}=require('node:test');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {build,wordReasons,slotReasons,tier,order}=require('./build-risk-queue.cjs');
const bytes=fs.readFileSync(process.env.LEXICAL_GENESIS),r=build(bytes),dir=path.resolve(__dirname,'..');
const source=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
const d=source('release-adr027/catalog500-disposition-v0521.json'),q=source('release-adr027/remaining-qc-v0521.json'),c=source('catalog500.json');
const ids=xs=>xs.slice().sort();
test('independent frozen catalog/disposition/queue coverage and uniqueness',()=>{
 a.deepEqual(ids(r.words.map(x=>x.wordId)),ids([...c.existingEntries.map(x=>x.id),...c.newEntries.map(x=>x.temporaryId)]));
 a.deepEqual(ids(r.queue.map(x=>x.slotId)),ids(q.slots.map(x=>x.senseId)));
 a.deepEqual(ids(r.proposals.map(x=>x.proposalId)),ids(c.existingProposals.map(x=>x.proposalId)));
 a.equal(new Set(r.words.map(x=>x.wordId)).size,500);a.equal(new Set(r.queue.map(x=>x.slotId)).size,616);a.equal(new Set(r.proposals.map(x=>x.proposalId)).size,25);
});
test('complete original dispositions, blockers, grades, flags and HOLD preserved',()=>{
 const wm=new Map(r.words.map(x=>[x.wordId,x])),sm=new Map(r.queue.map(x=>[x.slotId,x])),pm=new Map(r.proposals.map(x=>[x.proposalId,x]));
 for(const row of d.rows){const w=wm.get(row.id);a.deepEqual(w.originalDisposition,row);a.equal(w.reviewStatus,'HOLD');a.deepEqual(ids(w.slotIds),ids(row.senses.map(x=>x.id)));for(const s of row.senses){a.deepEqual(sm.get(s.id).originalDisposition,s);a.equal(sm.get(s.id).wordId,row.id);}}
 for(const s of q.slots){const x=sm.get(s.senseId);a.deepEqual(x.originalQueue,s);a.equal(x.reviewStatus,'HOLD');a.equal(x.originalQueue.priorGrade,s.priorGrade);}
 for(const p of d.proposals)a.deepEqual(pm.get(p.proposalId).originalDisposition,p);
 a.equal(r.status,'HOLD');a.equal(r.linguisticCertification,false);for(const k of ['actualExamFrequency','actualExamRank','actualExamCoverage'])a.equal(r[k],null);
});
test('exact pinned payload digests and proposal mappings',()=>{
 const {state,checkpoint}=replay(bytes),digest=v=>hash(canonical(v));
 a.equal(r.parentCheckpointSha256,digest(checkpoint));
 for(const [input,output,key] of [[state.words,r.words,'wordId'],[state.slots,r.queue,'slotId'],[state.proposals,r.proposals,'proposalId']]){
  const m=new Map(output.map(x=>[x[key],x]));for(const x of input)a.equal(m.get(x.key).originalPayloadSha256,digest(x.payload));
 }
 for(const p of c.existingProposals){const x=r.proposals.find(y=>y.proposalId===p.proposalId),w=r.words.find(y=>y.wordId===x.wordId);a.equal(w.headword,p.headword);if(p.existingWordId)a.equal(x.wordId,p.existingWordId);a.ok(w.proposalIds.includes(x.proposalId));}
});
test('all 443 historical no-direct-link slots flagged; no claim of evidence sufficiency',()=>{
 const no=q.slots.filter(x=>x.sourceState==='no direct link').map(x=>x.senseId);
 a.equal(no.length,443);a.deepEqual(ids(r.queue.filter(x=>x.reasons.some(y=>y.code==='NO_DIRECT_LINK')).map(x=>x.slotId)),ids(no));
 a.equal(r.queue.filter(x=>x.reasons.some(y=>y.code==='QC_UNRESOLVED')).length,616);
});
test('all prior multi-slot and finance/legal topic entries high',()=>{
 for(const w of r.words.filter(x=>x.slotIds.length>1))a.ok(w.reasons.some(x=>x.code==='MULTI_SENSE_CANDIDATE'));
 for(const o of c.existingEntries.filter(x=>['finance','legal'].includes(x.topic))){const w=r.words.find(x=>x.wordId===o.id);a.equal(w.riskTier,'HIGH');a.ok(w.reasons.some(x=>x.code===o.topic.toUpperCase()+'_CANDIDATE'));}
});
test('known screening candidates and reasons (not lexical validation)',()=>{
 for(const [word,code] of [['record','POS_PRONUNCIATION_CANDIDATE'],['contract','POS_PRONUNCIATION_CANDIDATE'],['refund','MEANING_OVERLAP_CANDIDATE'],['outstanding','MULTI_SENSE_CANDIDATE'],['bankruptcy','FINANCE_CANDIDATE'],['attorney','LEGAL_CANDIDATE']]){
  const w=r.words.find(x=>x.headword===word);a.ok(w,word);a.ok(w.reasons.some(x=>x.code===code),word+' '+code);a.equal(w.riskTier,'HIGH');
 }
});
test('synthetic exact gloss overlap, POS contrast, variant and missing IPA',()=>{
 const w={original:{headword:'fixture',ipa:{variants:[{value:'/x/'}]}},disposition:{id:'fixture'}};
 const s=(key,pos,meaningKo)=>({key,payload:{original:{pos,meaningKo}}});
 const rr=wordReasons(w,[s('s1','noun',' 동일  뜻 '),s('s2','noun','동일 뜻'),s('s3','verb','다른 뜻')],[]);
 const codes=rr.map(x=>x.code);for(const k of ['MEANING_OVERLAP_CANDIDATE','MULTI_POS_CANDIDATE','MULTI_SENSE_CANDIDATE','PRONUNCIATION_VARIANT_REVIEW','PRONUNCIATION_MISSING'])a.ok(codes.includes(k),k);
 a.equal(tier(rr),'HIGH');a.equal(tier([]),'STANDARD');
});
test('synthetic slot gaps and no-direct-link preserve elevated priority',()=>{
 const rr=slotReasons({queue:{senseId:'fixture',sourceState:'no direct link',blockers:['dictionary evidence pending']},original:{pos:null},disposition:{directFollowupLinked:false}});
 for(const k of ['NO_DIRECT_LINK','EVIDENCE_RECHECK','EVIDENCE_UNRESOLVED','QC_UNRESOLVED','LEARNING_FIELD_GAP'])a.ok(rr.some(x=>x.code===k),k);
 a.equal(tier(rr),'ELEVATED');
});
test('queue is fully ordered with stable ID ties and no discarded prior priority',()=>{
 for(let i=1;i<r.queue.length;i++)a.ok(order(r.queue[i-1],r.queue[i])<0);
 for(const x of r.queue){a.equal(x.riskTier,tier(x.reasons));a.ok(x.reasons.every(y=>y.refs.length&&y.basis.length));}
 for(const w of r.words)a.equal(w.riskTier,tier(w.reasons));
 a.equal(Object.values(r.metrics.slotTiers).reduce((x,y)=>x+y,0),616);a.equal(Object.values(r.metrics.wordTiers).reduce((x,y)=>x+y,0),500);
});
test('deterministic independent processes and unchanged genesis',()=>{
 const run=()=>{const x=spawnSync(process.execPath,[path.join(__dirname,'build-risk-queue.cjs'),process.env.LEXICAL_GENESIS],{maxBuffer:32*1024*1024,timeout:30000});a.ifError(x.error);a.equal(x.status,0,x.stderr.toString());return x.stdout;};
 const x=run(),y=run();a.deepEqual(x,y);a.deepEqual(JSON.parse(x),r);a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),bytes);
 console.log('B3_RESULT '+JSON.stringify({...r.metrics,bytes:x.length,sha256:hash(x)}));
});
test('reject tampered and truncated genesis',()=>{
 a.throws(()=>build(Buffer.concat([bytes,Buffer.from('x')])),/unapproved genesis bytes/);
 a.throws(()=>build(bytes.subarray(0,-1)),/unapproved genesis bytes/);
});
