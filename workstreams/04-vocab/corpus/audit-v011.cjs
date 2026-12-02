'use strict';
// Supplemental audit only. Does not change the frozen engine or production runtime.
const VERSION='voc03-audit-0.1.1';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const close=(a,b)=>Math.abs(a-b)<1e-8;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const count=(m,k)=>m.set(k,(m.get(k)||0)+1);
function registryAudit(inventory,ledger){
 const ids=inventory.sources.map(s=>s.id),rightIds=ledger.records.map(x=>x.sourceId);
 need(new Set(ids).size===ids.length&&new Set(rightIds).size===rightIds.length,'registry uniqueness');
 need(eq([...ids].sort(),[...rightIds].sort()),'registry exact join');
 const external=inventory.sources.filter(s=>s.materialClass!=='synthetic');
 need(external.length===7,'external source count');
 for(const s of external){
  const x=ledger.records.find(x=>x.sourceId===s.id);
  need(x.processing==='unknown'&&x.retention==='unknown'&&x.aggregateRedistribution==='unknown','external permissions not granted');
  need(x.actualUnitsVerified===0&&x.actualUnitsAcquired===0,'no actual units');
  need(s.examGroup===null&&s.examDate===null,'no inferred exam identity');
 }
 return {metadataEntries:ids.length,externalEntries:external.length,allowedExternal:0,verifiedActualUnits:0,acquiredActualUnits:0};
}
function challengeAudit(e,c){
 need(c.class==='synthetic','challenge class');
 need(c.lexical.length===28&&c.normalization.length===10,'challenge counts');
 need(new Set([...c.lexical,...c.normalization].map(x=>x.id)).size===38,'challenge identity');
 const lexical=c.lexical.map(x=>{
  const t=e.analyze(x.text).find(t=>t.surface.toLowerCase()===x.target.toLowerCase());
  return {id:x.id,found:!!t,lemmaExpected:x.lemma,lemmaPredicted:t?.lemma??null,lemmaCorrect:t?.lemma===x.lemma,posExpected:x.pos,posPredicted:t?.pos??null,posCorrect:t?.pos===x.pos,senseScored:x.senseScored,senseExpected:x.sense,sensePredicted:t?.sense??null,senseCorrect:x.senseScored?t?.sense===x.sense:null};
 });
 const normalization=c.normalization.map(x=>{const actual=e.tokens(x.text).map(t=>t.word);return {id:x.id,correct:eq(x.expected,actual),expected:x.expected,actual}});
 const senses=lexical.filter(x=>x.senseScored),tp=senses.filter(x=>x.senseCorrect).length,wrong=senses.filter(x=>x.sensePredicted!==null&&!x.senseCorrect).length,abstain=senses.filter(x=>x.sensePredicted===null).length;
 return {annotation:c.annotation,lexicalN:lexical.length,targetFound:lexical.filter(x=>x.found).length,lemmaCorrect:lexical.filter(x=>x.lemmaCorrect).length,posCorrect:lexical.filter(x=>x.posCorrect).length,senseN:senses.length,senseTP:tp,senseWrong:wrong,senseAbstained:abstain,sensePrecision:tp+wrong?tp/(tp+wrong):null,senseRecall:tp/senses.length,normalizationN:normalization.length,normalizationCorrect:normalization.filter(x=>x.correct).length,lexical,normalization};
}
function arithmeticAudit(e,fixture,stored){
 // Independent aggregation logic on baseline tokenizer output; not an independent linguistic oracle.
 const groups=fixture.examGroups,eligible=fixture.documents.filter(d=>d.id!=='S01-D0-reprint'&&!['instruction','explanation'].includes(d.role));
 const tokens=[];for(const d of eligible)for(const t of e.analyze(d.text))tokens.push({d,t});
 const counts=new Map(),byGroup=new Map(),byRole=new Map(),byPart=new Map(),bySection=new Map(),byKind=new Map(),df=new Map(),pair=new Map(),left=new Map(),right=new Map();let nPairs=0;
 for(const {d,t} of tokens){count(byGroup,d.examGroup);count(byRole,d.role);count(byPart,String(d.part));count(bySection,d.section);count(byKind,t.kind);if(t.kind==='content'){count(counts,t.lemma);if(!df.has(t.lemma))df.set(t.lemma,new Set());df.get(t.lemma).add(d.id)}}
 for(let i=1;i<tokens.length;i++){const a=tokens[i-1],b=tokens[i];if(a.d.id!==b.d.id||a.t.sentence!==b.t.sentence||a.t.kind!=='content'||b.t.kind!=='content')continue;count(pair,a.t.lemma+' '+b.t.lemma);count(left,a.t.lemma);count(right,b.t.lemma);nPairs++}
 const s=stored.all,checks=[];const ck=(name,pass)=>{need(pass,name);checks.push(name)};
 ck('eligible document count',eligible.length===s.documents);ck('all token count',tokens.length===s.total);ck('content count',sum([...counts.values()])===s.content);ck('lemma count',counts.size===s.rows.length);
 for(const [name,computed,reported] of [['group',byGroup,s.byGroup],['role',byRole,s.byRole],['part',byPart,s.byPart],['section',bySection,s.bySection],['kind',byKind,s.byKind]])ck(name+' reconciliation',computed.size===Object.keys(reported).length&&[...computed].every(([k,n])=>reported[k]===n));
 ck('all lemma frequencies',s.rows.every(x=>counts.get(x.lemma)===x.count));
 ck('all document frequencies',s.rows.every(x=>df.get(x.lemma).size===x.documentFrequency));
 ck('all normalized frequencies',s.rows.every(x=>close(x.perMillion,1e6*counts.get(x.lemma)/tokens.length)));
 ck('all dispersion values',s.rows.every(x=>{const c=groups.map(g=>tokens.filter(z=>z.d.examGroup===g&&z.t.kind==='content'&&z.t.lemma===x.lemma).length);const overlap=sum(c.map((n,i)=>Math.min(n/x.count,byGroup.get(groups[i])/tokens.length)));return close(x.dp,1-overlap)}));
 ck('pair denominator',nPairs===s.pairDenominator);
 ck('collocation set and PMI',s.collocations.length===[...pair.values()].filter(n=>n>=2).length&&s.collocations.every(x=>{const [a,b]=x.pair.split(' ');return x.count===pair.get(x.pair)&&close(x.pmi,Math.log2(x.count*nPairs/(left.get(a)*right.get(b))))}));
 const splits=stored.split;ck('disjoint complete groups',new Set([...splits.train,...splits.validation,...splits.test]).size===groups.length&&[...splits.train,...splits.validation,...splits.test].length===groups.length);
 const train=new Set(tokens.filter(z=>splits.train.includes(z.d.examGroup)&&z.t.kind==='content').map(z=>z.t.lemma));
 ck('all rankings train-only',stored.methods.every(m=>m.rank.length===train.size&&new Set(m.rank).size===train.size&&m.rank.every(w=>train.has(w))));
 ck('all 36 coverage cells',stored.methods.every(m=>[['validation',m.validation],['test',m.test]].every(([split,metrics])=>{const held=tokens.filter(z=>splits[split].includes(z.d.examGroup)),content=held.filter(z=>z.t.kind==='content');return metrics.every(v=>{const selected=new Set(m.rank.slice(0,v.k)),hits=content.filter(z=>selected.has(z.t.lemma)).length;return v.selected===selected.size&&v.hits===hits&&close(v.allTokenCoverage,hits/held.length)&&close(v.contentCoverage,hits/content.length)})})));
 ck('actual metrics remain null',stored.actual.tokens===0&&stored.actual.frequency===null&&stored.actual.rank===null&&stored.actual.coverage===null);
 ck('all 500 actual comparison rows null/HOLD',stored.comparison.length===500&&stored.comparison.every(x=>x.actualObserved===null&&x.actualFrequency===null&&x.actualRank===null&&x.releaseReady===false));
 return {passed:checks.length,checks,scope:'independent aggregation of same baseline NLP output; not NLP certification'};
}
function run(e,inventory,ledger,fixture,challenge,stored){return {version:VERSION,materialClass:'synthetic',actual:{tokens:0,rank:null,frequency:null},registry:registryAudit(inventory,ledger),challenge:challengeAudit(e,challenge),arithmetic:arithmeticAudit(e,fixture,stored),releaseReady:false}}
module.exports={run,registryAudit,challengeAudit,arithmeticAudit};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),e=require('./engine.cjs');
 const read=(name,expected)=>{const b=fs.readFileSync(path.join(__dirname,name));need(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===expected,'pinned audit input mismatch');return JSON.parse(b)};
 try{need(process.argv.length===2,'fixed synthetic audit only');const [i,l,f]=require('./run.cjs').inputs();const result=run(e,i,l,f,read('audit-challenge-v011.json','a83e79c2f18e7066152d61ec29199dde9c455d9e'),read('SYNTHETIC_RESULTS.json','decd748569416850d754d1d8e41ff2a291487911'));const stored=JSON.parse(fs.readFileSync(path.join(__dirname,'AUDIT_V011_RESULTS.json'),'utf8'));need(eq(result,stored),'audit result reproduction mismatch');console.log(JSON.stringify({version:result.version,arithmetic:result.arithmetic.passed,lexicalN:result.challenge.lexicalN,lemmaCorrect:result.challenge.lemmaCorrect,posCorrect:result.challenge.posCorrect,senseN:result.challenge.senseN,senseTP:result.challenge.senseTP,senseWrong:result.challenge.senseWrong,senseAbstained:result.challenge.senseAbstained,normalizationN:result.challenge.normalizationN,normalizationCorrect:result.challenge.normalizationCorrect,actual:result.actual}));}catch(e){console.error('VOC03 audit stopped: '+e.message);process.exitCode=1}
}
