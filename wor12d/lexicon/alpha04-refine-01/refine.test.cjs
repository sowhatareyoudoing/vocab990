'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {wire,verifyPinned}=require('../web-preview01/pipeline.cjs');
const {refine,verifyPlan,exportRuntime}=require('./refine.cjs');
const read=n=>fs.readFileSync(path.resolve(__dirname,n)),j=n=>JSON.parse(read(n)),cp=x=>structuredClone(x);
const m=j('manifest.json'),d=j('delta.json'),review=read('qa05-review.txt'),old=j('../alpha03-pilot/catalog.json'),oldSrc=j('../alpha03-pilot/authoring.json'),reg=j('../alpha03-pilot/id-registry.json'),x=refine(d,review);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const field=(r,k)=>k==='exampleEn'?r.example.en:k==='exampleKo'?r.example.ko:r[k];
const F=['headword','pos','senseScopeKo','meaningKo','exampleEn','exampleKo'];
test('exact prior artifacts, review bytes and reproducible successor',()=>{
 for(const [n,h] of Object.entries(m.priorBlobs))a.equal(blob(read('../alpha03-pilot/'+n)),h);
 for(const [n,p] of Object.entries(m.files)){const b=read(n);a.equal(hash(b),p.sha256);a.equal(b.length,p.bytes);if(n!=='qa05-review.txt')verifyPinned(b,p);}
 for(const [n,k] of Object.entries({'authoring-v2.json':'authoring','catalog.json':'catalog','review-history.json':'ledger','review-packets.json':'packets','sense-card-plan.json':'mapping'}))a.deepEqual(wire(x[k]),read(n));
 a.equal(hash(review),d.reviewBodySha256);
});
test('exact three learning field edits; every other field and 21 full rows identical',()=>{
 const changes=[];
 for(const row of x.catalog.records){const prev=old.records.find(r=>r.senseId===row.senseId);
  for(const k of F)if(field(prev,k)!==field(row,k))changes.push([row.headword,k,field(prev,k),field(row,k)]);
  const changed=d.edits.find(e=>e.key===row.source.locator);
  if(!changed)a.deepEqual(row,prev);else{a.equal(row.contentRevision,2);for(const k of F.filter(k=>k!==changed.field))a.deepEqual(row.fieldReview[k],prev.fieldReview[k]);}
 }
 a.deepEqual(changes.sort(),d.edits.map(e=>[e.key.split('.')[0],e.field,e.before,e.after]).sort());a.equal(changes.length,3);
 a.equal(x.authoring.records.length,24);
 for(const row of x.authoring.records){const prev=oldSrc.records.find(y=>y.key===row.key),e=d.edits.find(y=>y.key===row.key);a.deepEqual(row,e?{...prev,[e.field]:e.after}:prev);}
});
test('all48 identity reservations unchanged, lexical draft revision separate',()=>{
 a.equal(reg.records.length,24);a.equal(new Set(reg.records.map(y=>y.lexemeId)).size,24);a.equal(new Set(reg.records.map(y=>y.senseId)).size,24);
 for(const row of x.catalog.records){const i=reg.records.find(y=>y.key===row.source.locator);a.equal(row.lexemeId,i.lexemeId);a.equal(row.senseId,i.senseId);a.equal(row.identityStatus,i.status);}
 a.equal(x.catalog.records.filter(y=>y.contentRevision===2).length,3);
 a(x.mapping.records.every(y=>y.cardId===null&&y.cardContentRevision===null&&y.acceptedAnswers===null&&y.activation===false));
});
test('review lineage and new hashes; no inherited approval on changed value or changed context',()=>{
 const counts={};for(const r of x.ledger.fields)for(const f of Object.values(r.fields)){counts[f.currentEvidence]=(counts[f.currentEvidence]||0)+1;a.equal(f.rights,'HOLD');a.equal(f.human,'NOT_RUN');}
 a.deepEqual(counts,{UNCHANGED_ROW_PRIOR_REVIEW_RETAINED:126,UNCHANGED_VALUE_PRIOR_CONTEXT_RECHECK_PENDING:15,NOT_RUN_CHANGED_VALUE:3});
 for(const y of x.ledger.changes){a.equal(y.beforeValueSha256,hash(canonical(y.before)));a.equal(y.afterValueSha256,hash(canonical(y.after)));a.equal(y.newFieldReview.ai,'EDITOR_REVISED_PENDING_05_RECHECK');a.notEqual(y.beforeRecordSha256,y.afterRecordSha256);}
 a.equal(x.packets.length,4);a.equal(new Set(x.packets.flatMap(p=>p.records.map(y=>y.senseId))).size,24);
});
test('release rights and unsupported enrichment unchanged',()=>{
 a.equal(x.catalog.releaseEligible,false);a.equal(x.catalog.externalHosting,'HOLD');a.equal(x.catalog.independentHuman,'NOT_RUN');
 a(x.catalog.records.every(y=>y.rights==='HOLD'&&y.releaseStatus==='HOLD'&&!y.activation&&y.pronunciation===null&&y.cefr===null&&y.frequency===null&&Object.values(y.fieldReview).every(f=>f.rights==='HOLD'&&f.human==='NOT_RUN')));
 const q=j('../specialist-quote-final.json');a.equal(q.summary.releaseEligible,0);a.equal(q.summary.languageHold,117);a.equal(q.summary.rightsHold,117);
});
for(const [name,change] of [
 ['unapproved field',z=>z.edits[0].field='headword'],['extra edit',z=>z.edits.push(cp(z.edits[0]))],['stale before',z=>z.edits[0].before='다른 뜻'],['unapproved alternative',z=>z.edits[0].after='다른 뜻'],['wrong prior',z=>z.baseCommit='0'.repeat(40)],['fake QA',z=>z.reviewUrl='https://example.invalid']
])test('reject '+name,()=>{const z=cp(d);change(z);a.throws(()=>refine(z,review),/exact-approved-edit-scope/);});
test('reject changed 05 review bytes',()=>a.throws(()=>refine(d,Buffer.concat([review,Buffer.from(' ')])),/review-source-pin/));
test('plan exact sense links, no payload or learning authority',()=>{
 a.equal(verifyPlan(x.mapping,x.catalog),true);a.equal(x.mapping.catalogSha256,hash(wire(x.catalog)));a.equal(x.mapping.cardCount,0);a.equal(x.mapping.records.length,24);a.equal(new Set(x.mapping.records.map(y=>y.senseId+':'+y.promptKind)).size,24);
 for(const p of x.mapping.records){const row=x.catalog.records.find(y=>y.senseId===p.senseId);a.equal(p.lexemeId,row.lexemeId);a.equal(p.lexicalDraftRevision,row.contentRevision);for(const k of F)a.equal(p.fieldPins[k],row.fieldReview[k].valueSha256);a.equal(p.eligibility,'HOLD');}
});
for(const [name,mut] of [['wrong sense',p=>p.records[0].senseId=p.records[1].senseId],['allocated card',p=>p.records[0].cardId='crd_a103000000000001'],['accepted answers',p=>p.records[0].acceptedAnswers=['x']],['false eligibility',p=>p.records[0].eligibility='PASS'],['activation',p=>p.activation=true],['fake revision',p=>p.records[0].cardContentRevision=1],['wrong content hash',p=>p.catalogSha256='0'.repeat(64)]])test('reject plan '+name,()=>{const p=cp(x.mapping);mut(p);a.throws(()=>verifyPlan(p,x.catalog),/plan-pin/);});
test('reject modified catalog even with plan unchanged',()=>{const c=cp(x.catalog);c.records[0].activation=true;a.throws(()=>verifyPlan(x.mapping,c),/catalog-pin/);});
for(const mode of ['synthetic-test','internal-research','production','release','external-host',undefined])test('runtime export blocked '+mode,()=>a.throws(()=>exportRuntime(x.mapping,x.catalog,mode),/runtime-activation-HOLD/));
test('actual pinned domain: multiple senses and task uniqueness with unrelated synthetic descriptors only',async()=>{
 const root=process.env.REFINE_ENGINE_ROOT;a(root);
 const p=path.join(root,'wor12d/core/domain.mjs'),f=path.join(root,'wor12d/arch-01/src/core-loop/content.mjs');
 a.equal(blob(fs.readFileSync(p)),m.engine.domainBlob);a.equal(blob(fs.readFileSync(f)),m.engine.coreContentBlob);
 const {buildCatalog,validateRecall}=await import(pathToFileURL(p).href),{assertPackage,FIXTURES}=await import(pathToFileURL(f).href);
 const mk=(sense,card,promptKind='recognition')=>({lexemeId:'lex_0000000000007000',senseId:'sen_'+sense,cardId:'crd_'+card,promptKind,contentRevision:1});
 const d1=mk('0000000000007001','0000000000007001'),d2=mk('0000000000007002','0000000000007002'),d3=mk('0000000000007001','0000000000007003','production');
 const cat=buildCatalog([d1,d2,d3]);a.equal(cat.size,3);a.throws(()=>buildCatalog([d1,{...d1,cardId:'crd_0000000000007004'}]),/duplicate-task/);
 a.throws(()=>buildCatalog([d1,{...d3,lexemeId:'lex_0000000000007009'}]),/sense-lexeme-conflict/);
 a.throws(()=>buildCatalog(x.mapping.records),/card-shape/);
 a.throws(()=>validateRecall({eventId:'evt_0000000000007001',cardId:d1.cardId,contentRevision:2,occurredAtMs:0,grade:'good'},cat),/stale-content-revision/);
 a.equal(assertPackage('synthetic-test',FIXTURES),true);a.throws(()=>assertPackage('synthetic-test',x.mapping.records),/unapproved-content/);
 a.throws(()=>assertPackage('production',FIXTURES),/release-packaging-HOLD/);
});
