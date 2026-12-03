'use strict';
// Field-gap audit: structural and lineage checks, not linguistic certification.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PINS={"catalog500-disposition-v0510.json":"51135ef864138e41a481ad368863a048182829ba","first100-editor-v058.json":"412cf117dcc2f3f486ef79d6a901dda889f08ff0","first100-review-v058.json":"6d812c357750bc48103c7d071c255da0e3e6ff07","first100-review-v059.json":"563a514fdde5a347e6d9d0aae7d0b14892c7155f","qc-direct-v0510-preflight.json":"22a61d3176501397cf0856ecd9c457ed3b99eb64","first100-review-v0510.json":"9c3b5c9607cf7dd0b19e254bdcd8378e7f729d5f"};
const FIELDS=['pos','meaning','ipa','grammar','collocation','example','translation','rights'];
const IDS=['v000041','v000042','v000044','v000046','v000048','v000055','v000085','v000092','v000098'];
const W1=['v000085','v000092','v000098'];
const need=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.trim().length>0;
const hold=x=>x.disposition==='HOLD'&&x.aiQCPassProposed===false&&x.humanReviewed===false&&x.releaseReady===false&&x.permanentIdAllocated===false;
const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
function inputs(){const j={},blobs={};for(const n of [...Object.keys(PINS),'first100-field-audit-v0511.json']){const b=fs.readFileSync(path.join(__dirname,n));blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');j[n]=JSON.parse(b)}return {blobs,j,audit:j['first100-field-audit-v0511.json']}}
function validate({blobs,j,audit}){
 need(Object.entries(PINS).every(([k,v])=>blobs[k]===v)&&eq(audit.pins,PINS),'pinned lineage');
 need(audit.version==='v0.5.11-field-audit'&&audit.baseHead==='192b4efbd5417176405a58616a863fa69f17cd56','audit revision');
 const ledger=j['catalog500-disposition-v0510.json'],editor=j['first100-editor-v058.json'].records,review=Object.keys(PINS).slice(2).flatMap(n=>j[n].records);
 const old=ledger.rows.filter(r=>r.existing),ed=new Map(editor.map(r=>[r.id,r])),rv=new Map(review.map(r=>[r.id,r]));
 need(old.length===100&&ed.size===100&&review.length===100&&rv.size===100&&audit.rows.length===100,'first100 count');
 need(eq(audit.rows.map(r=>r.id),editor.map(r=>r.id)),'row identity');
 need(eq(audit.targeted.map(r=>r.id),IDS),'target identities');
 const targets=new Map(audit.targeted.map(r=>[r.id,r]));let senseCount=0;
 for(const r of audit.rows){const b=old.find(x=>x.id===r.id),e=ed.get(r.id),v=rv.get(r.id),t=targets.get(r.id);
  need(b&&e&&v&&b.word===r.word&&e.word===r.word&&v.word===r.word&&hold(r),'row identity or HOLD');
  need(eq(r.priorLink,b.link)&&r.priorReviewer===b.reviewerPass&&r.priorReviewer===v.reviewPass.id,'historical link');
  need(eq(r.priorProposals,{editor:e.editorPass.proposedPatch??null,reviewer:v.reviewPass.reviewerPatch??null}),'historical proposal');
  need(r.sourceRecheck===(t?'targeted field recheck only':'historical record only; source body not rechecked in this revision'),'source recheck status');
  need(eq(r.senses.map(s=>[s.id,s.pos,s.priorGrade]),b.senses.map(s=>[s.id,s.pos,s.priorGrade])),'sense identity');
  for(const s of r.senses){senseCount++;need(nil(s),'actual metrics');need(eq(Object.keys(s.fields),FIELDS),'field keys');
   for(const k of FIELDS)need(s.fields[k]===(t?.fields.includes(k)?'targeted note; see recheck record; full QC pending':'historical review; new field verification pending'),'field status');
  }
 }
 for(const t of audit.targeted){const r=audit.rows.find(x=>x.id===t.id);need(r.word===t.word&&r.senses.some(s=>s.id===t.senseId),'target sense');
  need(t.applied===false&&t.releaseReady===false&&t.humanReviewed===false&&t.audio==='NOT RUN','target gates');
  need(t.fields.length>0&&new Set(t.fields).size===t.fields.length&&t.fields.every(k=>FIELDS.includes(k))&&str(t.note),'target fields');
  need(t.patchProposal===null||Object.entries(t.patchProposal).every(([k,v])=>['meaningKo','collocationKo','exampleKo'].includes(k)&&str(v)),'proposal scope');
  need(t.sources.length>0&&new Set(t.sources.map(s=>s.url)).size===t.sources.length,'source cardinality');
  for(const s of t.sources)need(['body','unavailable'].includes(s.access)&&s.accessed==='2026-12-03'&&/^https:\/\//.test(s.url)&&str(s.publisher)&&str(s.locator)&&str(s.scope)&&str(s.rights),'source metadata');
  const body=t.sources.filter(s=>s.access==='body');
  need(body.length>0,'body evidence');
  if(W1.includes(t.id))need(t.gradeProposal.startsWith('W1 proposal')&&body.length===3&&body.some(s=>s.publisher==='Merriam-Webster')&&body.some(s=>s.publisher==='Collins')&&new Set(body.map(s=>s.publisher)).size===3&&t.result==='supported-written-and-context','W1 scope');
  else need(t.gradeProposal.startsWith('retain prior grade'),'grade change');
  if(t.id==='v000041')need(t.result==='partial'&&t.sources.some(s=>s.publisher==='Cambridge'&&s.access==='unavailable'),'supplier partial');
 }
 need(senseCount===104,'sense count');
 const metrics={words:100,senses:104,targetedWords:9,historicalOnly:91,newW1Proposals:3,fullFieldPass:0,humanReviewed:0,releaseReady:0,permanentIdAllocated:0};
 need(eq(audit.metrics,metrics),'audit metrics');
 return metrics;
}
module.exports={validate,inputs};
if(require.main===module){try{const m=validate(inputs());if(process.argv.includes('--release'))throw Error('release gate remains locked');console.log(JSON.stringify(m))}catch(e){console.error(e.message);process.exitCode=1}}
