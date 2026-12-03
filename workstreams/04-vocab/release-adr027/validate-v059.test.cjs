'use strict';
function cases(v){
 const ok=(x,m='assertion')=>{if(!x)throw Error(m)},eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'equality');
 const good=(name,run)=>({name,run}),bad=(name,mut,pattern)=>good(name,a=>{mut(a);let error;try{v.validate(a)}catch(x){error=x}ok(error&&pattern.test(error.message),'expected '+pattern+'; got '+error?.message)});
 return [
 good('exact v059 ledger and CSV reproduction',a=>{const m=v.validate(a);eq([m.words,m.senses,m.linkedWords,m.linkedSenses,m.first100Linked,m.first100SecondReview,m.partialUnlinked,m.releaseReady],[500,616,82,99,59,59,113,0])}),
 bad('frozen input hash drift',a=>a.blobs['catalog500-disposition-v058.json']='changed',/pinned inputs/),
 bad('duplicate word in batch',a=>a.direct.records[1]=a.direct.records[0],/duplicate batch/),
 bad('overlap prior linked word',a=>a.prior.rows.find(r=>r.id===a.direct.records[0].id).link={version:'v058'},/identity or overlap/),
 bad('actual frequency fabrication',a=>a.direct.records[0].actualFrequency=12,/HOLD or actual metrics/),
 bad('premature QC proposal',a=>a.direct.records[0].aiQCPassProposed=true,/HOLD or actual metrics/),
 bad('source excerpt not direct',a=>a.direct.records[0].sources[0].access='excerpt',/source fields/),
 bad('same publisher used twice',a=>a.direct.records[0].sources[1].publisher=a.direct.records[0].sources[0].publisher,/source cardinality/),
 bad('source context scope mismatch',a=>a.direct.records[0].senses[0].contextRefs=['unverified'],/grade scope/),
 bad('original example changed',a=>a.direct.records[0].senses[0].originalFields.examples[0].en='wrong',/original fields/),
 bad('new permanent ID patch',a=>a.direct.records[0].senses[0].proposedPatch={assignedSenseId:'new'},/direct field notes/),
 bad('human review falsely claimed',a=>a.review.records[0].reviewPass.independentHuman=true,/reviewer status/),
 bad('T claim recertified without evidence',a=>a.direct.records.find(r=>r.senses[0].priorGrade==='T').senses[0].priorTReview.status='certified',/T metadata only/),
 bad('reviewer disagreement hidden',a=>a.review.records.find(r=>r.reviewPass.decision==='revision-proposed').reviewPass.disagreement=null,/review disagreement/),
 bad('old unrelated ledger row altered',a=>a.ledger.rows[0].word='changed',/ledger projection parity/),
 bad('ledger release override',a=>a.ledger.rows[0].releaseReady=true,/ledger projection parity/),
 bad('CSV drift',a=>a.storedCsv+='corrupt',/CSV parity/),
 good('no new partial resolution claimed',a=>{const d=v.project(a);eq(d.partial,a.prior.partial);eq(d.proposals,a.prior.proposals);ok(d.rows.every(r=>r.disposition==='HOLD'&&!r.releaseReady))})
 ];
}
module.exports={cases};
if(require.main===module){const {test}=require('node:test'),v=require('./validate-v059.cjs');for(const c of cases(v))test(c.name,()=>c.run(v.inputs()))}
