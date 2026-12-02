'use strict';
function cases(e){
 const ok=(x,m='assertion')=>{if(!x)throw Error(m)},eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'equality');
 const good=(name,run)=>({name,run}),bad=(name,mut,pattern)=>good(name,a=>{mut(a);let error;try{e.run(...a)}catch(x){error=x}ok(error&&pattern.test(error.message),'expected '+pattern+'; got '+(error?.message||'no error'))});
 const s=a=>e.run(...a);
 return [
 good('fixed original data, zero real metrics and release HOLD',a=>{const x=s(a);eq(x.actual,{verifiedExamUnits:0,acquiredExamUnits:0,processedExamUnits:0,tokens:0,frequency:null,rank:null,coverage:null});ok(!x.releaseReady);eq(x.manifest.syntheticGroups,8)}),
 bad('reject actual fixture',a=>a[2].materialClass='actual_verified',/synthetic-only/),
 bad('reject mixed actual document',a=>a[2].documents[0].materialClass='actual_verified',/synthetic-only/),
 bad('reject official sample',a=>a[2].documents[0].sourceId='kr-sample',/synthetic-only/),
 ...['access','processing','retention','aggregateRedistribution'].map(k=>bad('fail closed '+k,a=>a[1].records.find(x=>x.sourceId==='syn-v1')[k]='unknown',/rights gate/)),
 bad('reject false rights scope',a=>a[1].records.find(x=>x.sourceId==='syn-v1').scope='actual',/rights gate/),
 bad('reject unexpected expiration',a=>a[1].records.find(x=>x.sourceId==='syn-v1').validUntil='2025-01-01',/rights gate/),
 bad('reject duplicate document ID',a=>a[2].documents.push(a[2].documents[0]),/duplicate id/),
 bad('reject Part and section conflict',a=>a[2].documents[0].section='RC',/part\/section/),
 bad('reject script in RC',a=>{a[2].documents[0].part=5;a[2].documents[0].section='RC'},/role/),
 bad('reject unknown exam group',a=>a[2].documents[0].examGroup='S99',/exam group/),
 bad('reject foreign question ID',a=>a[2].documents[0].questionIds=['S99-Q1'],/question identity/),
 bad('reject cross-exam exact duplicate before split',a=>a[2].documents.find(x=>x.id==='S02-D0').text=a[2].documents[0].text,/cross-exam exact/),
 bad('reject cross-exam near duplicate',a=>{a[2].documents[0].text=Array.from({length:30},(_,i)=>'token'+String.fromCharCode(97+i%26)).join(' ');a[2].documents.find(x=>x.id==='S02-D0').text=a[2].documents[0].text+' novel'},/cross-exam near/),
 good('reprint canonical counted once',a=>{const x=s(a);eq(x.manifest.inputDocuments,51);eq(x.manifest.canonicalDocuments,50);eq(x.manifest.duplicateCount,1)}),
 good('group split disjoint and deterministic',a=>{const x=s(a).split;eq(x,e.split(a[2].examGroups));eq(new Set([...x.train,...x.validation,...x.test]).size,8);eq([x.train.length,x.validation.length,x.test.length],[4,2,2])}),
 good('counts and denominators reconcile',a=>{const x=s(a).all;const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);for(const o of [x.byGroup,x.byRole,x.byPart,x.bySection,x.byKind])eq(sum(o),x.total);eq(x.rows.reduce((a,b)=>a+b.count,0),x.content);ok(x.rows.every(r=>Math.abs(r.perMillion-r.count*1e6/x.total)<1e-8&&r.dp>=0&&r.dp<=1))}),
 good('printed LC distractors not counted as script',a=>{const x=s(a);ok(x.all.byRole.distractor>0);ok(!Object.hasOwn(x.primary.byRole,'distractor'));ok(!Object.hasOwn(x.all.byRole,'instruction')&&!Object.hasOwn(x.all.byRole,'explanation'))}),
 good('exact hand-computed dispersion',()=>{const docs=[{examGroup:'A',role:'passage',section:'RC',part:7,text:'book book'},{examGroup:'B',role:'passage',section:'RC',part:7,text:'the room'}];const s=e.stats(docs,['A','B']);eq(s.rows.find(x=>x.lemma==='book').dp,.5);eq(s.rows.find(x=>x.lemma==='book').examFrequency,1);eq(s.rows.find(x=>x.lemma==='book').perMillion,500000)}),
 good('contraction, punctuation, number and hyphen normalization',()=>{eq(e.tokens("We can’t use 2.5 well-known items.").map(x=>x.word),['we','can','not','use','2.5','well-known','items'])}),
 good('proper name and functional denominator',()=>{const x=e.analyze('Mira can book a room.');eq(x[0].kind,'proper');eq(x[1].kind,'function');eq(x[2].sense,'book.reserve')}),
 good('sense abstention rather than forced label',()=>{const x=e.analyze('Please cover the issue.').find(x=>x.lemma==='cover');ok(x.abstained);eq(x.sense,null)}),
 good('collocations never cross sentences',()=>{const s=e.stats([{examGroup:'A',role:'passage',section:'RC',part:7,text:'allocate. resources. allocate. resources.'}],['A']);eq(s.collocations,[])}),
 good('collocation minimum count and finite PMI',a=>{const x=s(a).all;ok(x.collocations.some(c=>c.pair==='allocate resource'));ok(x.collocations.every(c=>c.count>=2&&Number.isFinite(c.pmi)))}),
 good('only train vocabulary ranked and no quota padding',a=>{const x=s(a);for(const m of x.methods){eq(m.rank.length,x.train.unique);eq(new Set(m.rank).size,m.rank.length);eq(m.test.at(-1).selected,m.rank.length);ok(m.test.every(y=>y.hits<=x.test.content&&y.allTokenCoverage<=1&&y.contentCoverage<=1))}}),
 good('held-out-only term cannot change training rank',a=>{const x=s(a);const d=a[2].documents.find(d=>d.examGroup===x.split.test[0]&&d.role==='passage');d.text+=' Zebraquartz.';const y=s(a);eq(y.methods.map(m=>m.rank),x.methods.map(m=>m.rank));ok(y.test.content>x.test.content)}),
 good('all methods deterministic across repeated runs',a=>eq(s(a),s(a))),
 good('synthetic labels explicitly not independent human',a=>{const x=s(a).audit;eq(x.n,14);ok(x.annotation.includes('not human'));ok(x.senseFN>0);ok(x.senseRecall<1)}),
 good('500 comparison preserves IDs and null actual ranking',a=>{const x=s(a);eq(x.comparison.length,500);ok(x.comparison.every(r=>r.actualObserved===null&&r.actualFrequency===null&&r.actualRank===null&&!r.releaseReady));eq(new Set(x.comparison.map(r=>r.id)).size,500)}),
 good('resampling and stability bounded',a=>{for(const m of s(a).methods){ok(m.resampling.lower<=m.resampling.upper&&m.resampling.groups===2);ok(m.stability.every(x=>x.jaccard>=0&&x.jaccard<=1))}})
 ];
}
module.exports={cases};
if(require.main===module){const {test}=require('node:test'),e=require('./engine.cjs'),{inputs}=require('./run.cjs');for(const c of cases(e))test(c.name,()=>c.run(inputs()))}
