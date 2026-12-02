'use strict';
const need=(x,m)=>{if(!x)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ratio=(n,d)=>d?n/d:null;
function score(rows){
 const n=rows.length,s=rows.filter(x=>x.senseScored),tp=s.filter(x=>x.senseCorrect).length,wrong=s.filter(x=>x.sensePredicted!==null&&!x.senseCorrect).length,abstain=s.filter(x=>x.sensePredicted===null).length,precision=ratio(tp,tp+wrong),recall=ratio(tp,s.length);
 const confusion={};for(const x of rows){const k=x.uposExpected+'->'+(x.uposPredicted??'MISSING');confusion[k]=(confusion[k]||0)+1}
 return {n,aligned:rows.filter(x=>x.aligned).length,lemmaCorrect:rows.filter(x=>x.lemmaCorrect).length,posCorrect:rows.filter(x=>x.posCorrect).length,lemmaAccuracy:ratio(rows.filter(x=>x.lemmaCorrect).length,n),posAccuracy:ratio(rows.filter(x=>x.posCorrect).length,n),confusion,senseN:s.length,senseTP:tp,senseWrong:wrong,senseAbstain:abstain,sensePrecision:precision,senseRecall:recall,senseF1:precision!==null&&recall!==null?(precision+recall?2*precision*recall/(precision+recall):0):null,senseAbstentionRate:ratio(abstain,s.length),senseCoverage:ratio(tp+wrong,s.length),rows};
}
function evaluate(e,baseline,fixture){
 need(fixture.class==='synthetic'&&Array.isArray(fixture.lexical),'synthetic evaluation only');
 const ids=new Set();
 for(const x of fixture.lexical){need(!ids.has(x.id)&&Number.isInteger(x.start)&&Number.isInteger(x.end)&&x.text.slice(x.start,x.end)===x.target,'target span');ids.add(x.id)}
 const evaluateOne=(x,old)=>{
  // Frozen engine has no offsets; unique surface match only, repeated surface cannot be safely aligned.
  const ts=old?baseline.analyze(x.text):e.analyze(x.text),matches=old?ts.filter(t=>t.surface.toLowerCase()===x.target.toLowerCase()):ts.filter(t=>t.start===x.start&&t.end===x.end);
  const t=matches.length===1?matches[0]:null;
  return {id:x.id,aligned:!!t,lemmaExpected:x.lemma,lemmaPredicted:t?.lemma??null,lemmaCorrect:t?.lemma===x.lemma,uposExpected:x.upos,uposPredicted:(old?t?.pos:t?.upos)??null,posCorrect:(old?t?.pos:t?.upos)===x.upos,senseScored:x.senseScored,senseExpected:x.sense,sensePredicted:t?.sense??null,senseCorrect:x.senseScored?t?.sense===x.sense:null};
 };
 const normalization=(fixture.normalization||[]).map(x=>{const a=baseline.tokens(x.text).map(t=>t.word),b=e.tokenize(x.text).map(t=>t.word);return {id:x.id,baseline: eq(a,x.expected),candidate:eq(b,x.expected)}});
 const mwe=(fixture.mwe||[]).map(x=>{const predicted=e.expressions(e.analyze(x.text)).map(t=>t.lemma);return {id:x.id,expected:x.expected,predicted,correct:eq(predicted,x.expected)}});
 return {version:fixture.version,annotation:fixture.annotation,baseline:score(fixture.lexical.map(x=>evaluateOne(x,true))),candidate:score(fixture.lexical.map(x=>evaluateOne(x,false))),normalization:{n:normalization.length,baselineCorrect:normalization.filter(x=>x.baseline).length,candidateCorrect:normalization.filter(x=>x.candidate).length,rows:normalization},mwe:{n:mwe.length,correct:mwe.filter(x=>x.correct).length,rows:mwe}};
}
function diagnosticFixture(f){return {version:f.version,class:'synthetic',annotation:f.annotation,lexical:f.lexical.map(x=>{const start=x.text.indexOf(x.target);need(start>=0,'diagnostic target');return {...x,start,end:start+x.target.length,upos:x.pos}}),normalization:f.normalization}}
function overlapAudit(a,b){
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const grams=s=>{const a=norm(s).split(' '),z=new Set();for(let i=0;i+2<a.length;i++)z.add(a.slice(i,i+3).join(' '));return z};
 const all=f=>[...f.lexical,...(f.normalization||[]),...(f.mwe||[])];
 let exact=0,near=0,max=0;
 for(const x of all(a))for(const y of all(b)){if(norm(x.text)===norm(y.text))exact++;const p=grams(x.text),q=grams(y.text),n=[...p].filter(z=>q.has(z)).length,d=p.size+q.size-n,v=d?n/d:0;max=Math.max(max,v);if(v>=.85)near++}
 return {exact,near,maxTrigramJaccard:max,threshold:.85,limitations:'surface duplicate screen only; semantic paraphrase/template overlap not ruled out'};
}
module.exports={evaluate,diagnosticFixture,overlapAudit};
