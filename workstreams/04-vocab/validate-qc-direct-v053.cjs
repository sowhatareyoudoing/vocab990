'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const v51=require('./validate-qc-direct-v051.cjs');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),json=n=>JSON.parse(read(n));
const blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const unique=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r);assert(nonempty(k)&&!m.has(k),'duplicate or invalid key');m.set(k,r)}return m};
const csv=o=>{const enc=v=>{const s=String(v??'');assert(!/^[=+@\-\t\r\n]/.test(s),'unsafe CSV field');return '"'+s.replace(/"/g,'""')+'"'};return [['id','word','senseId','pos','baselineMeaningKo','gradeProposal','contextCount','ipaCandidate','releaseReady'],...o.records.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.senseId,s.pos,s.baselineMeaningKo,s.gradeProposal,s.contextRefs.length,r.pronunciation.ipaCandidate,s.releaseReady]))].map(a=>a.map(enc).join(',')).join('\n')+'\n'};
function inputs(){return {prior:v51.inputs(),rawBase:read('catalog500.json'),raw51:read('qc-direct-followup-v051.json'),raw52:read('qc-direct-followup-v052.json'),draft:json('qc-new400-content.json'),follow52:json('qc-direct-followup-v052.json'),follow53:json('qc-direct-followup-v053.json'),csv52:read('qc-direct-followup-v052.csv'),csv53:read('qc-direct-followup-v053.csv')}}
function check(a){
 v51.check(a.prior);
 const d=a.prior.base.base, baseBlob=blob(a.rawBase);
 assert.equal(baseBlob,'b1f3f5904f9655f8299f69a2f3e6c3f6f717267e','baseline blob');
 assert.deepEqual(JSON.parse(a.rawBase),d,'baseline object');
 assert.equal(blob(a.raw51),'39cee900db0ef1abe55fe334178cbd9ebe706a5f','frozen v051');
 assert.deepEqual(JSON.parse(a.raw51),a.prior.follow,'v051 object');
 assert.equal(blob(a.raw52),'1f63c511a1307174ff8d2eb2d6e51642879d5ef5','frozen v052');
 const words=new Map([...d.existingEntries.map(r=>[r.id,{word:r.headword,senses:r.senses.map(s=>({...s,fields:{collocations:s.collocations,examples:s.examples}}))}]),...d.newEntries.map(r=>{const dr=a.draft.rows.find(x=>x.temporaryId===r.temporaryId);return [r.temporaryId,{word:r.headword,senses:[...(r.general?[{...r.general,id:r.temporaryId+':g',fields:{collocation:dr.generalAddition.collocation,example:dr.generalAddition.example}}]:[]),{...r.target,id:r.temporaryId+':t',fields:{collocation:r.target.collocation,example:r.target.example}}]}]})]);
 const seenWords=new Set(a.prior.follow.records.map(r=>r.id)),seenSenses=new Set(a.prior.follow.records.flatMap(r=>r.senses.map(s=>s.id)));
 const allPartial=new Set([...a.prior.base.first.records.flatMap(r=>r.senses.filter(s=>s.wordnetReview.assessment.startsWith('partial')).map(s=>s.senseId)),...a.prior.batches.flatMap(b=>b.rows.flatMap(r=>r.senses.filter(s=>s.assessment.startsWith('partial')).map(s=>s.id)))]);
 assert.equal(allPartial.size,139);
 const allowedPatch=new Set(['meaningKo','collocationEn','collocationKo','exampleKo','separateSenseProposal']);
 const source=s=>{assert(s.access==='body'&&/^https:\/\//.test(s.url)&&nonempty(s.publisher)&&nonempty(s.locator)&&nonempty(s.scope)&&nonempty(s.rights),'source record');assert(/^\d{4}-\d{2}-\d{2}$/.test(s.accessed),'source date')};
 const batches=[];
 for(const [o,ver,n,slots,prev,stored,expectedGrades,partialCount] of [[a.follow52,'052',5,8,blob(a.raw51),a.csv52,{D:3,W1:4,W2:1},6],[a.follow53,'053',7,10,blob(a.raw52),a.csv53,{D:5,W1:3,W2:2},7]]){
  assert.equal(o.version,'qc500-v0.5.'+ver.slice(-1));assert.equal(o.format,'VOCAB990_ADR014_DIRECT_FOLLOWUP'+(ver==='052'?'_V052':'_V053'));assert.equal(o.baselineBlob,baseBlob);assert.equal(o.previousFollowupBlob,prev,'previous ledger');assert.equal(o.records.length,n);
  assert(nonempty(o.scope),'scope missing');unique(o.records,r=>r.id);let count=0,partial=0;const grades={D:0,W1:0,W2:0};
  for(const r of o.records){
   assert(!seenWords.has(r.id),'overlapping word');seenWords.add(r.id);const w=words.get(r.id);assert(w&&w.word===r.word,'word identity');
   assert.equal(r.qc,'review-needed');for(const k of ['releaseReady','humanReviewed','permanentIdAllocated'])assert.equal(r[k],false,k);
   assert(!Object.hasOwn(r,'proposedGrade'),'word-level grade');
   assert(r.pronunciation.status.includes('not approved'),'IPA not approved');assert(/^\/[^/]+\/$/.test(r.pronunciation.ipaCandidate),'IPA format');if(r.pronunciation.variantCandidate!==null)assert(/^\/[^/]+\/$/.test(r.pronunciation.variantCandidate),'variant format');
   assert.equal(r.sources.length,2);unique(r.sources,s=>s.publisher);r.sources.forEach(source);assert.equal(new Set(r.sources.map(s=>s.url)).size,2,'duplicate source URL');
   const contexts=unique(r.contexts,c=>c.documentGroup);r.contexts.forEach(source);assert.equal(new Set(r.contexts.map(s=>s.url)).size,r.contexts.length,'duplicate context URL');
   assert.equal(r.senses.length,w.senses.length,'missing sense');const sm=unique(w.senses,s=>s.id);unique(r.senses,s=>s.senseId);
   for(const s of r.senses){
    assert(!seenSenses.has(s.senseId),'overlapping sense');seenSenses.add(s.senseId);const orig=sm.get(s.senseId);assert(orig&&orig.pos===s.pos&&orig.meaningKo===s.baselineMeaningKo,'sense identity');
    assert.deepEqual(s.reviewedOriginalFields,orig.fields,'original fields');assert.equal(s.releaseReady,false);
    assert(nonempty(s.fieldReviewNote)&&nonempty(s.sourceComparison),'review note');assert(s.proposedMeaningKo===null||nonempty(s.proposedMeaningKo),'meaning proposal');
    if(s.proposedFieldPatch!==null){assert(typeof s.proposedFieldPatch==='object'&&!Array.isArray(s.proposedFieldPatch),'patch');for(const [k,v] of Object.entries(s.proposedFieldPatch))assert(allowedPatch.has(k)&&nonempty(v),'unapproved patch field')}
    assert(Array.isArray(s.contextRefs));assert.equal(new Set(s.contextRefs).size,s.contextRefs.length,'duplicate context ref');for(const ref of s.contextRefs)assert(contexts.has(ref),'unknown context');
    const grade=s.contextRefs.length===0?'D':s.contextRefs.length===1?'W1':'W2';assert.equal(s.gradeProposal,grade,'grade scope');if(grade==='W2')assert(new Set(s.contextRefs.map(ref=>contexts.get(ref).publisher)).size>=2,'W2 publisher independence screen');
    grades[grade]++;count++;if(allPartial.has(s.senseId))partial++;
   }
  }
  assert.equal(count,slots);assert.equal(partial,partialCount);assert.deepEqual(grades,expectedGrades);assert.equal(csv(o),stored,'CSV parity');batches.push({version:o.version,words:n,senses:slots,partial,grades});
 }
 assert.deepEqual(a.follow52,JSON.parse(a.raw52),'v052 object');
 const linkedPartial=[...allPartial].filter(s=>seenSenses.has(s)).length;
 return {batches,cumulativeFollowupWords:seenWords.size,cumulativeFollowupSenses:seenSenses.size,partialTotal:allPartial.size,partialLinked:linkedPartial,partialNotLinked:allPartial.size-linkedPartial,releaseReady:0,humanReviewed:0}
}
module.exports={inputs,check,csv,blob};
if(require.main===module){if(process.argv.includes('--release')){console.error('release gate remains locked');process.exitCode=1}else console.log(JSON.stringify(check(inputs())))}
