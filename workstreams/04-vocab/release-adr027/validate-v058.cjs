'use strict';
// Validate staging sidecars, not linguistic truth. No runtime or release path.
const PINS={
 'catalog500.json':'b1f3f5904f9655f8299f69a2f3e6c3f6f717267e',
 'qc-first100.json':'4ca376fc6097e22809fb54ee9b41c04ea716713d',
 'qc-new400-content.json':'2097188bb7fe579d541a04f81bad15f903a8ad5e',
 'qc-batch01-lexical-review.json':'a4c086959d93de472d6e21da9a53be616007b7be',
 'qc-batch02-lexical-review.json':'56c80a661c2793aa8adae4a3ced8a8d8fb5e7d6a',
 'qc-batch03-lexical-review.json':'a29c2a2fd8d638fd4eafb2177bca8aa5de60a9ff',
 'qc-batch04-lexical-review.json':'cda5a636db36d228fb4026a10931aa7e8c818301',
 'qc-direct-followup-v051.json':'39cee900db0ef1abe55fe334178cbd9ebe706a5f',
 'qc-direct-followup-v052.json':'1f63c511a1307174ff8d2eb2d6e51642879d5ef5',
 'qc-direct-followup-v053.json':'c8199c3d151bf585b34a7ebd3b5bf314629dd5f9',
 'qc-direct-followup-v054.json':'8117d35611553c8792e085f08806c6d0fbcae4e6',
 'qc-direct-followup-v055.json':'b2f3ccea901e8879896c66cb55fea87f99f78d75',
 'qc-direct-followup-v056.json':'0eace26402aa117bcb5a834e4e02d831ba9a7c4d',
 'qc-direct-followup-v057.json':'0a32be7ceacbe5bae47ef0def7642ce62aec2fcb',
 'release-adr027/qc-direct-v058.json':'2fc38bb79fbb6135db5a9b1e257aaf087830428d',
 'release-adr027/first100-editor-v058.json':'412cf117dcc2f3f486ef79d6a901dda889f08ff0',
 'release-adr027/first100-review-v058.json':'6d812c357750bc48103c7d071c255da0e3e6ff07'
};
const need=(x,m)=>{if(!x)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unique=(a,fn,m)=>{const keys=a.map(fn);need(new Set(keys).size===keys.length,m);return new Map(a.map(x=>[fn(x),x]))};
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
const held=x=>x.disposition==='HOLD'&&x.humanReviewed===false&&x.releaseReady===false&&x.permanentIdAllocated===false;
const fields=['pos','meaning','ipa','collocation','example','translation','rights','human'];
const patchKeys=new Set(['meaningKo','collocationKo','exampleKo']);
const validPatch=p=>p===null||p&&typeof p==='object'&&!Array.isArray(p)&&Object.entries(p).every(([k,v])=>patchKeys.has(k)&&nonempty(v));
function csv(d){
 const q=v=>{const x=String(v);need(!/^[=+\-@\t\r\n]/.test(x),'CSV formula');return '"'+x.replace(/"/g,'""')+'"'};
 return [['id','headword','senseId','pos','priorGrade','directFollowupLinked','editorialPass','reviewerPass','disposition','releaseReady'],...d.rows.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]))].map(a=>a.map(q).join(',')).join('\n')+'\n';
}
function validate(a){
 need(eq(a.blobs,PINS),'pinned inputs');const j=a.json,d=a.ledger,base=j['catalog500.json'],first=j['qc-first100.json'],draft=j['qc-new400-content.json'],direct=j['release-adr027/qc-direct-v058.json'],ed=j['release-adr027/first100-editor-v058.json'],rev=j['release-adr027/first100-review-v058.json'];
 need(eq(d.pins,PINS),'ledger pins');need(d.version==='qc500-v0.5.8-disposition','ledger version');
 const orig=unique(base.existingEntries,e=>e.id,'duplicate existing ID'),drafts=unique(draft.rows,r=>r.temporaryId,'duplicate draft ID');
 const expected=base.existingEntries.map(e=>({id:e.id,word:e.headword,existing:true,senses:e.senses.map(s=>({id:s.id,pos:s.pos,priorGrade:s.toeic.grade}))})).concat(base.newEntries.map(e=>{const id=e.temporaryId,senses=[{id:id+':t',pos:e.target.pos,priorGrade:e.grade}];if(drafts.get(id)?.generalAddition)senses.unshift({id:id+':g',pos:drafts.get(id).generalAddition.pos,priorGrade:e.grade});return {id,word:e.headword,existing:false,senses}}));
 need(expected.length===500&&orig.size===100,'baseline population');unique(expected,e=>e.id,'duplicate baseline ID');unique(expected,e=>e.word.normalize('NFKC').toLowerCase(),'duplicate headword');
 const assessment=new Map();for(const r of first.records)for(const s of r.senses)assessment.set(s.senseId,s.wordnetReview.assessment);
 for(let i=1;i<=4;i++)for(const r of j['qc-batch0'+i+'-lexical-review.json'].rows)for(const s of r.senses)assessment.set(s.id,s.assessment);
 need(assessment.size===616,'baseline assessment slots');
 const links=new Map();let slots=0;
 for(let i=51;i<=58;i++){
  const name=i===58?'release-adr027/qc-direct-v058.json':'qc-direct-followup-v0'+i+'.json';
  for(const r of j[name].records){need(!links.has(r.id),'duplicate follow-up word');const senses=r.senses.map(s=>s.id??s.senseId);need(new Set(senses).size===senses.length,'duplicate linked sense');slots+=senses.length;links.set(r.id,{version:'v0'+i,blob:PINS[name],senses})}
 }
 need(links.size===72&&slots===89,'linked totals');
 need(direct.baselineBlob===PINS['catalog500.json']&&direct.previousFollowupBlob===PINS['qc-direct-followup-v057.json']&&direct.records.length===8,'v058 lineage');
 for(const r of direct.records){
  const e=orig.get(r.id);need(e&&r.word===e.headword&&r.senses.length===e.senses.length,'v058 identity');
  need(r.qc==='HOLD'&&r.humanReviewed===false&&r.releaseReady===false&&r.permanentIdAllocated===false&&nil(r),'v058 HOLD');
  need(r.sources.length===2&&new Set(r.sources.map(s=>s.publisher)).size===2&&r.contexts.length===1,'source cardinality');
  for(const s of [...r.sources,...r.contexts])need(s.access==='body'&&s.accessed==='2026-12-03'&&/^https:\/\//.test(s.url)&&nonempty(s.locator)&&nonempty(s.rights)&&nonempty(s.scope),'source evidence');
  need(/^\/.+\/$/.test(r.pronunciation.ipaCandidate)&&r.pronunciation.status.includes('NOT RUN')&&Array.isArray(r.pronunciation.variantCandidates),'IPA candidate');
  for(const s of r.senses){const o=e.senses.find(x=>x.id===s.senseId);need(o&&o.pos===s.pos&&o.meaningKo===s.baselineMeaningKo&&o.toeic.grade===s.priorGrade,'v058 original sense');need(eq(s.originalFields,{collocations:o.collocations,examples:o.examples}),'v058 original fields');need(s.proposedGrade==='W1'&&eq(s.contextRefs,[r.contexts[0].documentGroup]),'grade evidence');need(nonempty(s.grammar)&&nonempty(s.meaningNote)&&nonempty(s.translationNote),'field note');if(s.priorGrade==='T')need(s.priorTReview?.status.includes('not independently recertified'),'T not recertified')}
 }
 const editors=unique(ed.records,r=>r.id,'duplicate editor'),reviewers=unique(rev.records,r=>r.id,'duplicate reviewer');
 need(editors.size===100&&reviewers.size===49,'editor reviewer count');
 for(const [id,r] of editors){
  const e=orig.get(id);need(e&&r.word===e.headword&&r.originalIPA===e.ipa.us,'editor identity');need(held(r)&&r.editorPass.actor==='AI'&&nonempty(r.editorPass.meaningGrammar)&&nonempty(r.editorPass.exampleTranslation)&&validPatch(r.editorPass.proposedPatch),'editor HOLD or fields');
  need(r.senses.length===e.senses.length,'editor slots');for(let i=0;i<r.senses.length;i++){const s=r.senses[i],o=e.senses[i];need(eq([s.id,s.pos,s.meaningKo,s.collocations,s.examples,s.priorGrade],[o.id,o.pos,o.meaningKo,o.collocations,o.examples,o.toeic.grade])&&nil(s),'editor original fields')}
 }
 for(const [id,r] of reviewers){
  const e=editors.get(id),l=links.get(id),x=r.reviewPass;need(e&&l&&r.word===e.word&&r.editorLedgerBlob===PINS['release-adr027/first100-editor-v058.json'],'reviewer identity');need(held(r)&&r.aiQCPassProposed===false&&x.independentHuman===false&&x.blinded===false&&x.actor==='AI same assistant separate sequential pass','reviewer HOLD');
  need(eq(x.editorPatch,e.editorPass.proposedPatch)&&validPatch(x.reviewerPatch)&&nonempty(x.meaningGrammarCollocationExampleTranslation)&&nonempty(x.ipa)&&nonempty(x.rights),'reviewer field evidence');
  need(r.priorEvidence.version===l.version&&r.priorEvidence.blob===l.blob&&r.priorEvidence.sources.length>=2,'reviewer source linkage');
  need(eq(r.senses.map(s=>[s.id,s.priorGrade]),e.senses.map(s=>[s.id,s.priorGrade]))&&r.senses.every(nil),'reviewer original grades');
 }
 need(d.rows.length===500,'ledger population');unique(d.rows,r=>r.id,'duplicate ledger ID');unique(d.rows,r=>r.word.normalize('NFKC').toLowerCase(),'duplicate ledger word');
 let linked=0,senseCount=0,firstLinked=0,firstReview=0,firstEdit=0;const partial=[];
 for(let i=0;i<d.rows.length;i++){
  const r=d.rows[i],o=expected[i],l=links.get(r.id);need(eq([r.id,r.word,r.existing],[o.id,o.word,o.existing]),'ledger identity');need(held(r)&&r.aiQCPassProposed===false,'ledger HOLD');
  need(eq(r.link,l??null),'ledger source link');if(l&&r.existing)firstLinked++;
  need(r.editorialPass===(editors.has(r.id)?'ADR027-editor-v058':'pending ADR027 editorial pass')&&r.reviewerPass===(reviewers.has(r.id)?'ADR027-review-v058':'pending ADR027 reviewer pass'),'ledger review status');
  if(editors.has(r.id))firstEdit++;if(reviewers.has(r.id))firstReview++;
  need(r.senses.length===o.senses.length,'ledger sense count');
  for(let k=0;k<r.senses.length;k++){const s=r.senses[k],t=o.senses[k];need(eq([s.id,s.pos,s.priorGrade],[t.id,t.pos,t.priorGrade])&&nil(s),'ledger sense identity or actual metric');need(s.wordnetAssessment===assessment.get(s.id),'assessment drift');const isLinked=!!l?.senses.includes(s.id);need(s.directFollowupLinked===isLinked,'sense linkage');need(fields.every(k=>nonempty(s.fields[k]))&&s.fields.human==='NOT RUN','field status');senseCount++;if(isLinked)linked++;if(s.wordnetAssessment.startsWith('partial'))partial.push({id:s.id,word:r.word,linked:isLinked,status:isLinked?'linked; resolution not certified':'needs direct sense evidence'})}
 }
 need(eq(d.partial,partial),'partial queue drift');need(d.proposals.length===25,'proposal count');
 for(let i=0;i<25;i++){const p=d.proposals[i],o=base.existingProposals[i];need(p.proposalId===o.proposalId&&p.word===o.headword&&p.existingWordId===o.existingWordId&&p.priorGrade===o.grade&&p.assignedSenseId===null&&p.disposition.startsWith('HOLD'),'proposal protection')}
 const metrics={words:500,senses:senseCount,linkedWords:links.size,linkedSenses:linked,first100Linked:firstLinked,first100Editorial:firstEdit,first100SecondReview:firstReview,partialSlots:partial.length,partialLinked:partial.filter(x=>x.linked).length,partialUnlinked:partial.filter(x=>!x.linked).length,proposals:25,aiQCPassProposed:0,humanReviewed:0,releaseReady:0,permanentIdAllocated:0};
 need(eq(metrics,d.metrics)&&senseCount===616&&linked===89&&firstLinked===49&&firstEdit===100&&firstReview===49&&partial.length===139&&metrics.partialUnlinked===113,'metric drift');
 need(csv(d)===a.storedCsv,'CSV parity');return metrics;
}
function benchIdentity(d,n){need(n===500||n===4000,'fixed scale');const rows=n===500?d.rows:Array.from({length:n},(_,i)=>({id:'synthetic-qc-'+i,word:'zx'+i,disposition:'HOLD',releaseReady:false,permanentIdAllocated:false}));unique(rows,r=>r.id,'benchmark identity');unique(rows,r=>r.word,'benchmark word');need(rows.every(r=>r.disposition==='HOLD'&&r.releaseReady===false&&r.permanentIdAllocated===false),'benchmark HOLD');return {n,synthetic:n===4000,approved:0}}
function inputs(){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),read=n=>fs.readFileSync(path.join(__dirname,'..',n)),json={},blobs={};
 for(const n of Object.keys(PINS)){const b=read(n);blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');json[n]=JSON.parse(b)}
 return {json,blobs,ledger:JSON.parse(read('release-adr027/catalog500-disposition-v058.json')),storedCsv:read('release-adr027/catalog500-disposition-v058.csv').toString('utf8')};
}
module.exports={PINS,validate,csv,inputs,benchIdentity};
if(require.main===module){try{const a=inputs(),m=validate(a);if(process.argv.includes('--release'))throw Error('release gate remains locked');if(process.argv.includes('--benchmark')){const results=[];for(const n of [500,4000]){const t=performance.now(),result=benchIdentity(a.ledger,n);results.push({...result,elapsedMs:performance.now()-t,peakRSSKiB:process.resourceUsage().maxRSS})}console.log(JSON.stringify({metrics:m,benchmark:results,scope:'identity/HOLD only, 4000 synthetic, not linguistic review'}))}else console.log(JSON.stringify(m))}catch(e){console.error(e.message);process.exitCode=1}}
