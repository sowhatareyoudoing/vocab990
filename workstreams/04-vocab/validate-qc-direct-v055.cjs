'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const prior=require('./validate-qc-direct-v053.cjs');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),json=n=>JSON.parse(read(n));
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const unique=(a,key)=>{const m=new Map();for(const x of a){const k=key(x);assert(nonempty(k)&&!m.has(k),'duplicate key');m.set(k,x)}return m};
function inputs(){return {prior:prior.inputs(),raw53:read('qc-direct-followup-v053.json'),raw54:read('qc-direct-followup-v054.json'),follow54:json('qc-direct-followup-v054.json'),follow55:json('qc-direct-followup-v055.json'),csv54:read('qc-direct-followup-v054.csv'),csv55:read('qc-direct-followup-v055.csv')}}
function check(a){
 const old=prior.check(a.prior);
 assert.equal(prior.blob(a.raw53),'c8199c3d151bf585b34a7ebd3b5bf314629dd5f9','frozen v053');assert.deepEqual(JSON.parse(a.raw53),a.prior.follow53);
 assert.equal(prior.blob(a.raw54),'8117d35611553c8792e085f08806c6d0fbcae4e6','frozen v054');
 const b=a.prior.prior.base.base, words=unique(b.existingEntries,r=>r.id);
 const oldRecords=[...a.prior.prior.follow.records,...a.prior.follow52.records,...a.prior.follow53.records];
 const seen=new Set(oldRecords.map(r=>r.id)),senses=new Set(oldRecords.flatMap(r=>r.senses.map(s=>s.senseId??s.id)));
 const source=s=>{assert(s.access==='body'&&/^https:\/\//.test(s.url)&&nonempty(s.publisher)&&nonempty(s.locator)&&nonempty(s.scope)&&nonempty(s.rights)&&/^\d{4}-\d{2}-\d{2}$/.test(s.accessed),'source record')};
 const batches=[];
 for(const [o,ver,prev,stored,slots,expected] of [[a.follow54,'054',prior.blob(a.raw53),a.csv54,5,{W1:3,W2:2}],[a.follow55,'055',prior.blob(a.raw54),a.csv55,6,{W1:5,W2:1}]]){
  assert.equal(o.format,'VOCAB990_ADR014_DIRECT_FOLLOWUP_V'+ver);assert.equal(o.version,'qc500-v0.5.'+ver.slice(-1));assert.equal(o.baselineBlob,prior.blob(a.prior.rawBase));assert.equal(o.previousFollowupBlob,prev,'previous ledger');assert(nonempty(o.scope));assert.equal(o.records.length,5);unique(o.records,r=>r.id);
  let count=0;const grades={W1:0,W2:0};
  for(const r of o.records){
   assert(!seen.has(r.id),'overlapping word');seen.add(r.id);const w=words.get(r.id);assert(w&&w.headword===r.word,'word identity');assert.equal(r.qc,'review-needed');for(const k of ['releaseReady','humanReviewed','permanentIdAllocated'])assert.equal(r[k],false,k);
   assert(!Object.hasOwn(r,'proposedGrade'),'word-level grade');assert(r.pronunciation.status.includes('not approved'),'IPA not approved');assert(/^\/[^/]+\/$/.test(r.pronunciation.ipaCandidate),'IPA format');if(r.pronunciation.variantCandidate!==null)assert(/^\/[^/]+\/$/.test(r.pronunciation.variantCandidate),'variant format');
   assert.equal(r.sources.length,2);unique(r.sources,s=>s.publisher);unique(r.sources,s=>s.url);r.sources.forEach(source);
   const contexts=unique(r.contexts,c=>c.documentGroup);unique(r.contexts,c=>c.url);r.contexts.forEach(source);const referenced=new Set();
   assert.equal(r.senses.length,w.senses.length,'missing sense');const orig=unique(w.senses,s=>s.id);unique(r.senses,s=>s.senseId);
   for(const s of r.senses){
    assert(!senses.has(s.senseId),'overlapping sense');senses.add(s.senseId);const x=orig.get(s.senseId);assert(x&&x.pos===s.pos&&x.meaningKo===s.baselineMeaningKo,'sense identity');assert.equal(s.priorGrade,x.toeic.grade,'prior grade');assert.deepEqual(s.reviewedOriginalFields,{collocations:x.collocations,examples:x.examples},'original fields');assert.equal(s.releaseReady,false);
    assert(nonempty(s.fieldReviewNote)&&nonempty(s.sourceComparison),'review note');assert(s.proposedMeaningKo===null||nonempty(s.proposedMeaningKo),'meaning proposal');
    if(s.proposedFieldPatch!==null){assert(typeof s.proposedFieldPatch==='object'&&!Array.isArray(s.proposedFieldPatch));for(const [k,v] of Object.entries(s.proposedFieldPatch))assert(['meaningKo','collocationEn','collocationKo','exampleKo','separateSenseProposal'].includes(k)&&nonempty(v),'unapproved patch field')}
    assert(Array.isArray(s.contextRefs)&&[1,2].includes(s.contextRefs.length),'context count');assert.equal(new Set(s.contextRefs).size,s.contextRefs.length,'duplicate context ref');for(const ref of s.contextRefs){assert(contexts.has(ref),'unknown context');referenced.add(ref)}
    const grade=s.contextRefs.length===2?'W2':'W1';assert.equal(s.gradeProposal,grade,'grade scope');if(grade==='W2')assert.equal(new Set(s.contextRefs.map(ref=>contexts.get(ref).publisher)).size,2,'W2 publisher screen');grades[grade]++;count++;
   }
   assert.equal(referenced.size,contexts.size,'unused context');
  }
  assert.equal(count,slots);assert.deepEqual(grades,expected);assert.equal(prior.csv(o),stored,'CSV parity');batches.push({version:o.version,words:5,senses:count,grades});
 }
 assert.deepEqual(a.follow54,JSON.parse(a.raw54),'v054 object');
 const first100=[...seen].filter(id=>words.has(id)).length;
 assert.equal(seen.size,52);assert.equal(senses.size,69);assert.equal(first100,29);
 return {batches,cumulativeFollowupWords:seen.size,cumulativeFollowupSenses:senses.size,first100,releaseReady:0,humanReviewed:0,previousPartialLinked:old.partialLinked,previousPartialNotLinked:old.partialNotLinked}
}
module.exports={inputs,check};
if(require.main===module){if(process.argv.includes('--release')){console.error('release gate remains locked');process.exitCode=1}else console.log(JSON.stringify(check(inputs())))}
