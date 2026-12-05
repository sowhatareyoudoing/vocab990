import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const read=n=>readFileSync(new URL(n,import.meta.url)),p=JSON.parse(read('specialist-quote-final.json'));
const source=Object.fromEntries(Object.entries(p.sourcePins).map(([n,h])=>{const b=read(n);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,n);return[n,JSON.parse(b)]}));
const v=source['pilot-revision-v3.json'],repl=source['rights-first-replacements.json'],ref=source['reference-rights-v3.json'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const fields=['pos','meaningKo','ipa','stress','variants','grammar','collocations','examples','translation'];
const project=x=>({headword:x.headword,pos:x.pos,meaningKo:x.meaningKo,pronunciation:x.pronunciation,grammar:x.grammar,collocations:x.collocations,examples:x.examples});
const val=(x,k)=>k==='ipa'?{ipa:x.pronunciation.ipa,dialect:x.pronunciation.dialect,notation:x.pronunciation.notation??null}:k==='stress'?{ipa:x.pronunciation.ipa,dialect:x.pronunciation.dialect}:k==='variants'?x.pronunciation.variants:k==='examples'?x.examples.map(e=>e.en):k==='translation'?x.examples.map(e=>e.ko):x[k];
function check(p){
 assert.equal(p.scope,'FINAL_INTERNAL_QUOTE_SPEC_NOT_SENT');assert.equal(p.sourceCommit,'2715d546083a1c98d143e3073b02e1c347d18858');
 const raw=read('rights-first-replacements.json');assert.equal(p.replacementFile.gitBlob,'2994bfb35890b13187a245408d77d270e89b9de5');assert.equal(p.replacementFile.sha256,hash(raw));assert.equal(p.replacementFile.byteLength,raw.length);
 assert.equal(p.authorizedExternalTransfer,false);assert.equal(p.authorizedWorkOrder,false);assert.equal(p.actualQuote,null);assert.equal(p.actualSpendKRW,0);assert.equal(p.recipientStatus,'NOT_IDENTIFIED_OR_CONTACTED');
 assert.equal(p.rows.length,13);assert.deepEqual(p.rows.map(r=>r.slot),v.rows.map(x=>x.candidateSenseId));let changed=0,unchanged=0,priorPartialRetained=0,priorPartialNotInherited=0;
 for(const [i,row] of p.rows.entries()){const old=v.rows[i],alt=repl.rows.find(x=>x.replacesResearchSlot===row.slot),c=alt?alt.content:project(old),bytes=JSON.stringify(c)+'\n';assert.equal(row.selected,alt?alt.candidateKey:'FROZEN_V3');assert.equal(row.source.file,alt?'rights-first-replacements.json':'pilot-revision-v3.json');assert.equal(row.source.blob,p.sourcePins[row.source.file]);assert.equal(row.contentBytes,bytes);assert.equal(row.sha256,hash(bytes));assert.equal(row.byteLength,Buffer.byteLength(bytes));assert.equal(row.word,old.headword);
 assert.equal(row.status,'HOLD');assert.equal(row.rights,'HOLD');assert.equal(row.permanentIds,null);assert.equal(row.releaseEligible,false);assert.equal(row.activationAllowed,false);assert.deepEqual(Object.keys(row.fields).sort(),[...fields].sort());
 for(const k of fields){const f=row.fields[k],prior=ref.rows[i].fields[k],diff=JSON.stringify(val(old,k))!==JSON.stringify(val(c,k));assert.equal(f.changed,diff);assert.equal(f.previousStatus,'HOLD');assert.equal(f.previousReferenceCount,prior.refs.length);assert.equal(f.owner,['ipa','stress','variants'].includes(k)?'PHONETICS':'BILINGUAL');assert.equal(f.applicableReferenceCount,diff?0:prior.refs.length);assert.equal(f.previousEvidenceApplicability,diff?'HISTORICAL_ONLY_NO_INHERITANCE':prior.refs.length?'UNCHANGED_VALUE_LIMITED_REFERENCE_ONLY':'UNCHANGED_NO_QUALIFYING_REFERENCE');assert.equal(f.language,'HOLD');assert.equal(f.rights,'HOLD');assert.equal(f.independentHuman,'NOT_RUN');if(diff){changed++;assert.equal(f.requiredAction,'FRESH_FIELD_REVIEW');if(prior.refs.length)priorPartialNotInherited++}else{unchanged++;if(prior.refs.length)priorPartialRetained++}}
 }
 assert.deepEqual(p.summary,{slots:13,selectedAlternatives:2,fields:117,bilingual:78,phonetics:39,changed,unchanged,priorPartialRetained,priorPartialNotInherited,languageHold:117,rightsHold:117,releaseEligible:0});assert.equal(changed,10);assert.equal(unchanged,107);
 assert.deepEqual(p.tasks.map(t=>[t.id,t.fieldOpportunities]),[['BILINGUAL',78],['PHONETICS',39]]);assert.deepEqual(p.tasks.flatMap(t=>t.fields).sort(),[...fields].sort());assert(p.reviewRequirements.rightsConditions.some(x=>x.includes('commercial apps')&&x.includes('modify')&&x.includes('redistribute')));
}
test('exact candidate file and 13 selected content byte hashes; field evidence and quote gate',()=>check(p));
for(const [name,mut] of [
 ['wrong original file digest',x=>x.replacementFile.sha256='0'.repeat(64)],
 ['extra slot',x=>x.rows.push(structuredClone(x.rows[0]))],
 ['obsolete choice',x=>x.rows[2].selected='FROZEN_V3'],
 ['content byte alteration',x=>x.rows[2].contentBytes+=' '],
 ['wrong row hash',x=>x.rows[4].sha256='0'.repeat(64)],
 ['changed field inherited evidence',x=>x.rows[2].fields.grammar.applicableReferenceCount=1],
 ['changed IPA metadata hidden',x=>x.rows[4].fields.ipa.changed=false],
 ['fake human pass',x=>x.rows[4].fields.examples.independentHuman='PASS'],
 ['false rights clearance',x=>x.rows[2].fields.translation.rights='PASS'],
 ['actual outreach authorization',x=>x.authorizedExternalTransfer=true],
 ['invented quote',x=>x.actualQuote=100],
 ['wrong field owner',x=>x.rows[0].fields.ipa.owner='BILINGUAL'],
 ['missing correction rights',x=>x.reviewRequirements.rightsConditions=[]]
])test(name,()=>{const x=structuredClone(p);mut(x);assert.throws(()=>check(x))});
