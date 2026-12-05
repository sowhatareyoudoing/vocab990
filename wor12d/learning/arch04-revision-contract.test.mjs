// Independent targeted checks of the exact ARCH04 revision candidate. No owner edits.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {harness,change,signed,T} from '../../.learn-arch04-pin/wor12d/arch-01/tests/fixtures/arch04-revision-harness.mjs';
import {openRevisionSqlite} from '../../.learn-arch04-pin/wor12d/arch-01/src/arch04-revision/sqlite.mjs';
import {backup,validate} from '../../.learn-arch04-pin/wor12d/arch-01/src/arch04-revision/transaction.mjs';
import {classifySynthetic} from '../../.learn-arch04-pin/wor12d/lexicon/synthetic-revision-evidence.mjs';
import {hash,sha256,canonical,decodeContent,initialProjection,approvalMessage,MANIFEST_VERSION,ROLES} from './revision-manifest.mjs';
import {stageJoint,sharedCanonical,JOINT_VERSION,roleEvidence} from './revision-joint.mjs';
const pin='ad7886ce50ed9854593a7b9d10b1202b3159e98e',Z='0'.repeat(64);
const id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
function joint(s,changes,decisionId,now){
 const baseClock=s.lastCommandAtMs??0;
 const local=initialProjection({cards:s.cards,states:Object.values(s.states),nowMs:baseClock});
 const manifest={version:MANIFEST_VERSION,mode:'synthetic-test',decisionId,baseRevision:0,baseDigest:hash(local),changes};
 const rows=changes.map(ch=>{const f={reason:'synthetic independent comparison',gradeRuleBefore:'binary-v1',gradeRuleAfter:'binary-v1',recallMediaBefore:[],recallMediaAfter:[]};return {...f,result:classifySynthetic({...f,beforeBytes:ch.beforeBytes,afterBytes:ch.afterBytes,decision:ch.classification})};});
 const baseAggregateDigest=hash(s),evidenceBytes=sharedCanonical({version:JOINT_VERSION,mode:'synthetic-test',baseAggregateDigest,manifestDigest:hash(manifest),rows});
 const trust={},approvals=ROLES.map(role=>{const k=generateKeyPairSync('ed25519');trust[role]=k.publicKey.export({format:'pem',type:'spki'});const evidence=roleEvidence(role,evidenceBytes);return {role,evidence,signature:sign(null,Buffer.from(approvalMessage(role,hash(manifest),evidence)),k.privateKey).toString('hex')};});
 return stageJoint({cards:s.cards,states:Object.values(s.states),usedCardIds:new Set(s.usedCardIds),usedSenseIds:new Set(s.usedSenseIds),manifest,approvals,evidenceBytes,baseAggregateDigest,previousReceiptDigest:Z,nowMs:now,baseClock,trust,classifySynthetic});
}
test('actual SQLite mixed two-card batch agrees with independent joint oracle; invalid second patch rolls back entire batch',async()=>{
 assert.equal(execFileSync('git',['-C','.learn-arch04-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),pin);
 const dir=mkdtempSync(join(tmpdir(),'learn03-arch04-')),path=join(dir,'state.db');let db;
 try{
 const h=harness();h.doIt('start');h.prep();h.commit(h.recall());h.prep();h.commit(h.recall());
 const before=h.s,b1=before.cards[0],b2=before.cards[1],c1=decodeContent(b1).card,c2=decodeContent(b2).card;
 assert.ok(before.states[c1.cardId]&&before.states[c2.cardId]);
 const compatible=change(b1,{card:{contentRevision:2},content:{displayNote:'표시 note 🚀'}});
 // Sidecar allows MATERIAL new card; core rejects task changing sense. First valid row must not leak.
 const invalid=change(b2,{card:{cardId:id('crd',100),senseId:id('sen',101),contentRevision:1},content:{cue:'new task'}},'MATERIAL','task');
 const bad=signed(before,[compatible,invalid],id('rev',200),id('cmd',201));
 db=openRevisionSqlite(path,{clock:()=>T});await db.restoreEmpty(backup(before));
 await assert.rejects(db.execute(before.revision,bad),/task-change-sense-mismatch/);
 assert.deepEqual(await db.load(),before);assert.equal(await db.readback(bad),null);
 const material=change(b2,{card:{cardId:id('crd',100),senseId:id('sen',100),contentRevision:1},content:{cue:'new meaning',answer:'new answer',acceptedAnswers:['new answer']}},'MATERIAL','meaning');
 const changes=[compatible,material],decision=id('rev',202),cmd=signed(before,changes,decision,id('cmd',203));
 const ref=joint(before,changes,decision,T),actual=(await db.execute(before.revision,cmd)).snapshot;
 assert.equal(ref.status,'staged');assert.deepEqual(actual.cards,ref.next.cards);
 assert.deepEqual(Object.values(actual.states).sort((a,b)=>a.cardId.localeCompare(b.cardId)),ref.next.states);
 assert.deepEqual(actual.usedCardIds,ref.next.usedCardIds);assert.deepEqual(actual.usedSenseIds,ref.next.usedSenseIds);
 assert.deepEqual(actual.revisions.at(-1).archive,ref.archive);
 assert.equal(actual.revisions.at(-1).acceptedAtMs,ref.receipt.acceptedAtMs);
 assert.deepEqual(actual.day,before.day);assert.deepEqual(actual.world,before.world);assert.deepEqual(actual.events,before.events);
 assert.equal(actual.states[c2.cardId],undefined);
 assert.equal(actual.revisions.at(-1).manifestDigest,ref.receipt.manifestDigest);
 // Evidence formats intentionally differ; never substitute digest or signature bytes.
 assert.notEqual(actual.revisions.at(-1).evidenceDigest,ref.receipt.evidenceDigest);
 db.close();db=openRevisionSqlite(path,{clock:()=>T});
 assert.deepEqual(await db.load(),actual);assert.equal((await db.execute(0,cmd)).status,'duplicate');
 validate(actual);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
test('actual durable UNCHANGED consumes decision ID without learning effects; reference no-op distinction',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'learn03-noop-')),path=join(dir,'state.db');let db;
 try{
 const h=harness();h.doIt('start');h.prep();const before=h.s;
 const ch=change(before.cards[0],{},'UNCHANGED'),decision=id('rev',220),cmd=signed(before,[ch],decision,id('cmd',221));
 const ref=joint(before,[ch],decision,T);assert.equal(ref.status,'unchanged');assert.equal(ref.receipt,null);
 db=openRevisionSqlite(path,{clock:()=>T});await db.restoreEmpty(backup(before));
 const actual=(await db.execute(before.revision,cmd)).snapshot;
 assert.equal(actual.revision,before.revision+1);assert.equal(actual.revisions.at(-1).status,'unchanged');
 for(const k of ['cards','states','day','world','events','session','pending','usedCardIds','usedSenseIds'])assert.deepEqual(actual[k],before[k],k);
 assert.deepEqual(actual.revisions.at(-1).archive,[]);assert.equal((await db.execute(0,cmd)).status,'duplicate');
 const conflict=signed(actual,[change(actual.cards[0],{card:{contentRevision:2},content:{displayNote:'new note'}})],decision,id('cmd',222));
 await assert.rejects(db.execute(actual.revision,conflict),/decision-id-conflict/);
 assert.deepEqual(await db.load(),actual);
 console.log('LEARN03_CONTRACT_DELTA '+JSON.stringify({unchanged:'ARCH04 durable receipt and reserved decision ID, joint reference no receipt',sharedLearningEffect:'none',approvalProfile:'different versioned evidence encodings; re-sign required'}));
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
