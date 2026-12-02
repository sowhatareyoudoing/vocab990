'use strict';
// Portable core: no Node dependencies. The same function is exercised by Node and remote-object tests.
const pins=['b1f3f5904f9655f8299f69a2f3e6c3f6f717267e','39cee900db0ef1abe55fe334178cbd9ebe706a5f','1f63c511a1307174ff8d2eb2d6e51642879d5ef5','c8199c3d151bf585b34a7ebd3b5bf314629dd5f9','8117d35611553c8792e085f08806c6d0fbcae4e6','b2f3ccea901e8879896c66cb55fea87f99f78d75','0eace26402aa117bcb5a834e4e02d831ba9a7c4d'];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const str=v=>typeof v==='string'&&v.trim().length>0;
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,norm(v[k])])):v;
const equal=(a,b)=>JSON.stringify(norm(a))===JSON.stringify(norm(b));
const unique=(a,key)=>{const m=new Map();for(const r of a){const k=key(r);need(str(k)&&!m.has(k),'duplicate key');m.set(k,r)}return m};
const csv=o=>[["id","word","senseId","pos","baselineMeaningKo","gradeProposal","contextCount","ipaCandidate","releaseReady"],...o.records.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.senseId,s.pos,s.baselineMeaningKo,s.gradeProposal,s.contextRefs.length,r.pronunciation.ipaCandidate,s.releaseReady]))].map(a=>a.map(v=>{const s=String(v??'');need(!/^[=+@\-\t\r\n]/.test(s),'unsafe CSV');return '"'+s.replace(/"/g,'""')+'"'}).join(',')).join('\n')+'\n';
function validate(a){
 need(equal(a.blobs,pins),'frozen input blobs');
 const {base,priors,follow,storedCsv}=a;
 need(priors.length===6,'prior ledger count');
 need(follow.format==='VOCAB990_ADR014_DIRECT_FOLLOWUP_V057'&&follow.version==='qc500-v0.5.7','version');
 need(follow.baselineBlob===pins[0]&&follow.previousFollowupBlob===pins[6],'previous ledger');
 const all=priors.flatMap(o=>o.records),words=unique(all,r=>r.id),seen=unique(all.flatMap(r=>r.senses),s=>s.senseId??s.id);
 need(words.size===59&&seen.size===76,'previous coverage');
 const originals=unique(base.existingEntries,r=>r.id);
 need(follow.records.length===5,'batch count');unique(follow.records,r=>r.id);
 const grades={D:0,W1:0,W2:0};let contextsCount=0;const groups=new Set();
 const source=s=>need(s.access==='body'&&/^https:\/\//.test(s.url)&&str(s.publisher)&&str(s.locator)&&str(s.scope)&&str(s.rights)&&/^\d{4}-\d{2}-\d{2}$/.test(s.accessed),'source metadata');
 for(const r of follow.records){
  need(!words.has(r.id),'previous word overlap');const x=originals.get(r.id);need(x&&x.headword===r.word,'word identity');words.set(r.id,r);
  need(r.qc==='review-needed'&&r.releaseReady===false&&r.humanReviewed===false&&r.permanentIdAllocated===false,'HOLD flags');
  need(!Object.hasOwn(r,'proposedGrade'),'word-level grade');
  need(r.pronunciation.status.includes('not approved')&&/^\/[^/]+\/$/.test(r.pronunciation.ipaCandidate),'IPA candidate');if(r.pronunciation.variantCandidate!==null)need(/^\/[^/]+\/$/.test(r.pronunciation.variantCandidate),'IPA variant');
  need(r.sources.length===2,'source count');unique(r.sources,s=>s.publisher);unique(r.sources,s=>s.url);r.sources.forEach(source);
  const ctx=unique(r.contexts,c=>c.documentGroup);unique(r.contexts,c=>c.url);r.contexts.forEach(source);contextsCount+=ctx.size;for(const k of ctx.keys())groups.add(k);
  const refs=new Set();need(r.senses.length===x.senses.length,'sense count');const orig=unique(x.senses,s=>s.id);
  for(const s of r.senses){
   need(!seen.has(s.senseId),'previous sense overlap');seen.set(s.senseId,s);const old=orig.get(s.senseId);
   need(old&&s.pos===old.pos&&s.baselineMeaningKo===old.meaningKo,'sense identity');
   need(s.priorGrade===old.toeic.grade,'prior grade');
   need(equal(s.reviewedOriginalFields,{collocations:old.collocations,examples:old.examples}),'original fields');
   need(s.releaseReady===false&&str(s.fieldReviewNote)&&str(s.sourceComparison),'sense review');
   need(s.proposedMeaningKo===null||str(s.proposedMeaningKo),'meaning proposal');
   if(s.proposedFieldPatch!==null){need(typeof s.proposedFieldPatch==='object'&&!Array.isArray(s.proposedFieldPatch),'patch shape');for(const [k,v] of Object.entries(s.proposedFieldPatch))need(['meaningKo','collocationEn','collocationKo','exampleKo','separateSenseProposal'].includes(k)&&str(v),'patch whitelist')}
   need(Array.isArray(s.contextRefs)&&s.contextRefs.length<=2&&new Set(s.contextRefs).size===s.contextRefs.length,'context count');for(const k of s.contextRefs){need(ctx.has(k),'unknown context');refs.add(k)}
   const g=s.contextRefs.length===2?'W2':s.contextRefs.length===1?'W1':'D';need(s.gradeProposal===g,'grade scope');if(g==='W2')need(new Set(s.contextRefs.map(k=>ctx.get(k).publisher)).size===2,'W2 publisher');
   grades[g]++;
  }
  need(refs.size===ctx.size,'unused context');
 }
 need(words.size===64&&seen.size===81,'cumulative coverage');
 need([...words.keys()].filter(k=>originals.has(k)).length===41,'first100 coverage');
 need(Array.from({length:24},(_,i)=>'v'+String(i+1).padStart(6,'0')).every(id=>words.has(id)),'legacy24 coverage');
 need(equal(grades,{D:0,W1:2,W2:3})&&contextsCount===8&&groups.size===8,'batch metrics');
 need(csv(follow)===storedCsv,'CSV parity');
 return {words:64,senses:81,first100:41,legacy24:24,grades,contexts:8,uniqueDocumentGroups:8,releaseReady:0};
}
function inputs(){
 const fs=require('node:fs'),path=require('node:path'),{blob}=require('./validate-qc-direct-v053.cjs');
 const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
 const raw=['catalog500.json',...['051','052','053','054','055','056'].map(v=>'qc-direct-followup-v'+v+'.json')].map(read);
 return {blobs:raw.map(blob),base:JSON.parse(raw[0]),priors:raw.slice(1).map(JSON.parse),follow:JSON.parse(read('qc-direct-followup-v057.json')),storedCsv:read('qc-direct-followup-v057.csv')};
}
module.exports={validate,inputs,csv};
if(require.main===module){if(process.argv.includes('--release')){console.error('release gate remains locked');process.exitCode=1}else{require('./validate-qc-direct-v056.cjs').validate(require('./validate-qc-direct-v056.cjs').inputs());console.log(JSON.stringify(validate(inputs())))}}
