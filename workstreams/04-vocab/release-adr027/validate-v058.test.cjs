'use strict';
const assert=require('node:assert/strict');
const direct='release-adr027/qc-direct-v058.json',editor='release-adr027/first100-editor-v058.json',review='release-adr027/first100-review-v058.json';
function cases(v){
 const bad=(name,mut,re)=>({name,run(a){mut(a);assert.throws(()=>v.validate(a),re)}});
 return [
 {name:'exact pinned staging population and metrics',run(a){assert.deepEqual(v.validate(a),a.ledger.metrics)}},
 bad('pin mutation rejected',a=>a.blobs['catalog500.json']='bad',/pinned inputs/),
 bad('ledger pin mutation rejected',a=>a.ledger.pins['catalog500.json']='bad',/ledger pins/),
 bad('duplicate direct word rejected',a=>a.json[direct].records.push(a.json[direct].records[0]),/duplicate follow-up word/),
 bad('direct release flag rejected',a=>a.json[direct].records[0].releaseReady=true,/v058 HOLD/),
 bad('direct actual rank rejected',a=>a.json[direct].records[0].actualRank=1,/v058 HOLD/),
 bad('duplicate source publisher rejected',a=>a.json[direct].records[0].sources[1].publisher=a.json[direct].records[0].sources[0].publisher,/source cardinality/),
 bad('source access failure rejected',a=>a.json[direct].records[0].sources[0].access='failed',/source evidence/),
 bad('unsupported W2 rejected',a=>a.json[direct].records[0].senses[0].proposedGrade='W2',/grade evidence/),
 bad('original meaning mutation rejected',a=>a.json[direct].records[0].senses[0].baselineMeaningKo='tampered',/v058 original sense/),
 bad('T recertification without evidence rejected',a=>a.json[direct].records.find(r=>r.senses.some(s=>s.priorGrade==='T')).senses.find(s=>s.priorGrade==='T').priorTReview.status='recertified',/T not recertified/),
 bad('missing editor rejected',a=>a.json[editor].records.pop(),/editor reviewer count/),
 bad('original editor field mutation rejected',a=>a.json[editor].records[0].senses[0].meaningKo='tampered',/editor original fields/),
 bad('editor forbidden patch rejected',a=>a.json[editor].records[0].editorPass.proposedPatch={id:'new'},/editor HOLD or fields/),
 bad('reviewer human mislabel rejected',a=>a.json[review].records[0].reviewPass.independentHuman=true,/reviewer HOLD/),
 bad('reviewer invalid patch rejected',a=>a.json[review].records[0].reviewPass.reviewerPatch={grade:'T'},/reviewer field evidence/),
 bad('reviewer removal rejected',a=>a.json[review].records.pop(),/editor reviewer count/),
 bad('ledger release rejected',a=>a.ledger.rows[0].releaseReady=true,/ledger HOLD/),
 bad('ledger false AI pass rejected',a=>a.ledger.rows[0].aiQCPassProposed=true,/ledger HOLD/),
 bad('ledger grade change rejected',a=>a.ledger.rows[0].senses[0].priorGrade='INVALID',/ledger sense identity/),
 bad('ledger actual coverage rejected',a=>a.ledger.rows[0].senses[0].actualCoverage=1,/ledger sense identity/),
 bad('partial queue removal rejected',a=>a.ledger.partial.pop(),/partial queue drift/),
 bad('proposal permanent ID rejected',a=>a.ledger.proposals[0].assignedSenseId='new-id',/proposal protection/),
 bad('metric inflation rejected',a=>a.ledger.metrics.linkedWords++,/metric drift/),
 bad('CSV drift rejected',a=>a.storedCsv+='tampered',/CSV parity/),
 {name:'500 actual / 4000 synthetic identity HOLD',run(a){assert.deepEqual(v.benchIdentity(a.ledger,500),{n:500,synthetic:false,approved:0});assert.deepEqual(v.benchIdentity(a.ledger,4000),{n:4000,synthetic:true,approved:0});assert.throws(()=>v.benchIdentity(a.ledger,1000),/fixed scale/)}}
 ];
}
module.exports={cases};
if(require.main===module){const {test}=require('node:test'),v=require('./validate-v058.cjs');for(const c of cases(v))test(c.name,()=>c.run(v.inputs()))}
