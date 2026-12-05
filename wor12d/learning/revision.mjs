// Synthetic candidate only. 04/01 concurrence and 00 activation still required.
import {buildCatalog} from '../core/domain.mjs';
import {estimatedRetention} from './engine.mjs';
const ok=(p,m)=>{if(!p)throw Error(m)};
const fields=['lexemeId','senseId','cardId','promptKind','contentRevision'];
const same=(a,b)=>!!a&&!!b&&fields.every(k=>a[k]===b[k]);
export const REVISION_VERSION='explicit-content-revision-v1';
export function stageContentRevision({catalog,states,usedCardIds,usedSenseIds,decision,approval,nowMs}){
  ok(catalog instanceof Map&&states instanceof Map&&usedCardIds instanceof Set&&usedSenseIds instanceof Set,'revision-context');
  ok(decision&&typeof decision.id==='string'&&decision.id.length>0,'revision-decision');
  if(decision.kind==='hold')throw Error('revision-hold');
  ok(['compatible','task-changed','meaning-changed'].includes(decision.kind),'revision-kind');
  ok(approval&&approval.id===decision.id&&approval.kind===decision.kind&&approval.mode==='synthetic-test'&&typeof approval.lexicalEvidence==='string'&&approval.lexicalEvidence.trim().length>0&&typeof approval.integrationEvidence==='string'&&approval.integrationEvidence.trim().length>0,'revision-not-approved');
  for(const k of ['beforeDigest','afterDigest'])ok(typeof decision[k]==='string'&&/^[0-9a-f]{64}$/.test(decision[k])&&approval[k]===decision[k],'revision-digest-unapproved');
  ok(decision.beforeDigest!==decision.afterDigest,'revision-no-content-change');
  const old=buildCatalog([decision.before]).get(decision.before.cardId);
  const next=buildCatalog([decision.after]).get(decision.after.cardId);
  ok(same(old,approval.before)&&same(next,approval.after)&&same(old,catalog.get(old.cardId)),'revision-stale-or-unapproved');
  ok(usedCardIds.has(old.cardId)&&usedSenseIds.has(old.senseId),'revision-registry-missing');
  const previous=states.has(old.cardId)?states.get(old.cardId):null;
  ok(previous!==undefined&&(previous!==null||!states.has(old.cardId)),'revision-state-missing');
  estimatedRetention(previous,nowMs);
  ok(previous===null||(previous.cardId===old.cardId&&previous.contentRevision===old.contentRevision),'revision-state-mismatch');
  let state=null;
  if(decision.kind==='compatible'){
    ok(fields.slice(0,4).every(k=>old[k]===next[k])&&next.contentRevision===old.contentRevision+1,'revision-incompatible-identity');
    if(previous!==null)state=Object.freeze({...previous,contentRevision:next.contentRevision});
  }else{
    ok(next.cardId!==old.cardId&&!usedCardIds.has(next.cardId)&&!catalog.has(next.cardId)&&next.contentRevision===1,'replacement-card-reuse');
    if(decision.kind==='meaning-changed')ok(next.senseId!==old.senseId&&!usedSenseIds.has(next.senseId),'replacement-sense-reuse');
    else ok(next.senseId===old.senseId&&next.lexemeId===old.lexemeId,'task-change-sense-mismatch');
  }
  buildCatalog([...catalog.values()].filter(c=>c.cardId!==old.cardId).concat(next));
  const archive=Object.freeze({card:old,state:previous===null?null:Object.freeze({...previous})});
  const record=Object.freeze({version:REVISION_VERSION,decisionId:decision.id,kind:decision.kind,before:old,after:next,occurredAtMs:nowMs,beforeDigest:decision.beforeDigest,afterDigest:decision.afterDigest,lexicalEvidence:approval.lexicalEvidence,integrationEvidence:approval.integrationEvidence});
  return Object.freeze({status:'staged',archive,removeCardId:old.cardId,card:next,state,record,rewardEvent:null});
}
