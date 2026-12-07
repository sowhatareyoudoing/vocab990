'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {wire,verifyPinned}=require('../web-preview01/pipeline.cjs');
const {build,exportInternal,load}=require('./pipeline.cjs');
const {m,d}=load(),args=['authoring.json','id-registry.json','rights.json','ai-self-review.json'].map(n=>d[n]),[s,reg,r,v]=args;
const clone=x=>structuredClone(x),read=n=>fs.readFileSync(path.resolve(__dirname,n)),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
test('exact source/rights/review/catalog bytes and deterministic production',()=>{const x=build(...args);a.deepEqual(x.catalog,d['catalog.json']);a.deepEqual(x.packets,d['review-packets.json']);a.equal(x.catalog.records.length,24);a.equal(x.packets.length,4);a.equal(new Set(x.packets.flatMap(p=>p.records.map(y=>y.senseId))).size,24);a.equal(x.catalog.records.reduce((n,y)=>n+Object.keys(y.fieldReview).length,0),144);a(x.catalog.records.every(y=>y.rights==='HOLD'&&y.releaseStatus==='HOLD'&&!y.activation&&Object.values(y.fieldReview).every(f=>f.rights==='HOLD'&&f.human==='NOT_RUN'&&f.automated==='STRUCTURAL_VALIDATION_ONLY')));a.deepEqual(exportInternal(...args,'internal-research'),read('catalog.json'));});
test('reuse exact PR59 and ADR028 and preserve all pinned prior files',()=>{for(const [p,h] of Object.entries(m.baselinePins))a.equal(blob(read(p)),h,p);a.equal(hash('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');const q=JSON.parse(read('../specialist-quote-final.json'));a.equal(q.summary.languageHold,117);a.equal(q.summary.rightsHold,117);a.equal(q.summary.releaseEligible,0);const old=JSON.parse(read('../pilot-revision-v3.json'));a(old.rows.every(y=>y.status==='HOLD'&&y.rights==='HOLD'&&y.permanentIds===null));});
test('legacy500 headwords, old synthetic fixture and research separation',()=>{const p=process.env.LEX03_OLD_CATALOG;a(p);const b=fs.readFileSync(p);a.equal(blob(b),m.legacy.blob);const c=JSON.parse(b),legacy=[...c.existingEntries,...c.newEntries];a.equal(legacy.length,500);const prior=[...legacy.map(x=>x.headword),...['../alpha01/fixture.json','../web-preview01/fixture.json'].flatMap(n=>JSON.parse(read(n)).records.map(x=>x.prompt)),...JSON.parse(read('../pilot-revision-v3.json')).rows.map(x=>x.headword)];const norm=x=>x.normalize('NFKC').toLowerCase().trim();const words=new Set(prior.map(norm));a(s.records.every(x=>!words.has(norm(x.headword))));const oldIds=['../alpha01/fixture.json','../web-preview01/fixture.json'].flatMap(n=>JSON.parse(read(n)).records);for(const k of ['lexemeId','senseId'])a(reg.records.every(x=>!oldIds.some(y=>y[k]===x[k])));});
test('balanced selected POS and absent unsupported fields',()=>{for(const pos of ['noun','verb','adjective','adverb'])a.equal(s.records.filter(x=>x.pos===pos).length,6);a(s.records.every(x=>x.pronunciation===null&&x.cefr===null&&x.frequency===null));});
test('reorder keeps exact canonical catalog and immutable reservations',()=>{const x=clone(args);x[0].records.reverse();x[1].records.reverse();x[3].records.reverse();a.deepEqual(build(...x),build(...args));});
for(const n of [1,6,7,12,24])test('bounded batch '+n+' from same reserved pool',()=>{const x=clone(args);x[0].records=x[0].records.slice(0,n);const y=build(...x);a.equal(y.catalog.records.length,n);a.equal(y.packets.length,Math.ceil(n/6));a.equal(new Set(y.packets.flatMap(p=>p.records.map(z=>z.senseId))).size,n);for(const c of y.catalog.records)a.deepEqual(c,d['catalog.json'].records.find(z=>z.senseId===c.senseId));});
for(const mode of ['release','production','synthetic-test','external-host',undefined])test('deny '+mode,()=>a.throws(()=>exportInternal(...args,mode),/release-host-activation-HOLD/));
for(const [name,mut] of [
 ['duplicate row',x=>x[0].records[1]=clone(x[0].records[0])],
 ['too many rows',x=>x[0].records.push(clone(x[0].records[0]))],
 ['empty batch',x=>x[0].records=[]],
 ['missing reservation',x=>x[1].records.pop()],
 ['duplicate sense ID',x=>x[1].records[1].senseId=x[1].records[0].senseId],
 ['old namespace',x=>x[1].records[0].lexemeId='lex_0000000000000001'],
 ['rebound headword',x=>x[1].records[0].headword='wrong'],
 ['activation',x=>x[1].records[0].activation=true],
 ['stale example review',x=>x[0].records[0].exampleEn='A new example.'],
 ['stale translation review',x=>x[0].records[0].exampleKo='다른 번역이다.'],
 ['fake review field',x=>x[3].records[0].fields.pos.status='PASS'],
 ['fake independent AI',x=>x[3].independentAI='PASS'],
 ['fake human review',x=>x[3].human='PASS'],
 ['unknown source',x=>x[0].authoring.externalInputs.push('dictionary')],
 ['false rights clearance',x=>x[2].legalPermissions.appDistribution='ALLOW'],
 ['false host clearance',x=>x[2].projectApproval.externalHosting='APPROVED'],
 ['fabricated IPA',x=>x[0].records[0].pronunciation='/x/'],
 ['fabricated CEFR',x=>x[0].records[0].cefr='A1'],
 ['fabricated frequency',x=>x[0].records[0].frequency=100]
])test('reject '+name,()=>{const x=clone(args);mut(x);a.throws(()=>build(...x));});
test('exact file pin rejects semantically equivalent byte tampering',()=>{for(const [n,p] of Object.entries(m.files))a.throws(()=>verifyPinned(Buffer.concat([read(n),Buffer.from(' ')]),p),/exact-byte-pin/);});

test('reject swapped valid permanent reservations despite unique IDs',()=>{
 const x=clone(args),[a0,a1]=x[1].records;
 [a0.lexemeId,a1.lexemeId]=[a1.lexemeId,a0.lexemeId];
 [a0.senseId,a1.senseId]=[a1.senseId,a0.senseId];
 a.throws(()=>build(...x),/immutable-id-reservation/);
});
test('reject new valid-shaped unreserved ID',()=>{
 const x=clone(args);x[1].records[0].senseId='sen_a10300000000ffff';
 a.throws(()=>build(...x),/immutable-id-reservation/);
});
test('reject coordinated draft and self-review digest forgery',()=>{
 const x=clone(args);const row=x[0].records[0],review=x[3].records[0];
 row.exampleEn='A shelter stood nearby.';
 review.sourceRecordSha256=hash(canonical(row));
 review.fields.exampleEn.sha256=hash(canonical(row.exampleEn));
 a.throws(()=>build(...x),/pinned-review-evidence/);
});
test('reject altered rights narrative even with HOLD unchanged',()=>{
 const x=clone(args);x[2].origin='AI_ORIGINAL_AUTHORING_DECLARATION_NOT_INDEPENDENTLY_CERTIFIED';x[2].pronunciation.reason='unverified claim';
 a.throws(()=>build(...x),/pinned-rights/);
});
