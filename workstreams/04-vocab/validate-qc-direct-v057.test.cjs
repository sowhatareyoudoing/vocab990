'use strict';
function cases({validate,csv}){
 const bad=(name,mut,expected,rebuild=true)=>({name,run(a){mut(a);if(rebuild)a.storedCsv=csv(a.follow);let error;try{validate(a)}catch(e){error=e}if(!error||!expected.test(error.message))throw Error('expected '+expected+'; got '+(error?.message??'no error'))}});
 return [
 {name:'actual v057 baseline and cumulative HOLD',run(a){const r=validate(a);if(r.words!==64||r.senses!==81||r.first100!==41||r.legacy24!==24||r.releaseReady!==0)throw Error('metrics')}},
 bad('frozen previous blob tamper',a=>a.blobs[6]='wrong',/frozen input/),
 bad('previous ledger tamper',a=>a.follow.previousFollowupBlob='wrong',/previous ledger/),
 bad('duplicate word',a=>a.follow.records[1]=a.follow.records[0],/duplicate key/),
 bad('prior word overlap',a=>a.follow.records[0]=a.priors[5].records[0],/previous word overlap/),
 bad('word identity',a=>a.follow.records[0].word='changed',/word identity/),
 bad('sense identity',a=>a.follow.records[0].senses[0].pos='verb',/sense identity/),
 bad('prior grade',a=>a.follow.records[0].senses[0].priorGrade='T',/prior grade/),
 bad('original example',a=>a.follow.records[0].senses[0].reviewedOriginalFields.examples[0].en='changed',/original fields/),
 bad('false release',a=>a.follow.records[0].releaseReady=true,/HOLD flags/),
 bad('false human review',a=>a.follow.records[0].humanReviewed=true,/HOLD flags/),
 bad('new permanent ID',a=>a.follow.records[0].permanentIdAllocated=true,/HOLD flags/),
 bad('source access failure',a=>a.follow.records[0].sources[0].access='403',/source metadata/),
 bad('same publisher W2',a=>a.follow.records[0].contexts[1].publisher=a.follow.records[0].contexts[0].publisher,/W2 publisher/),
 bad('unknown context',a=>a.follow.records[0].senses[0].contextRefs[0]='missing',/unknown context/),
 bad('W1 unsupported promotion',a=>a.follow.records[2].senses[0].gradeProposal='W2',/grade scope/),
 bad('IPA approval',a=>a.follow.records[0].pronunciation.status='approved',/IPA candidate/),
 bad('CSV mismatch',a=>a.storedCsv+='tamper',/CSV parity/,false)
 ];
}
module.exports={cases};
if(require.main===module){const {test}=require('node:test'),v=require('./validate-qc-direct-v057.cjs');for(const c of cases(v))test(c.name,()=>c.run(v.inputs()))}
