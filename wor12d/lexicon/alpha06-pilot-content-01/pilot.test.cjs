'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {load,verifyCandidate,descriptorsForShapeTest,beginDryRun,exportRuntime}=require('./pilot.cjs');
const p=load(),src=require('../alpha05-answer-refine-01/refine-review.cjs').load(),cp=x=>structuredClone(x);
test('exact reproduction; no changes to 24 original cues and 63 answer examples, identity and rights evidence retained',()=>{
 a.equal(verifyCandidate(p),true);a.equal(p.cards.length,24);
 for(const card of p.cards){const c=card.content,r=src.records.find(x=>x.senseId===c.identity.senseId);a.deepEqual(c.cue,r.question);a.deepEqual(c.reveal,{...r.feedback,answerExamplesKo:r.answerCandidatesKo});a.deepEqual(c.provenance.fieldPins,r.fieldPins);a.equal(c.identity.lexemeId,r.lexemeId);a.equal(c.identity.lexicalDraftRevision,r.lexicalDraftRevision);a.equal(c.identity.proposedCardContentRevision,1);a.equal(card.contentSha256,hash(canonical(c)));a.equal(c.provenance.rights,'HOLD');}
 a.equal(p.review.answerCandidates,63);a.equal(p.review.human,'NOT_RUN');a.equal(p.runtimeCardCount,0);
});
test('all 24 dry runs: reveal required, no response matcher, explicit self report only and no persistence',()=>{
 for(const card of p.cards){const id=card.content.identity.provisionalCardId,s=beginDryRun(id),v=s.view();a.equal(v.phase,'RECALL');a(!Object.hasOwn(v,'reveal'));a(!Object.hasOwn(v,'choices'));a(!JSON.stringify(v).includes('answerExamplesKo'));a.throws(()=>s.selfReport('good'),/self-report-phase/);
 const rev=s.reveal();a.equal(rev.phase,'REVEALED');a.deepEqual(rev.reveal,card.content.reveal);a.throws(()=>s.reveal(),/reveal-phase/);a.throws(()=>s.selfReport('피신처'),/explicit-choice-required/);a.throws(()=>s.selfReport(undefined),/explicit-choice-required/);
 const choice=card.content.identity.lexicalDraftRevision===2?'again':'good',done=s.selfReport(choice);a.equal(done.selfReport,choice);a.equal(done.recorded,false);a.equal(done.automaticGrading,false);a.throws(()=>s.selfReport(choice),/self-report-phase/);
 a.equal(beginDryRun(id).view().phase,'RECALL');}
});
test('returned views are detached; separate dry runs have no shared state',()=>{
 const id=p.cards[0].content.identity.provisionalCardId,x=beginDryRun(id),y=beginDryRun(id);const v=x.reveal();v.reveal.answerExamplesKo[0]='changed';v.cue.contextEn='changed';a.deepEqual(x.view().reveal,p.cards[0].content.reveal);a.deepEqual(x.view().cue,p.cards[0].content.cue);a.equal(y.view().phase,'RECALL');a.throws(()=>beginDryRun('crd_0000000000000001'),/unknown-provisional-card/);
});
for(const [name,mut] of [
 ['cue',x=>x.cards[0].content.cue.contextEn='Changed.'],
 ['display answer',x=>x.cards[0].content.reveal.displayGlossKo='다른 뜻'],
 ['candidate order',x=>x.cards[0].content.reveal.answerExamplesKo.reverse()],
 ['revision',x=>x.cards[0].content.identity.proposedCardContentRevision++],
 ['ID',x=>x.cards[0].content.identity.provisionalCardId=x.cards[1].content.identity.provisionalCardId],
 ['review',x=>x.cards[0].content.provenance.human='PASS'],
 ['activation',x=>x.activation=true],
 ['assessment',x=>x.policy.automaticGrading=true]
])test('reject modified '+name+' even if row rehashed',()=>{const x=cp(p);mut(x);x.cards[0].contentSha256=hash(canonical(x.cards[0].content));a.throws(()=>verifyCandidate(x),/candidate-pin/);});
test('runtime export and actual record activation denied',()=>{for(const mode of ['synthetic-test','internal-research','production','external-host','release',undefined])a.throws(()=>exportRuntime(p,mode),/runtime-activation-HOLD/);a.equal(p.userRecords,'DISABLED');a.equal(p.activation,false);a.equal(p.releaseEligible,false);});
test('actual pinned generic domain accepts descriptor shape; existing synthetic package rejects actual candidate',async()=>{
 const root=process.env.PILOT_ENGINE_ROOT;a(root);const m=JSON.parse(fs.readFileSync(path.resolve(__dirname,'manifest.json')));
 const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const f=path.join(root,'wor12d/core/domain.mjs'),g=path.join(root,'wor12d/arch-01/src/core-loop/content.mjs');a.equal(blob(fs.readFileSync(f)),m.engineReference.domainBlob);a.equal(blob(fs.readFileSync(g)),m.engineReference.coreContentBlob);
 const {buildCatalog}=await import(pathToFileURL(f).href),{assertPackage,FIXTURES}=await import(pathToFileURL(g).href);const d=descriptorsForShapeTest();a.equal(buildCatalog(d).size,24);a.throws(()=>buildCatalog([...d,d[0]]),/duplicate-card/);a(d.every(c=>!/^crd_0{12}/.test(c.cardId)));a.throws(()=>assertPackage('synthetic-test',d),/unapproved-content/);a.equal(assertPackage('synthetic-test',FIXTURES),true);a.throws(()=>assertPackage('production',d),/release-packaging-HOLD/);
});
