import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign,webcrypto} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {canonical,sha256,hash,encodeContent,decodeContent,initialProjection,approvalMessage,MANIFEST_VERSION,ROLES} from './revision-manifest.mjs';
import {sharedCanonical,JOINT_VERSION,roleEvidence,stageJoint,verifyDecisionRetry} from './revision-joint.mjs';
import {stageBudgetedRecall,dayIndex,planGuarded} from './commit-guard.mjs';
import {buildCatalog} from '../core/domain.mjs';
import {classifySynthetic} from '../../.learn04-pin/wor12d/lexicon/synthetic-revision-evidence.mjs';
import {initial as initialWorld,stageReward} from '../../.learn-world-pin/wor12d/world-01/engine.mjs';
const id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0'),T=Date.UTC(2026,0,1),DAY=86400000,Z='0'.repeat(64);
const card=(n,rev=1,sense=n,promptKind='recognition')=>({lexemeId:id('lex',1),senseId:id('sen',sense),cardId:id('crd',n),promptKind,contentRevision:rev});
const body=(note='',cue='synthetic cue',answer='synthetic answer')=>({cue,answer,acceptedAnswers:[answer],displayNote:note});
const a=encodeContent(card(1),body()),b=encodeContent(card(2,1,1,'production'),body('','reverse cue'));
const pairs=Object.fromEntries(ROLES.map(role=>[role,generateKeyPairSync('ed25519')]));
const trust=Object.fromEntries(ROLES.map(role=>[role,pairs[role].publicKey.export({type:'spki',format:'pem'})]));
const initial=()=>({cards:[a,b],states:[],usedCardIds:[id('crd',1),id('crd',2)],usedSenseIds:[id('sen',1)],clock:T,day:{index:dayIndex(T,540),attempts:0,newCards:0},session:{id:id('ses',1),startedAtMs:T,attempts:0,closed:false},lastCommittedAtMs:null,lastAcceptedAtMs:null,events:[],world:initialWorld(),revisions:[],receiptDigest:Z});
const change=(classification,beforeBytes,afterBytes,materialKind=null)=>({classification,materialKind,beforeBytes,afterBytes,beforeDigest:sha256(beforeBytes),afterDigest:sha256(afterBytes)});
function input(s,changes,n,now){
 const local=initialProjection({cards:s.cards,states:s.states,nowMs:s.clock});
 const manifest={version:MANIFEST_VERSION,mode:'synthetic-test',decisionId:id('rev',n),baseRevision:0,baseDigest:hash(local),changes};
 const rows=changes.map(ch=>{const f={reason:'synthetic evidence only',gradeRuleBefore:'binary-v1',gradeRuleAfter:'binary-v1',recallMediaBefore:[],recallMediaAfter:[]};return {...f,result:classifySynthetic({...f,beforeBytes:ch.beforeBytes,afterBytes:ch.afterBytes,decision:ch.classification})};});
 const baseAggregateDigest=hash(s),evidenceBytes=sharedCanonical({version:JOINT_VERSION,mode:'synthetic-test',baseAggregateDigest,manifestDigest:hash(manifest),rows});
 const approvals=ROLES.map(role=>{const evidence=roleEvidence(role,evidenceBytes);return {role,evidence,signature:sign(null,Buffer.from(approvalMessage(role,hash(manifest),evidence)),pairs[role].privateKey).toString('hex')};});
 return {cards:s.cards,states:s.states,usedCardIds:new Set(s.usedCardIds),usedSenseIds:new Set(s.usedSenseIds),manifest,approvals,evidenceBytes,baseAggregateDigest,previousReceiptDigest:s.receiptDigest,nowMs:now,baseClock:s.clock,trust,classifySynthetic};
}
function applyRevision(s,x){
 const prior=s.revisions.find(r=>r.receipt.decisionId===x.manifest.decisionId);
 if(prior){verifyDecisionRetry({...x,stored:prior});return s;}
 assert.equal(x.baseAggregateDigest,hash(s));
 const p=stageJoint({...x,cards:s.cards,states:s.states,usedCardIds:new Set(s.usedCardIds),usedSenseIds:new Set(s.usedSenseIds),baseClock:s.clock,previousReceiptDigest:s.receiptDigest});
 if(p.status==='unchanged')return s;
 return {...s,...p.next,clock:p.receipt.acceptedAtMs,revisions:[...s.revisions,{receipt:p.receipt,receiptDigest:p.receiptDigest,archive:p.archive}],receiptDigest:p.receiptDigest};
}
function recall(s,event,now){
 const catalog=buildCatalog(s.cards.map(x=>decodeContent(x).card));
 const q=stageBudgetedRecall({catalog,states:new Map(s.states.map(x=>[x.cardId,x])),event,existingEvent:s.events.find(x=>x.eventId===event.eventId)??null,day:s.day,session:s.session,lastCommittedAtMs:s.lastCommittedAtMs,lastAcceptedAtMs:s.lastAcceptedAtMs,nowMs:now,offsetMinutes:540});
 if(q.status==='duplicate')return s;
 const w=stageReward(s.world,q.rewardEvent,s.world.revision);
 assert.equal(w.status,'staged');
 return {...s,states:[...s.states.filter(x=>x.cardId!==event.cardId),q.state].sort((a,b)=>a.cardId<b.cardId?-1:1),day:q.day,session:q.session,lastCommittedAtMs:q.lastCommittedAtMs,lastAcceptedAtMs:q.lastAcceptedAtMs,clock:now,events:[...s.events,q.event],world:w.next};
}
const ev=(n,c,at,rev=1,grade='again')=>({eventId:id('evt',n),cardId:id('crd',c),occurredAtMs:at,contentRevision:rev,grade});
test('exact sidecar/WORLD checkout and shared v1 evidence bytes; WebCrypto portable verification',async()=>{
 assert.equal(execFileSync('git',['-C','.learn04-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),'33dfe7b8aa342158bf979f27b4440be89356923d');
 assert.equal(execFileSync('git',['-C','.learn-world-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),'7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2');
 const s=initial(),x=input(s,[change('COMPATIBLE',a,encodeContent(card(1,2),body('한글 🚀')))],1,T+1);
 const p=stageJoint(x);assert.equal(p.status,'staged');assert.equal(p.receipt.evidenceDigest,sha256(x.evidenceBytes));
 const bytes=new TextEncoder().encode(x.evidenceBytes);
 assert.equal(Buffer.from(await webcrypto.subtle.digest('SHA-256',bytes)).toString('hex'),p.receipt.evidenceDigest);
 for(const q of x.approvals){const pub=pairs[q.role].publicKey.export({type:'spki',format:'der'});const k=await webcrypto.subtle.importKey('spki',pub,'Ed25519',false,['verify']);assert.equal(await webcrypto.subtle.verify('Ed25519',k,Buffer.from(q.signature,'hex'),new TextEncoder().encode(approvalMessage(q.role,hash(x.manifest),q.evidence))),true);}
 assert.throws(()=>sharedCanonical({n:1.25}),/shared-integer/);
 assert.throws(()=>stageJoint({...x,evidenceBytes:' '+x.evidenceBytes}),/evidence-format/);
 assert.throws(()=>stageJoint({...x,baseAggregateDigest:Z}),/baseline/);
 assert.throws(()=>stageJoint({...x,approvals:x.approvals.map((q,i)=>i?q:{...q,evidence:'fake'})}),/not-bound/);
 const forged=JSON.parse(x.evidenceBytes);forged.rows[0].result.reason='altered';
 assert.throws(()=>stageJoint({...x,evidenceBytes:sharedCanonical(forged)}),/evidence-mismatch/);
 assert.throws(()=>input(s,[change('COMPATIBLE',a,encodeContent(card(1,2),body('note','different cue')))],1,T+1),/recall-impact-hold/);
});
test('interleaved real recall, compatible rebind, retirement, historical retry and deterministic receipt replay',()=>{
 const s0=initial(),e1=ev(1,1,T),s1=recall(s0,e1,T);
 const a2=encodeContent(card(1,2),body('display correction'));
 const x=input(s1,[change('COMPATIBLE',a,a2)],1,T+1),s2=applyRevision(s1,x);
 assert.deepEqual(s2.states[0],{...s1.states[0],contentRevision:2});assert.deepEqual(s2.world,s1.world);assert.deepEqual(s2.day,s1.day);
 assert.equal(recall(s2,e1,T+1),s2);
 assert.throws(()=>recall(s2,ev(2,1,T+600000),T+600000),/stale/);
 const e2=ev(2,1,T+600000,2,'good'),s3=recall(s2,e2,T+600001);
 assert.equal(s3.world.credits,1);assert.equal(s3.world.journal.length,2);assert.equal(s3.world.ledger.length,1);
 const c=encodeContent(card(3,1,2),body('','new cue','new answer')),d=encodeContent(card(4,1,2,'production'),body('','new reverse','new answer'));
 const y=input(s3,[change('MATERIAL',a2,c,'meaning'),change('MATERIAL',b,d,'meaning')],2,T+600002),s4=applyRevision(s3,y);
 assert.equal(s4.states.length,0);assert.equal(s4.revisions[1].archive.length,2);assert.deepEqual(s4.events,s3.events);assert.deepEqual(s4.world,s3.world);
 assert.equal(recall(s4,e1,T+600002),s4);assert.equal(applyRevision(s4,x),s4);
 const e3=ev(3,3,T+600003),s5=recall(s4,e3,T+600003);assert.equal(s5.day.attempts,3);assert.equal(s5.day.newCards,2);assert.equal(s5.world.credits,2);
 const replay=recall(applyRevision(recall(applyRevision(recall(initial(),e1,T),x),e2,T+600001),y),e3,T+600003);
 assert.deepEqual(replay,s5);
 const reuse=encodeContent(card(1,1,2),body('','reused cue','reused answer'));
 const bad=input(s5,[change('MATERIAL',c,reuse,'task')],3,T+600004);assert.throws(()=>applyRevision(s5,bad),/historic-card-reuse/);
 const tampered=structuredClone(s4.revisions[0]);tampered.receipt.acceptedAtMs++;
 assert.throws(()=>verifyDecisionRetry({...x,stored:tampered}),/receipt-mismatch/);
 assert.equal(s4.revisions[1].receipt.previousReceiptDigest,s2.receiptDigest);
 // This is a pure reference sequence, not a real DB transaction/crash proof.
});
