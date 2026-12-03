'use strict';
// Staging delta validation; no linguistic-truth or release claim.
const PINS={'catalog500-disposition-v058.json':'622a606bd96e8dce5cb5b74e7bb098c8c5cb348f','first100-editor-v058.json':'412cf117dcc2f3f486ef79d6a901dda889f08ff0','qc-direct-v059.json':'b9986a11262bc7ae9e9a7a514406c94f5abf62ac','first100-review-v059.json':'563a514fdde5a347e6d9d0aae7d0b14892c7155f'};
const need=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.trim().length>0,copy=x=>JSON.parse(JSON.stringify(x));
const hold=x=>x.disposition==='HOLD'&&x.aiQCPassProposed===false&&x.humanReviewed===false&&x.releaseReady===false&&x.permanentIdAllocated===false;
const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
const patch=x=>x===null||x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>['meaningKo','collocationKo','exampleKo'].includes(k)&&str(v));
function project(a){
 need(eq(a.blobs,PINS),'pinned inputs');const {prior,editor,direct,review}=a;
 need(prior.version==='qc500-v0.5.8-disposition'&&prior.rows.length===500&&prior.metrics.linkedWords===72&&prior.metrics.linkedSenses===89,'prior ledger');
 need(direct.version==='qc500-v0.5.9'&&direct.baselineBlob==='b1f3f5904f9655f8299f69a2f3e6c3f6f717267e'&&direct.previousDirectBlob==='2fc38bb79fbb6135db5a9b1e257aaf087830428d','direct lineage');
 need(review.version==='qc500-v0.5.9-review'&&direct.records.length===10&&review.records.length===10,'batch count');
 const ed=new Map(editor.records.map(x=>[x.id,x])),d=copy(prior),rows=new Map(d.rows.map(x=>[x.id,x])),rev=new Map(review.records.map(x=>[x.id,x]));
 need(rev.size===10&&new Set(direct.records.map(x=>x.id)).size===10,'duplicate batch identity');
 for(const x of direct.records){
  const old=rows.get(x.id),e=ed.get(x.id),v=rev.get(x.id);need(old&&e&&v&&old.existing&&old.word===x.word&&e.word===x.word&&v.word===x.word&&old.link===null,'identity or overlap');
  need(hold(x)&&nil(x)&&hold(v),'HOLD or actual metrics');need(x.sources.length===2&&new Set(x.sources.map(s=>s.publisher)).size===2&&new Set(x.sources.map(s=>s.url)).size===2&&x.contexts.length===1,'source cardinality');
  for(const s of [...x.sources,...x.contexts])need(s.access==='body'&&s.accessed==='2026-12-03'&&/^https:\/\//.test(s.url)&&str(s.locator)&&str(s.rights)&&str(s.scope),'source fields');
  need(/^\/.+\/$/.test(x.pronunciation.ipaCandidate)&&Array.isArray(x.pronunciation.variantCandidates)&&x.pronunciation.variantCandidates.every(v=>/^\/.+\/$/.test(v))&&x.pronunciation.status.includes('pending'),'IPA pending');
  need(x.editorReference.blob===PINS['first100-editor-v058.json']&&v.editorLedgerBlob===PINS['first100-editor-v058.json']&&v.directBlob===PINS['qc-direct-v059.json'],'review lineage');
  need(x.senses.length===1&&old.senses.length===1&&e.senses.length===1&&v.senses.length===1,'sense count');
  const s=x.senses[0],o=e.senses[0],t=old.senses[0],vs=v.senses[0],q=v.reviewPass;
  need(eq([s.senseId,s.pos,s.baselineMeaningKo,s.priorGrade],[o.id,o.pos,o.meaningKo,o.priorGrade])&&eq(s.originalFields,{collocations:o.collocations,examples:o.examples})&&eq([t.id,t.pos,t.priorGrade],[o.id,o.pos,o.priorGrade]),'original fields');
  need(s.proposedGrade==='W1'&&eq(s.contextRefs,[x.contexts[0].documentGroup])&&x.contexts[0].documentGroup===x.contexts[0].url,'grade scope');
  if(s.priorGrade==='T')need(s.priorTReview?.status.includes('not reacquired'),'T metadata only');
  need(str(s.meaningGrammar)&&str(s.collocationExampleTranslation)&&patch(s.proposedPatch),'direct field notes');
  need(q.actor==='AI same assistant separate sequential pass'&&q.id==='ADR027-review-v059'&&q.independentHuman===false&&q.blinded===false&&str(q.meaningGrammarCollocationExampleTranslation)&&str(q.ipa)&&str(q.rights),'reviewer status');
  need(eq(q.priorEditorPatch,e.editorPass.proposedPatch)&&eq(q.directPatch,s.proposedPatch)&&patch(q.reviewerPatch),'review patch');
  const changed=!eq(q.directPatch,q.reviewerPatch);need(changed?(q.decision==='revision-proposed'&&str(q.disagreement)):(q.decision==='retain-or-pending'&&q.disagreement===null),'review disagreement');
  need(vs.id===o.id&&vs.priorGrade===o.priorGrade&&nil(vs),'review sense');
  old.link={version:'v059',blob:PINS['qc-direct-v059.json'],senses:[s.senseId]};old.reviewerPass='ADR027-review-v059';t.directFollowupLinked=true;
  t.fields={pos:'AI reread; direct lexical link not final certification',meaning:'AI reread; exact sense proof pending if unresolved',ipa:'written IPA candidate; POS-specific complete variants/audio pending',collocation:'AI separate sequential reread',example:'AI separate sequential reread',translation:'AI separate sequential reread',rights:'reference-only / historical own-authored declaration; release rights pending',human:'NOT RUN'};
 }
 d.version='qc500-v0.5.9-disposition';d.scope='Frozen v058 ledger plus v059 ten direct-linked first100 and sequential reviewer records; all HOLD; not full QC';
 d.pins={...prior.pins,'release-adr027/catalog500-disposition-v058.json':PINS['catalog500-disposition-v058.json'],'release-adr027/qc-direct-v059.json':PINS['qc-direct-v059.json'],'release-adr027/first100-review-v059.json':PINS['first100-review-v059.json']};
 const linked=new Set(d.rows.flatMap(r=>r.senses.filter(s=>s.directFollowupLinked).map(s=>s.id)));
 d.partial=d.partial.map(s=>({...s,linked:linked.has(s.id),status:linked.has(s.id)?'linked; resolution not certified':'needs direct sense evidence'}));
 d.metrics={...prior.metrics,linkedWords:d.rows.filter(r=>r.link).length,linkedSenses:linked.size,first100Linked:d.rows.filter(r=>r.existing&&r.link).length,first100SecondReview:d.rows.filter(r=>r.existing&&r.reviewerPass!=='pending ADR027 reviewer pass').length,partialLinked:d.partial.filter(s=>s.linked).length,partialUnlinked:d.partial.filter(s=>!s.linked).length};
 need(d.metrics.linkedWords===82&&d.metrics.linkedSenses===99&&d.metrics.first100Linked===59&&d.metrics.first100SecondReview===59&&d.metrics.partialUnlinked===113,'cumulative metrics');
 need(d.rows.every(hold)&&d.rows.every(r=>r.senses.every(nil)),'cumulative HOLD');return d;
}
function csv(d){const q=v=>{const s=String(v);need(!/^[=+\-@\t\r\n]/.test(s),'CSV formula');return '"'+s.replace(/"/g,'""')+'"'};return [['id','headword','senseId','pos','priorGrade','directFollowupLinked','editorialPass','reviewerPass','disposition','releaseReady'],...d.rows.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]))].map(x=>x.map(q).join(',')).join('\n')+'\n'}
function validate(a){const d=project(a);need(eq(d,a.ledger),'ledger projection parity');need(csv(d)===a.storedCsv,'CSV parity');return d.metrics}
function inputs(){const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),read=n=>fs.readFileSync(path.join(__dirname,n)),blobs={},json={};for(const n of Object.keys(PINS)){const b=read(n);blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');json[n]=JSON.parse(b)}return{blobs,prior:json['catalog500-disposition-v058.json'],editor:json['first100-editor-v058.json'],direct:json['qc-direct-v059.json'],review:json['first100-review-v059.json'],ledger:JSON.parse(read('catalog500-disposition-v059.json')),storedCsv:read('catalog500-disposition-v059.csv').toString('utf8')}}
module.exports={PINS,project,csv,validate,inputs};
if(require.main===module){try{const old=require('./validate-v058.cjs');old.validate(old.inputs());const m=validate(inputs());if(process.argv.includes('--release'))throw Error('release gate remains locked');console.log(JSON.stringify(m))}catch(e){console.error(e.message);process.exitCode=1}}
