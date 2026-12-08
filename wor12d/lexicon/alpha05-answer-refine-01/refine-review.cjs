'use strict';
// Additive offline research overlay; never a runtime grading authority.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const read=n=>fs.readFileSync(path.resolve(__dirname,n));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const ok=(x,m)=>{if(!x)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pins={"../alpha04-answer-01/answer-candidates.json":"51ae421d8c7c981481cb9d0849825b6d20cc40ee","../alpha04-answer-01/manifest.json":"24d16c45606f3b28f1cbf64913c3dc6e0f2c6f45","../alpha04-answer-01/answer-review.cjs":"063dd9ed89f695323080686754125cc466c20c6d","delta.json":"5aaa6b330ab8b12d66824e9e614c0d4d0fc22798","qa05-answer-review.txt":"80198a492957ad7967d441374e1581eb3e55a9b0","lead-approval.txt":"6d0c4a7537104a0162f4d33e7416fd7e942d4372"};
const allow={"gentle":["부드럽다"],"gradually":["차츰"],"narrow":["좁다"],"nearby":["근처에","근처"],"patient":["참을성이 있다"],"stretch":["뻗다"],"sturdy":["튼튼하다"]};
function load(){
 for(const [n,h] of Object.entries(pins))ok(blob(read(n))===h,'byte-pin:'+n);
 const old=require('../alpha04-answer-01/answer-review.cjs');
 const base=old.load(),d=JSON.parse(read('delta.json'));
 ok(d.baseCommit==='b3c92839711b2ac13459eeaaf33a40ac60051b9d'&&d.baseCandidateBlob===pins['../alpha04-answer-01/answer-candidates.json']&&d.baseCandidateSha256===sha(read('../alpha04-answer-01/answer-candidates.json')),'base');
 ok(d.mode==='INACTIVE_RESEARCH_ONLY'&&d.activation===false&&d.releaseEligible===false&&d.human==='NOT_RUN'&&d.rights==='HOLD'&&d.normalization===base.normalization&&d.assessment===base.assessment,'scope');
 ok(d.changes.length===7&&new Set(d.changes.map(c=>c.senseId)).size===7,'change-count');
 let additions=0;
 const records=base.records.map(row=>{
  const c=d.changes.find(c=>c.senseId===row.senseId);
  if(!c)return row;
  ok(c.headword===row.question.headword&&c.lexemeId===row.lexemeId&&c.lexicalDraftRevision===row.lexicalDraftRevision&&c.sourceRecordSha256===row.sourceRecordSha256&&eq(c.before,row.answerCandidatesKo)&&c.originalScopeNoteKo===row.scopeNoteKo,'row-binding');
  ok(eq(c.added,allow[c.headword])&&eq(c.after,[...c.before,...c.added])&&c.reviewStatus==='RECOMMENDED_BY_05_APPLIED_PENDING_TARGETED_RECHECK'&&c.human==='NOT_RUN'&&c.rights==='HOLD'&&c.qaRecommendation===d.qaReview,'authorized-delta');
  ok(c.added.every(s=>old.normalizeInput(s)===s&&!row.answerCandidatesKo.includes(s)&&!row.contrastCandidatesKo.includes(s))&&new Set(c.after).size===c.after.length,'candidate-shape');
  additions+=c.added.length;
  // Keep the old scope note as historical evidence. This overlay note is the current refinement.
  return {...row,answerCandidatesKo:c.after};
 });
 ok(additions===8&&records.length===24&&records.reduce((n,r)=>n+r.answerCandidatesKo.length,0)===63&&records.reduce((n,r)=>n+r.contrastCandidatesKo.length,0)===48,'counts');
 ok(records.every(r=>r.activation===false&&r.cardId===null&&r.cardContentRevision===null&&r.releaseStatus==='HOLD'),'runtime-hold');
 return {baseVersion:base.version,version:d.version,mode:base.mode,activation:false,releaseEligible:false,runtimeCardCount:0,records,refinement:d,scopeNotePolicy:'Original row scopeNoteKo is historical; for the seven changed rows read refinement.changes[].refinementNoteKo as current supplemental guidance. For nearby the earlier unlisted statement is superseded ONLY for 근처에 and 근처.'};
}
function compareOffline(senseId,response){
 const x=load(),old=require('../alpha04-answer-01/answer-review.cjs'),r=x.records.find(r=>r.senseId===senseId);
 if(!r)return 'UNKNOWN_SENSE';
 const s=old.normalizeInput(response);if(s===null)return 'INVALID_INPUT';
 if(r.answerCandidatesKo.includes(s))return 'CANDIDATE_MATCH';
 if(r.contrastCandidatesKo.includes(s))return 'CONTRAST_MATCH';
 return 'UNLISTED_REVIEW';
}
function exportRuntime(){throw Error('runtime-activation-HOLD')}
module.exports={load,compareOffline,exportRuntime};
if(require.main===module){const x=load();console.log('ALPHA05_ANSWER_REFINE_PASS '+JSON.stringify(x.refinement.counts)+' deltaSHA256='+sha(read('delta.json'))+' qaSHA256='+sha(read('qa05-answer-review.txt')));}
