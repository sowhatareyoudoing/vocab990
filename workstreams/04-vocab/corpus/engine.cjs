'use strict';
// VOC03 synthetic-only public research engine. No network, no external runtime dependencies.
const VERSION='voc03-0.1.0';
const need=(x,m)=>{if(!x)throw Error(m)};
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const count=(m,k,n=1)=>m.set(k,(m.get(k)||0)+n);
const sorted=m=>Object.fromEntries([...m].sort((a,b)=>cmp(a[0],b[0])));
const classes=new Set(['actual_verified','official_sample','official_predicted','third_party_practice','unknown','synthetic']);
const roles=new Set(['script','passage','question','correct_choice','distractor','instruction','explanation']);
const excluded=new Set(['instruction','explanation']);
const functionWords=new Set('a an the to of for in on at by from with and or but is are was were be been being can could will would must may might should do does did not no we our i you your he she it they their this that these those what which who how each two three next please today'.split(' '));
const proper=new Set(['mira']);
const nouns='clerk room reservation manager invoice delivery cost team resources receipt courier packages package charge customer refund order table record date employee appointment training schedule book hall project shift folder supplies issue seal answer response'.split(' ');
const verbs='confirm review allocate submit deliver request check call include need read order list explain choose remain book record cover'.split(' ');
const forms={confirms:'confirm',confirmed:'confirm',reviewed:'review',reviews:'review',allocate:'allocate',allocates:'allocate',allocated:'allocate',submitted:'submit',submits:'submit',delivered:'deliver',delivers:'deliver',requests:'request',checks:'check',calls:'call',includes:'include',needs:'need',reads:'read',records:'record',orders:'order',lists:'list',explained:'explain',remained:'remain',packages:'package',resources:'resource',rooms:'room',customers:'customer',employees:'employee',invoices:'invoice'};
const nounSet=new Set([...nouns,'resource']),verbSet=new Set(verbs);
const modals=new Set(['can','could','will','would','must','may','might','should','to']);
const det=new Set(['a','an','the','each','this','that','our','your']);
const adj=new Set('quiet small new large green blue red white correct intact'.split(' '));
function tokens(text){
 need(typeof text==='string'&&text.length<=20000,'invalid text');
 const out=[];let sentence=0;
 // ASCII English fixture tokenizer: smart apostrophe, hyphenated compounds, decimal numbers; unsupported scripts reported separately.
 const s=text.normalize('NFKC').replace(/[’‘]/g,"'").replace(/[‐‑–]/g,'-');
 for(const m of s.matchAll(/[A-Za-z]+(?:[-'][A-Za-z]+)*|\d+(?:[.,]\d+)*|[.!?;:]|[^\x00-\x7F]/g)){
  const raw=m[0];if(/^[.!?;:]$/.test(raw)){sentence++;continue}
  if(raw==="can't"||raw==="won't"||raw==="cannot"){out.push({surface:raw,word:raw==="won't"?'will':'can',sentence},{surface:raw,word:'not',sentence});continue}
  if(/n't$/i.test(raw)){out.push({surface:raw,word:raw.toLowerCase().slice(0,-3),sentence},{surface:raw,word:'not',sentence});continue}
  out.push({surface:raw,word:raw.toLowerCase(),sentence});
 }
 return out;
}
function analyze(text){
 const ts=tokens(text);
 return ts.map((t,i)=>{
  const w=t.word,lemma=forms[w]||w,prev=ts[i-1]?.sentence===t.sentence?ts[i-1].word:'',next=ts[i+1]?.sentence===t.sentence?ts[i+1].word:'',next2=ts[i+2]?.sentence===t.sentence?ts[i+2].word:'';
  let pos='X',sense=null,kind='content';
  if(/^\d/.test(w)){pos='NUM';kind='number'}
  else if(proper.has(w)){pos='PROPN';kind='proper'}
  else if(functionWords.has(w)){pos='FUNC';kind='function'}
  else if(!/^[a-z]+(?:[-'][a-z]+)*$/.test(w)){kind='unsupported'}
  else if(['book','record','order'].includes(lemma)){
   if(det.has(prev))pos='NOUN';
   else if(modals.has(prev)||w==='records'||w==='orders'||(lemma==='order'&&prev==='we'))pos='VERB';
   if(lemma==='book')sense=pos==='VERB'?'book.reserve':pos==='NOUN'?'book.volume':null;
   if(lemma==='record')sense=pos==='VERB'?'record.document':pos==='NOUN'?'record.entry':null;
   if(lemma==='order')sense=pos==='VERB'?'order.request':pos==='NOUN'?'order.request_noun':null;
  }else if(lemma==='cover'){
   pos='VERB';const obj=det.has(next)?next2:next;
   if(['cost','charge'].includes(obj))sense='cover.pay';
   if(obj==='table')sense='cover.overlay';if(obj==='shift')sense='cover.substitute';
  }else if(adj.has(lemma))pos='ADJ';
  else if(nounSet.has(lemma)&&!verbSet.has(lemma))pos='NOUN';
  else if(verbSet.has(lemma)&&!nounSet.has(lemma))pos='VERB';
  return {...t,lemma,pos,sense,kind,abstained:pos==='X'||(['book','record','order','cover'].includes(lemma)&&sense===null)};
 });
}
function validateRights(inventory,ledger,fixture){
 need(inventory&&ledger&&fixture,'missing inputs');
 need(Array.isArray(inventory.sources)&&Array.isArray(ledger.records),'invalid metadata');
 const src=new Map(),rights=new Map();
 for(const s of inventory.sources){need(!src.has(s.id)&&classes.has(s.materialClass),'invalid source registry');src.set(s.id,s)}
 for(const x of ledger.records){need(!rights.has(x.sourceId)&&src.has(x.sourceId),'invalid rights registry');for(const k of ['access','processing','retention','aggregateRedistribution'])need(['allowed','unknown','denied'].includes(x[k]),'invalid rights status');rights.set(x.sourceId,x)}
 need(fixture.materialClass==='synthetic'&&fixture.completeExam===false,'public synthetic-only gate');
 need(Array.isArray(fixture.documents)&&fixture.documents.length<=10000,'invalid documents');
 const ids=new Set(),groups=new Set(fixture.examGroups);
 need(groups.size===fixture.examGroups.length&&[...groups].every(g=>/^S\d{2,}$/.test(g)),'invalid synthetic group');
 for(const d of fixture.documents){
  // Do not inspect or tokenize text until provenance/rights and class pass.
  need(d.materialClass==='synthetic'&&d.sourceId==='syn-v1','public synthetic-only gate');
  const s=src.get(d.sourceId),x=rights.get(d.sourceId);
  need(s?.materialClass==='synthetic'&&x&&['access','processing','retention','aggregateRedistribution'].every(k=>x[k]==='allowed')&&x.scope==='synthetic only'&&x.validUntil===null,'rights gate');
  need(typeof d.id==='string'&&/^S\d{2,}-[A-Za-z0-9-]+$/.test(d.id)&&!ids.has(d.id),'invalid/duplicate id');ids.add(d.id);
  need(groups.has(d.examGroup)&&d.id.startsWith(d.examGroup+'-'),'exam group');
  need(Number.isInteger(d.part)&&d.part>=1&&d.part<=7&&d.section===(d.part<=4?'LC':'RC'),'part/section');
  need(roles.has(d.role)&&!(d.role==='script'&&d.section!=='LC')&&!(d.role==='passage'&&d.section!=='RC'),'role');
  need(Array.isArray(d.questionIds)&&d.questionIds.every(q=>typeof q==='string'&&q.startsWith(d.examGroup+'-Q')),'question identity');
  need(typeof d.text==='string'&&d.text.trim().length>0&&d.text.length<=20000,'invalid text');
 }
 return true;
}
const canon=s=>tokens(s).map(t=>t.word).join(' ');
function shingles(s){const a=s.split(' '),out=new Set();for(let i=0;i+2<a.length;i++)out.add(a.slice(i,i+3).join(' '));return out}
function similarity(a,b){const x=shingles(a),y=shingles(b);if(!x.size||!y.size)return 0;let n=0;for(const z of x)if(y.has(z))n++;return n/(x.size+y.size-n)}
function dedup(documents){
 const used=[],seen=new Map(),near=[],duplicates=[];
 for(const d of [...documents].sort((a,b)=>cmp(a.id,b.id))){
  const key=canon(d.text);need(key.length>0,'empty normalized document');
  const hits=seen.get(key)||[];
  // Exact cross-exam copies, even across roles, block pilot until canonical assignment is reviewed.
  need(!hits.some(x=>x.examGroup!==d.examGroup),'cross-exam exact duplicate');
  const same=hits.find(x=>x.role===d.role&&x.part===d.part);
  if(same){duplicates.push({kept:same.id,excluded:d.id});continue}
  // Same exam/different roles or parts retain separate role occurrences, flag ambiguity.
  if(hits.length)near.push({a:hits[0].id,b:d.id,kind:'cross-role exact'});
  for(const x of used)if(x.examGroup!==d.examGroup&&key!==x.key&&similarity(key,x.key)>=0.85)near.push({a:x.id,b:d.id,kind:'cross-exam near'});
  seen.set(key,[...hits,d]);used.push({...d,key});
 }
 need(!near.some(x=>x.kind==='cross-exam near'),'cross-exam near duplicate');
 return {documents:used,duplicates,near};
}
function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function split(groups,seed=990){
 const a=[...new Set(groups)].sort(cmp);need(a.length>=6,'insufficient groups');const rand=rng(seed);
 for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 const hold=Math.max(1,Math.floor(a.length/4));return {train:a.slice(0,a.length-hold*2).sort(cmp),validation:a.slice(a.length-hold*2,a.length-hold).sort(cmp),test:a.slice(-hold).sort(cmp),seed};
}
function stats(docs,groups,policy='all_test'){
 need(['all_test','primary'].includes(policy),'policy');
 const eligible=docs.filter(d=>groups.includes(d.examGroup)&&!excluded.has(d.role)&&(policy!=='primary'||['script','passage'].includes(d.role)));
 const totalByGroup=new Map(groups.map(g=>[g,0])), role=new Map(),part=new Map(),section=new Map(),kind=new Map(),rows=new Map(),pair=new Map(),left=new Map(),right=new Map();let total=0,content=0,pairN=0,unknownPos=0,senseAbstain=0;
 for(const d of eligible){
  const ts=analyze(d.text);const observed=new Set();
  for(let i=0;i<ts.length;i++){
   const t=ts[i];total++;count(totalByGroup,d.examGroup);count(role,d.role);count(part,String(d.part));count(section,d.section);count(kind,t.kind);
   if(t.kind!=='content')continue;
   content++;if(t.pos==='X')unknownPos++;if(t.abstained)senseAbstain++;
   let x=rows.get(t.lemma);if(!x){x={lemma:t.lemma,count:0,documentFrequency:0,exam:new Map(),sections:new Map(),parts:new Map(),roles:new Map(),pos:new Map(),sense:new Map()};rows.set(t.lemma,x)}
   x.count++;observed.add(t.lemma);count(x.exam,d.examGroup);count(x.sections,d.section);count(x.parts,String(d.part));count(x.roles,d.role);count(x.pos,t.pos);count(x.sense,t.sense||'unresolved');
   const u=ts[i+1];if(u?.kind==='content'&&u.sentence===t.sentence){const k=t.lemma+' '+u.lemma;count(pair,k);count(left,t.lemma);count(right,u.lemma);pairN++}
  }
  for(const k of observed)rows.get(k).documentFrequency++;
 }
 const out=[...rows.values()].map(x=>({...x,examFrequency:x.exam.size,perMillion:total?x.count*1e6/total:null,dp:total?0.5*groups.reduce((s,g)=>s+Math.abs((x.exam.get(g)||0)/x.count-(totalByGroup.get(g)||0)/total),0):null,exam:sorted(x.exam),sections:sorted(x.sections),parts:sorted(x.parts),roles:sorted(x.roles),pos:sorted(x.pos),sense:sorted(x.sense)})).sort((a,b)=>cmp(a.lemma,b.lemma));
 const collocations=[...pair].filter(([k,n])=>n>=2).map(([k,n])=>{const [a,b]=k.split(' ');return {pair:k,count:n,pmi:Math.log2(n*pairN/(left.get(a)*right.get(b)))}}).sort((a,b)=>b.count-a.count||cmp(a.pair,b.pair));
 return {policy,documents:eligible.length,groups:[...groups],total,content,unknownPos,senseAbstain,byGroup:sorted(totalByGroup),byRole:sorted(role),byPart:sorted(part),bySection:sorted(section),byKind:sorted(kind),rows:out,collocations,pairDenominator:pairN};
}
function ranking(s,method){
 need(['frequency','dispersion','balanced'].includes(method),'method');
 const score=x=>method==='frequency'?x.count:method==='dispersion'?x.count*(1-x.dp):Math.min(x.sections.LC||0,x.sections.RC||0);
 return [...s.rows].sort((a,b)=>score(b)-score(a)||b.examFrequency-a.examFrequency||b.count-a.count||cmp(a.lemma,b.lemma)).map(x=>x.lemma);
}
function coverage(rank,held,k){const selected=new Set(rank.slice(0,k)),n=held.rows.filter(x=>selected.has(x.lemma)).reduce((s,x)=>s+x.count,0);return {k,selected:selected.size,hits:n,allTokenCoverage:held.total?n/held.total:null,contentCoverage:held.content?n/held.content:null}}
function bootstrap(rank,docs,groups,draws=100,seed=991){
 const rand=rng(seed),sel=new Set(rank.slice(0,100)),per=groups.map(g=>{const s=stats(docs,[g]);return {n:s.rows.filter(x=>sel.has(x.lemma)).reduce((a,x)=>a+x.count,0),d:s.content}});
 const values=[];for(let i=0;i<draws;i++){let n=0,d=0;for(let j=0;j<groups.length;j++){const x=per[Math.floor(rand()*per.length)];n+=x.n;d+=x.d}if(d)values.push(n/d)}
 values.sort((a,b)=>a-b);return {groups:groups.length,draws,seed,lower:values[Math.floor((values.length-1)*.025)]??null,upper:values[Math.floor((values.length-1)*.975)]??null,warning:'tiny synthetic group resampling; not a TOEIC confidence interval'};
}
function audit(labels){
 let lemma=0,pos=0,covered=0,tp=0,fp=0,fn=0;const confusion={};let n=0;
 for(const c of labels.cases){const t=analyze(c.text).find(x=>x.word===c.token);need(t,'missing audit token');n++;if(t.lemma===c.lemma)lemma++;if(t.pos===c.pos)pos++;const k=c.pos+'->'+t.pos;confusion[k]=(confusion[k]||0)+1;
  if(c.sense!==null){if(t.sense===c.sense)tp++;else fn++}
  if(t.sense!==null){covered++;if(t.sense!==c.sense)fp++}
 }
 return {annotation:labels.annotation,n,lemmaCorrect:lemma,posCorrect:pos,confusion,sensePredicted:covered,senseTP:tp,senseFP:fp,senseFN:fn,sensePrecision:tp+fp?tp/(tp+fp):null,senseRecall:tp+fn?tp/(tp+fn):null};
}
function run(inventory,ledger,fixture,labels,base){
 validateRights(inventory,ledger,fixture);const d=dedup(fixture.documents),groups=split(fixture.examGroups);
 const all=stats(d.documents,fixture.examGroups),primary=stats(d.documents,fixture.examGroups,'primary'),train=stats(d.documents,groups.train),val=stats(d.documents,groups.validation),test=stats(d.documents,groups.test);
 const methods=['frequency','dispersion','balanced'].map(method=>{const rank=ranking(train,method);const top=new Set(rank.slice(0,10));const stability=groups.train.map(g=>{const alt=new Set(ranking(stats(d.documents,groups.train.filter(x=>x!==g)),method).slice(0,10));return {omitted:g,jaccard:[...top].filter(x=>alt.has(x)).length/new Set([...top,...alt]).size}});const primaryRank=ranking(stats(d.documents,groups.train,'primary'),method);return {method,rank,stability,primaryOnlyTest:coverage(primaryRank,stats(d.documents,groups.test,'primary'),10),validation:[10,100,500,1000,2000,4000].map(k=>coverage(rank,val,k)),test:[10,100,500,1000,2000,4000].map(k=>coverage(rank,test,k)),resampling:bootstrap(rank,d.documents,groups.test)}});
 const words=[...base.existingEntries.map(x=>({id:x.id,word:x.headword})),...base.newEntries.map(x=>({id:x.temporaryId,word:x.headword}))];need(words.length===500&&new Set(words.map(w=>w.id)).size===500,'catalog identity');
 const observed=new Set(all.rows.map(x=>x.lemma));const comparison=words.map(w=>({...w,syntheticObserved:observed.has(w.word.toLowerCase()),actualObserved:null,actualFrequency:null,actualRank:null,disposition:'retain_pending_real_evidence',releaseReady:false}));
 return {version:VERSION,materialClass:'synthetic',actual:{verifiedExamUnits:0,acquiredExamUnits:0,processedExamUnits:0,tokens:0,frequency:null,rank:null,coverage:null},manifest:{inputDocuments:fixture.documents.length,canonicalDocuments:d.documents.length,duplicateCount:d.duplicates.length,nearFlags:d.near.length,completeExams:0,syntheticGroups:fixture.examGroups.length,seed:groups.seed},split:groups,all,primary,train:{total:train.total,content:train.content,unique:train.rows.length},validation:{total:val.total,content:val.content},test:{total:test.total,content:test.content},methods,audit:audit(labels),sensePosHoldout:null,sensePosHoldoutReason:'no independent sense/POS annotations of all held-out tokens; targeted AI audit only',comparison,releaseReady:false};
}
module.exports={VERSION,validateRights,tokens,analyze,dedup,split,stats,ranking,coverage,bootstrap,audit,run};
