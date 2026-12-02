'use strict';
function cases(e,s,v,old,diag,dev,hold){
 const ok=(x,msg='assertion')=>{if(!x)throw Error(msg)},eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'equality');
 const test=(name,run)=>({name,run}),reject=(name,run,re)=>test(name,()=>{let error;try{run()}catch(x){error=x}ok(error&&re.test(error.message),'expected '+re+' got '+error?.message)});
 return [
 test('case-insensitive irregular contractions',()=>eq(e.tokenize("CAN’T Won't").map(x=>x.word),['can','not','will','not'])),
 test('source spans after Unicode expansion',()=>{const s='ＡＢＣ cafe\u0301';const t=e.tokenize(s);eq(t.map(x=>x.word),['abc','café']);for(const x of t)eq(s.slice(x.start,x.end),x.surface)}),
 test('contraction subword index distinct',()=>{const t=e.tokenize("can't");eq(t.map(x=>[x.start,x.end,x.sub]),[[0,5,0],[0,5,1]])}),
 test('em dash boundary not a lexical token',()=>eq(e.tokenize('office—closed').map(x=>x.word),['office','closed'])),
 test('possessive spans retained',()=>{const t=e.analyze("The managers’ report.");const x=t[1];eq(x.lemma,'manager');eq(x.surface,'managers’');eq(x.upos,'NOUN')}),
 test('irregular verb supported but unknown abstains',()=>{eq(e.analyze('They went.')[1].lemma,'go');eq(e.analyze('spoke')[0].upos,'X')}),
 test('context conflict abstention',()=>{const t=e.analyze('Please cover the cost and the table.')[1];eq(t.sense,null);eq(t.senseStatus,'conflict_abstain')}),
 test('no cross-sentence expression',()=>eq(e.expressions(e.analyze('The customer. Service is available.')),[])),
 test('phrase spans',()=>{const text='Use a credit card.';const x=e.expressions(e.analyze(text))[0];eq(text.slice(x.start,x.end),'credit card')}),
 test('repeated target selected by explicit span',()=>{const x=hold.lexical.find(x=>x.id==='h23');const t=e.analyze(x.text).find(t=>t.start===x.start&&t.end===x.end);eq(t.upos,'VERB')}),
 reject('reject non-synthetic evaluation',()=>v.evaluate(e,old,{...hold,class:'actual_verified'}),/synthetic evaluation/),
 reject('reject malformed target span',()=>{const a=JSON.parse(JSON.stringify(hold));a.lexical[0].start++;v.evaluate(e,old,a)},/target span/),
 test('diagnostic source cases preserved and reproduce old score',()=>{const a=v.evaluate(e,old,diag);eq([a.baseline.lemmaCorrect,a.baseline.posCorrect,a.baseline.senseTP,a.baseline.senseWrong,a.baseline.senseAbstain],[19,13,7,3,6]);eq(a.normalization.baselineCorrect,6)}),
 test('dev and final surface separation',()=>{for(const a of [diag,dev]){const z=v.overlapAudit(a,hold);eq(z.exact,0);eq(z.near,0)}}),
 test('frozen evaluation counts and unclaimed generalization',()=>{const a=v.evaluate(e,old,hold);eq([a.candidate.n,a.candidate.lemmaCorrect,a.candidate.posCorrect,a.candidate.senseTP,a.candidate.senseWrong,a.candidate.senseAbstain],[24,23,22,13,0,4]);eq(a.normalization.candidateCorrect,10);eq(a.mwe.correct,6)}),
 test('4000 generated lemma identities',()=>{const a=Array.from({length:4000},(_,i)=>s.word(i));eq(new Set(a).size,4000);ok(a.every((x,i)=>s.id(x)===i))}),
 reject('fixed synthetic scale only',()=>[...s.documents(9999)],/fixed synthetic scale/),
 reject('reject exact duplicate across groups',()=>{const x=s.nearIndex(),a=Array.from({length:100},(_,i)=>i);x.add(a,0);x.add(a,1)},/exact duplicate/),
 reject('detect cross-group high Jaccard near duplicate',()=>{const x=s.nearIndex(),a=Array.from({length:100},(_,i)=>i),b=[...a];b[99]=1234;x.add(a,0);x.add(b,1)},/near duplicate/),
 test('unrelated docs do not falsely reject',()=>{const x=s.nearIndex();x.add(Array.from({length:100},(_,i)=>i),0);x.add(Array.from({length:100},(_,i)=>i+100),1);eq(x.metrics().documents,2)}),
 test('10k exact aggregate parity with baseline',()=>{const a=s.run(old.analyze,10000,'baseline'),b=s.run(e.analyze,10000,'candidate');for(const k of ['scale','unique','tokenSequenceFNV32','pairTotal','pairTypes','dfTotal','meanDP','split','validation','test','dedup'])eq(a[k],b[k]);ok(!b.releaseReady&&b.actual.rank===null)})
 ];
}
module.exports={cases};
if(require.main===module){
 const {test}=require('node:test'),e=require('./candidate.cjs'),s=require('./stress.cjs'),v=require('./evaluate.cjs'),old=require('../engine.cjs'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const pins={'../engine.cjs':'142cbe22d08c7fc2d1952ac540a8651cf3679887','../audit-challenge-v011.json':'a83e79c2f18e7066152d61ec29199dde9c455d9e','candidate.cjs':'56e3d5b7882ceb00d84b4e3934a74bd797ccfcad','evaluate.cjs':'ea05ae3fcbc7fe067560c7a9968cea09755f62a0','development.json':'444e977d0c47fc9043ad929fe67e17a23cfbcdd8','final-holdout.json':'213a3071e39c3583373b2c6364e4560f3cbc60db'};
 for(const [n,pin] of Object.entries(pins)){const b=fs.readFileSync(path.join(__dirname,n));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==pin)throw Error('pinned input mismatch')}
 const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,n),'utf8'));for(const c of cases(e,s,v,old,v.diagnosticFixture(read('../audit-challenge-v011.json')),read('development.json'),read('final-holdout.json')))test(c.name,c.run);
}
