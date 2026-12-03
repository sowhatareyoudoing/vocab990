'use strict';
// Preflight only: checks source record shape and unchanged v059 IDs/fields; not lexical truth.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{test}=require('node:test');
const PINS={'catalog500-disposition-v059.json':'9098d0f587a138ef2453f9e4b52342da7fbc307b','first100-editor-v058.json':'412cf117dcc2f3f486ef79d6a901dda889f08ff0','qc-direct-v059.json':'b9986a11262bc7ae9e9a7a514406c94f5abf62ac','qc-direct-v0510-preflight.json':'22a61d3176501397cf0856ecd9c457ed3b99eb64'};
const need=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.trim().length>0;
const held=x=>x.disposition==='HOLD'&&x.aiQCPassProposed===false&&x.humanReviewed===false&&x.releaseReady===false&&x.permanentIdAllocated===false;
const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
const patch=x=>x===null||x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length>0&&Object.entries(x).every(([k,v])=>['meaningKo','collocationKo','exampleKo'].includes(k)&&str(v));
function inputs(){let j={},blobs={};for(const n of Object.keys(PINS)){const b=fs.readFileSync(path.join(__dirname,n));blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');j[n]=JSON.parse(b)}return {blobs,prior:j['catalog500-disposition-v059.json'],editor:j['first100-editor-v058.json'],batch:j['qc-direct-v0510-preflight.json']}}
function validate({blobs,prior,editor,batch}){
 need(eq(blobs,PINS),'pins');
 need(batch.version==='qc500-v0.5.10-preflight'&&batch.baseHead==='3668980acc1192c50108e9f2d6e478b1e7a9b4a7'&&batch.priorLedgerBlob===PINS['catalog500-disposition-v059.json']&&batch.previousDirectBlob===PINS['qc-direct-v059.json']&&batch.baselineBlob===prior.pins['catalog500.json'],'lineage');
 need(prior.rows.length===500&&prior.metrics.senses===616&&prior.metrics.first100Linked===59&&prior.rows.every(held)&&prior.rows.every(r=>r.senses.every(nil)),'prior HOLD');
 need(eq(batch.records.map(r=>r.id),['v000051','v000052','v000054','v000055']),'batch identities');
 for(const r of batch.records){
  const old=prior.rows.find(x=>x.id===r.id),e=editor.records.find(x=>x.id===r.id);
  need(old&&e&&old.existing&&old.link===null&&old.word===r.word&&e.word===r.word&&r.editorLedgerBlob===PINS['first100-editor-v058.json'],'unlinked identity');
  need(held(r)&&nil(r),'HOLD');
  need(r.sources.length===2&&new Set(r.sources.map(x=>x.publisher)).size===2&&new Set(r.sources.map(x=>x.url)).size===2&&r.contexts.length===1,'source count');
  for(const x of [...r.sources,...r.contexts])need(x.access==='body'&&x.accessed==='2026-12-03'&&/^https:\/\//.test(x.url)&&str(x.locator)&&str(x.scope)&&str(x.rights),'source fields');
  need(r.senses.length===1&&e.senses.length===1&&old.senses.length===1,'sense count');const s=r.senses[0],o=e.senses[0],t=old.senses[0];
  need(eq([s.senseId,s.pos,s.baselineMeaningKo,s.priorGrade],[o.id,o.pos,o.meaningKo,o.priorGrade])&&eq([t.id,t.pos,t.priorGrade],[o.id,o.pos,o.priorGrade])&&eq(s.originalFields,{collocations:o.collocations,examples:o.examples}),'original fields');
  need(s.proposedGrade==='W1'&&eq(s.contextRefs,[r.contexts[0].url])&&r.contexts[0].documentGroup===r.contexts[0].url,'grade scope');
  if(s.priorGrade==='T')need(s.priorTReview?.status.includes('not reacquired'),'T not recertified');
  need(str(s.meaningGrammar)&&str(s.collocationExampleTranslation)&&patch(s.proposedPatch),'direct notes');
  const ipa=r.pronunciation;need(/^\/.+\/$/.test(ipa.ipaCandidate)&&Array.isArray(ipa.variantCandidates)&&ipa.variantCandidates.every(x=>/^\/.+\/$/.test(x))&&ipa.status.includes('NOT RUN'),'IPA pending');
  const q=r.reviewPass;need(q.actor==='AI same assistant separate sequential pass'&&q.id==='ADR027-review-v0510-preflight'&&!q.independentHuman&&!q.blinded&&q.independentHuman===false&&q.blinded===false&&str(q.meaningGrammarCollocationExampleTranslation)&&str(q.ipa)&&str(q.rights),'review identity');
  need(eq(q.priorEditorPatch,e.editorPass.proposedPatch)&&eq(q.directPatch,s.proposedPatch)&&patch(q.reviewerPatch),'review patches');
  need(eq(q.directPatch,q.reviewerPatch)?q.decision==='retain-or-pending'&&q.disagreement===null:q.decision==='revision-proposed'&&str(q.disagreement),'review disagreement');
 }
 return {preflightRecords:batch.records.length,priorLedgerLinked:59,unprojected:true,releaseReady:0};
}
test('exact preflight pins and preserved v059 identity',()=>assert.deepEqual(validate(inputs()),{preflightRecords:4,priorLedgerLinked:59,unprojected:true,releaseReady:0}));
for(const [name,mut,error] of [
 ['pin drift',a=>a.blobs['qc-direct-v0510-preflight.json']='wrong',/pins/],
 ['duplicate identity',a=>a.batch.records[1]=a.batch.records[0],/batch identities/],
 ['prior overlap',a=>a.prior.rows.find(r=>r.id===a.batch.records[0].id).link={},/unlinked identity/],
 ['release override',a=>a.batch.records[0].releaseReady=true,/HOLD/],
 ['invented exam frequency',a=>a.batch.records[0].actualFrequency=1,/HOLD/],
 ['excerpt presented as body',a=>a.batch.records[0].sources[0].access='excerpt',/source fields/],
 ['duplicate publisher',a=>a.batch.records[0].sources[1].publisher=a.batch.records[0].sources[0].publisher,/source count/],
 ['baseline example drift',a=>a.batch.records[0].senses[0].originalFields.examples[0].en='changed',/original fields/],
 ['fabricated T certification',a=>a.batch.records[0].senses[0].priorTReview.status='certified',/T not recertified/],
 ['wrong W2',a=>a.batch.records[0].senses[0].proposedGrade='W2',/grade scope/],
 ['human review claim',a=>a.batch.records[0].reviewPass.independentHuman=true,/review identity/],
 ['hidden reviewer disagreement',a=>a.batch.records[2].reviewPass.disagreement=null,/review disagreement/],
 ['permanent ID allocation',a=>a.batch.records[0].permanentIdAllocated=true,/HOLD/]
])test(name,()=>{const a=inputs();mut(a);assert.throws(()=>validate(a),error)});
