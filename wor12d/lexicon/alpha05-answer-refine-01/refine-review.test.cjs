'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const old=require('../alpha04-answer-01/answer-review.cjs');
const {load,compareOffline,exportRuntime}=require('./refine-review.cjs');
const x=load(),base=old.load(),d=x.refinement;
test('additive projection only; all original questions, 55 answers, 48 contrasts, 48 IDs and review metadata preserved',()=>{
 a.equal(x.records.length,24);a.equal(d.changes.length,7);a.equal(d.changes.reduce((n,c)=>n+c.added.length,0),8);
 let changed=0;
 for(let i=0;i<24;i++){const b=base.records[i],r=x.records[i],c=d.changes.find(c=>c.senseId===b.senseId);if(c)changed++;a.deepEqual(r,c?{...b,answerCandidatesKo:[...b.answerCandidatesKo,...c.added]}:b);}
 a.equal(changed,7);a.equal(x.records.reduce((n,r)=>n+r.answerCandidatesKo.length,0),63);
 a.equal(x.records.reduce((n,r)=>n+r.contrastCandidatesKo.length,0),48);
});
for(const c of d.changes)test('targeted additions '+c.headword,()=>{
 for(const s of c.added){a.equal(old.compareOffline(c.senseId,s),'UNLISTED_REVIEW');a.equal(compareOffline(c.senseId,s),'CANDIDATE_MATCH');a.equal(compareOffline(c.senseId,' '+s+' '),'CANDIDATE_MATCH');a.equal(compareOffline(c.senseId,s.normalize('NFD')),'CANDIDATE_MATCH');a.equal(compareOffline(c.senseId,s+' 아니다'),'UNLISTED_REVIEW');a.equal(compareOffline(c.senseId,s+'.'),'INVALID_INPUT');}
 for(const s of c.before)a.equal(compareOffline(c.senseId,s),'CANDIDATE_MATCH');
 const b=base.records.find(r=>r.senseId===c.senseId);
 for(const s of b.contrastCandidatesKo)a.equal(compareOffline(c.senseId,s),'CONTRAST_MATCH');
});
test('nearby clarification limited to two expressions; no optional synonym expansion',()=>{
 const id=d.changes.find(c=>c.headword==='nearby').senseId;
 a.equal(compareOffline(id,'근처에'),'CANDIDATE_MATCH');a.equal(compareOffline(id,'근처'),'CANDIDATE_MATCH');
 a.equal(compareOffline(id,'가까이에'),'UNLISTED_REVIEW');a.equal(compareOffline(id,'근처 에'),'UNLISTED_REVIEW');
 a.equal(compareOffline(id,'근처에; 근처에서'),'INVALID_INPUT');
 a(x.scopeNotePolicy.includes('superseded ONLY'));
});
test('unknown/invalid ungraded, no normalization expansion or runtime export',()=>{
 const id=d.changes.find(c=>c.headword==='patient').senseId;
 a.equal(compareOffline(id,'참을성 있다'),'UNLISTED_REVIEW');
 a.equal(compareOffline(id,'참을성이있다'),'UNLISTED_REVIEW');
 for(const s of ['',null,'참을성이 있다\u200b','참을성이 있다\n','\u00a0참을성이 있다','참을성이 있다.'])a.equal(compareOffline(id,s),'INVALID_INPUT');
 a.equal(compareOffline('unknown','참을성이 있다'),'UNKNOWN_SENSE');
 a.equal(x.activation,false);a.equal(x.releaseEligible,false);a.equal(x.runtimeCardCount,0);
 for(const mode of ['release','production','synthetic-test','internal-research','external-host',undefined])a.throws(()=>exportRuntime(x,mode),/runtime-activation-HOLD/);
});
