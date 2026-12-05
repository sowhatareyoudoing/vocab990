import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)));
const p=read('rights-first-replacements.json'),q=read('rights-first-quote-packet.json');
const data=Object.fromEntries(Object.entries(p.baseline.pins).map(([n,h])=>{const b=readFileSync(new URL(n,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,n);return[n,JSON.parse(b)]}));
const baseline=['pilot-drafts.json','pilot-revision-v2.json','pilot-revision-v3.json'].map(n=>data[n].rows);
const keys=['pos','meaningKo','ipa','stress','variants','grammar','collocations','examples','translation'].sort();
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
const prose=x=>[...x.examples.flatMap(e=>[e.en,e.ko]),...x.collocations.flatMap(c=>[c.en,c.ko]),...(x.grammar.noteKo?[x.grammar.noteKo]:[])];
const prior=new Set(baseline.flatMap(rows=>rows.flatMap(prose)).map(norm));
function verify(p,q){
 assert.equal(p.scope,'LEX03_RIGHTS_FIRST_REPLACEMENT_FEASIBILITY_ONLY');assert.equal(p.baseline.blob,'41c9b4ccacb32f2f0ed8459e0302129ba4dcc31c');assert.equal(p.generation.cleanRoom,'NOT_ESTABLISHED_PRIOR_CONTEXT_EXPOSED');assert.equal(p.generation.originality,'NOT_CERTIFIED');assert.equal(p.generation.terms.legalClearance,'HOLD');assert.equal(p.generation.incrementalSpendKRW,0);
 assert.equal(p.rows.length,2);assert.equal(new Set(p.rows.map(x=>x.replacesResearchSlot)).size,2);assert.deepEqual(p.rows.map(x=>x.selectionRoute).sort(),['B0_UNCLEARED','RELAYED_AI_TRANSLATION_UNCLEARED']);
 for(const x of p.rows){const old=baseline[2].find(a=>a.candidateSenseId===x.replacesResearchSlot);assert(old);assert.equal(old.status,'HOLD');assert.equal(old.origin,'LEGACY_B0');const lin=data['output-lineage-v3.json'].rows.find(a=>a.id===x.replacesResearchSlot);assert.deepEqual(x.priorLatestOrigins,Object.fromEntries(Object.entries(lin.fields).map(([k,f])=>[k,f.latestOrigin])));assert.equal(x.selectionRoute==='RELAYED_AI_TRANSLATION_UNCLEARED',lin.fields.translation.latestOrigin==='RELAYED_AI_REVISION');
 const c=x.content;for(const k of ['headword','pos','meaningKo'])assert.equal(c[k],old[k]);assert.equal(c.pronunciation.ipa,old.pronunciation.ipa);assert.equal(c.pronunciation.dialect,'en-US');assert.equal(c.pronunciation.variants,null);assert.equal(c.examples.length,1);assert.equal(c.collocations.length,1);assert(prose(c).every(t=>typeof t==='string'&&t.trim()&&!prior.has(norm(t))));
 assert.deepEqual(Object.keys(x.fieldDispositions).sort(),keys);for(const f of Object.values(x.fieldDispositions)){assert.equal(f.linguistic,'HOLD');assert.equal(f.commercial,'HOLD');assert.equal(f.independentHuman,'NOT_RUN')}
 assert.equal(x.status,'HOLD');assert.equal(x.rights,'HOLD');assert.equal(x.permanentIds,null);assert.equal(x.releaseEligible,false);assert.equal(x.activationAllowed,false);assert.equal(x.comparison.recallCompatibility,'UNCERTAIN_HOLD');assert.equal(x.comparison.semanticEquivalence,'HOLD_NOT_CERTIFIED');
 }
 assert.deepEqual(p.summary,{slots:2,fieldDispositions:18,languageHold:18,rightsHold:18,releaseEligible:0,productionIds:0});
 assert.equal(q.scope,'INTERNAL_QUOTE_PACKET_NOT_SENT');assert.equal(q.baselineBlob,p.baseline.blob);assert.equal(q.recipientStatus,'NOT_IDENTIFIED_OR_CONTACTED');assert.equal(q.actualQuote,null);assert.equal(q.actualSpendKRW,0);
 assert.deepEqual(q.tasks.map(t=>t.fieldOpportunities),[78,39]);assert.deepEqual(q.tasks.flatMap(t=>t.fields).sort(),keys);assert.equal(q.fieldPlan.length,13);assert.deepEqual(q.fieldPlan.map(x=>x.slot),baseline[2].map(x=>x.candidateSenseId));for(const x of q.fieldPlan){assert.deepEqual(Object.keys(x.fields).sort(),keys);assert(Object.values(x.fields).every(f=>f.final==='HOLD'))}
}
test('two research-only candidates; pinned baselines, exact expression nonreuse and quote partition',()=>verify(p,q));
for(const [name,mut] of [
 ['third slot',x=>x[0].rows.push(structuredClone(x[0].rows[0]))],
 ['duplicate slot',x=>x[0].rows[1].replacesResearchSlot=x[0].rows[0].replacesResearchSlot],
 ['reuse disputed translation',x=>x[0].rows[1].content.examples[0].ko=baseline[2][2].examples[0].ko],
 ['reuse old example',x=>x[0].rows[0].content.examples[0].en=baseline[2][4].examples[0].en],
 ['false clean room',x=>x[0].generation.cleanRoom='CERTIFIED'],
 ['false release rights',x=>x[0].rows[0].fieldDispositions.examples.commercial='PASS'],
 ['unapproved permanent ID',x=>x[0].rows[0].permanentIds={}],
 ['actual activation',x=>x[0].rows[0].activationAllowed=true],
 ['changed recall meaning',x=>x[0].rows[0].content.meaningKo='다른 뜻'],
 ['invented independent human',x=>x[0].rows[0].fieldDispositions.grammar.independentHuman='PASS'],
 ['invented actual quote',x=>x[1].actualQuote=100],
 ['expanded review slots',x=>x[1].fieldPlan.push(structuredClone(x[1].fieldPlan[0]))]
])test(name,()=>{const x=structuredClone([p,q]);mut(x);assert.throws(()=>verify(...x))});
