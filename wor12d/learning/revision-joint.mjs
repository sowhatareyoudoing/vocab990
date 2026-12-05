// LEARN-03 joint v1 gate: Node synthetic verification ONLY; no persistence or activation.
import {canonical,sha256,hash,decodeContent,initialProjection,stageManifest,ROLES} from './revision-manifest.mjs';
const ok=(p,m)=>{if(!p)throw Error(m)};
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const digest=s=>typeof s==='string'&&s.length===64&&/^[0-9a-f]{64}$/.test(s);
const same=(a,b)=>canonical(a)===canonical(b);
export const JOINT_VERSION='learn03-joint-evidence-v1';
export const RECEIPT_VERSION='learn03-revision-receipt-v1';
export function sharedCanonical(x){
 // Narrow intersection for CONTENT/EVIDENCE, not FSRS projections (which contain floats).
 function check(v){if(v===null||typeof v==='boolean'||typeof v==='string')return;
  if(typeof v==='number'){ok(Number.isSafeInteger(v)&&!Object.is(v,-0),'shared-integer');return;}
  if(Array.isArray(v)){for(const x of v)check(x);return;}
  ok(v&&Object.getPrototypeOf(v)===Object.prototype,'shared-object');
  for(const x of Object.values(v))check(x);
 }
 const s=canonical(x);check(x);return s;
}
function sharedCard(bytes){
 const x=decodeContent(bytes);ok(sharedCanonical(x)===bytes,'shared-content');
 for(const [k,p] of [['lexemeId','lex'],['senseId','sen'],['cardId','crd']])ok(x.card[k].length===20&&new RegExp('^'+p+'_0{12}[0-9a-f]{4}$').test(x.card[k]),'shared-synthetic-id');
 return x;
}
export const roleEvidence=(role,bytes)=> (role==='04'?'lex04':'learn'+role)+'-evidence-sha256:'+sha256(bytes);
// Inputs originate in a verified aggregate and pinned trusted configuration, never UI.
// classifySynthetic MUST be the pinned 04 implementation; caller verifies code pin.
export function verifyEvidence({manifest,approvals,evidenceBytes,baseAggregateDigest,classifySynthetic}){
 ok(typeof evidenceBytes==='string'&&Buffer.byteLength(evidenceBytes,'utf8')<=2_000_000,'evidence-size');
 const e=JSON.parse(evidenceBytes);
 ok(sharedCanonical(e)===evidenceBytes&&exact(e,['version','mode','baseAggregateDigest','manifestDigest','rows'])&&e.version===JOINT_VERSION&&e.mode==='synthetic-test','evidence-format');
 ok(digest(baseAggregateDigest)&&e.baseAggregateDigest===baseAggregateDigest&&e.manifestDigest===hash(manifest),'evidence-baseline');
 ok(Array.isArray(e.rows)&&e.rows.length===manifest.changes.length,'evidence-rows');
 for(let i=0;i<e.rows.length;i++){
  const row=e.rows[i],ch=manifest.changes[i];
  ok(exact(row,['reason','gradeRuleBefore','gradeRuleAfter','recallMediaBefore','recallMediaAfter','result']),'evidence-row');
  const b=sharedCard(ch.beforeBytes),a=sharedCard(ch.afterBytes);
  ok(row.gradeRuleBefore==='binary-v1'&&row.gradeRuleAfter==='binary-v1'&&same(row.recallMediaBefore,[])&&same(row.recallMediaAfter,[]),'assessment-outside-v1');
  const recomputed=classifySynthetic({beforeBytes:ch.beforeBytes,afterBytes:ch.afterBytes,decision:ch.classification,reason:row.reason,gradeRuleBefore:row.gradeRuleBefore,gradeRuleAfter:row.gradeRuleAfter,recallMediaBefore:row.recallMediaBefore,recallMediaAfter:row.recallMediaAfter});
  ok(same(row.result,recomputed)&&recomputed.beforeDigest===ch.beforeDigest&&recomputed.afterDigest===ch.afterDigest&&recomputed.activationAllowed===false&&recomputed.releaseApproval===false,'evidence-mismatch');
  ok(ch.classification!=='UNCERTAIN','revision-hold');
  if(ch.classification==='COMPATIBLE')ok(['cue','answer','acceptedAnswers'].every(k=>same(b.content[k],a.content[k]))&&b.content.displayNote!==a.content.displayNote,'display-note-only');
 }
 ok(Array.isArray(approvals)&&approvals.length===ROLES.length&&ROLES.every(role=>approvals.filter(a=>a.role===role&&a.evidence===roleEvidence(role,evidenceBytes)).length===1),'evidence-not-bound');
 return sha256(evidenceBytes);
}
// One batch against CURRENT active memory; global used-ID sets must be derived from
// verified durable genesis+history, never only active cards. Existing isolated engine
// runs with a batch-local genesis; outer digest binds full aggregate and its registries.
export function stageJoint({cards,states,usedCardIds,usedSenseIds,manifest,approvals,evidenceBytes,baseAggregateDigest,previousReceiptDigest,nowMs,baseClock,trust,classifySynthetic}){
 ok(digest(previousReceiptDigest)&&Number.isSafeInteger(nowMs)&&nowMs>=baseClock,'receipt-clock');
 const evidenceDigest=verifyEvidence({manifest,approvals,evidenceBytes,baseAggregateDigest,classifySynthetic});
 const local=initialProjection({cards,states,nowMs:baseClock});
 ok(usedCardIds instanceof Set&&usedSenseIds instanceof Set&&local.usedCardIds.every(x=>usedCardIds.has(x))&&local.usedSenseIds.every(x=>usedSenseIds.has(x)),'registry-missing');
 for(const ch of manifest.changes)if(ch.classification==='MATERIAL'){
  const a=decodeContent(ch.afterBytes).card;
  ok(!usedCardIds.has(a.cardId),'historic-card-reuse');
  if(ch.materialKind==='meaning')ok(!usedSenseIds.has(a.senseId),'historic-sense-reuse');
 }
 const result=stageManifest({snapshot:local,genesis:local,manifest,approvals,trust,expectedRevision:0,nowMs});
 if(result.status==='unchanged')return {status:'unchanged',rewardEvent:null,receipt:null};
 ok(result.status==='staged'&&result.rewardEvent===null,'joint-stage');
 const next={cards:result.next.cards,states:result.next.states,usedCardIds:[...new Set([...usedCardIds,...result.next.usedCardIds])].sort(),usedSenseIds:[...new Set([...usedSenseIds,...result.next.usedSenseIds])].sort()};
 const receipt={version:RECEIPT_VERSION,decisionId:manifest.decisionId,manifestDigest:hash(manifest),evidenceDigest,approvalDigest:hash(approvals.slice().sort((a,b)=>a.role<b.role?-1:1)),baseAggregateDigest,acceptedAtMs:nowMs,previousReceiptDigest,nextContentDigest:hash(next),archiveDigest:hash(result.next.history[0].archive)};
 return {status:'staged',next,archive:result.next.history[0].archive,receipt,receiptDigest:hash(receipt),rewardEvent:null};
}
// Exact committed retry against trusted receipt, not current catalog/time. Caller
// verifies immutable receipt/history and signature provenance on open/replay.
export function verifyDecisionRetry({stored,manifest,approvals,evidenceBytes}){
 ok(stored.receiptDigest===hash(stored.receipt),'receipt-mismatch');
 const p=stored.receipt;
 ok(p.decisionId===manifest.decisionId&&p.manifestDigest===hash(manifest)&&p.evidenceDigest===sha256(evidenceBytes)&&p.approvalDigest===hash(approvals.slice().sort((a,b)=>a.role<b.role?-1:1)),'decision-conflict');
 return {status:'duplicate',receipt:stored.receipt,rewardEvent:null};
}
