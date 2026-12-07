'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const {canonical,hash,replay}=require('./vendor/replay-genesis.cjs');
const {build,wire,exportCandidate,verifyPinned}=require('./pipeline.cjs');
const read=n=>fs.readFileSync(path.resolve(__dirname,n)),json=n=>JSON.parse(read(n));
const m=json('manifest.json'),s=json('authoring.json'),r=json('rights-proposal.json'),f=json('fixture.json');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const cp=x=>structuredClone(x);
test('exact ADR028 module reused and deterministic source/rights/fixture/field/packet hashes',()=>{
 a.equal(blob(read('vendor/replay-genesis.cjs')),m.adrReuse.exactModule.blob);
 a.equal(hash('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 for(const x of Object.values(m.files))verifyPinned(read(x.file),x);
 const x=build(s,r);a.deepEqual(x.fixture,f);a.deepEqual(x.rows,m.rows);a.deepEqual(x.packets,m.packets);
 a.deepEqual(exportCandidate(s,r,'internal-preview-candidate'),read('fixture.json'));
 a.equal(new Set(x.packets.flatMap(p=>p.fields.map(x=>x.cardId))).size,12);
 a.equal(x.packets.length,2);a(x.rows.every(x=>x.status==='HOLD'&&!x.releaseEligible&&Object.values(x.fields).every(v=>v.human==='NOT_RUN'&&v.status==='HOLD')));
 // Legacy replay is not generalized or bypassed.
 a.throws(()=>replay(read('authoring.json')),/unapproved genesis/);
});
test('actual shared domain accepts all new recognition IDs, old fixture IDs disjoint',async()=>{
 const root=process.env.PREVIEW_DOMAIN_ROOT;a(root);
 const p=path.resolve(root,'wor12d/core/domain.mjs');a.equal(blob(fs.readFileSync(p)),m.baseline.domainBlob);
 const {buildCatalog}=await import(pathToFileURL(p).href);
 const old=json('../alpha01/fixture.json');a.equal(blob(read('../alpha01/fixture.json')),m.baseline.oldFixtureBlob);
 const ds=f.records.map(({prompt,answer,status,...c})=>c);a.equal(buildCatalog(ds).size,12);
 for(const k of ['lexemeId','senseId','cardId'])a(f.records.every(x=>!old.records.some(y=>x[k]===y[k])));
 a(f.records.every(x=>x.promptKind==='recognition'&&x.contentRevision===1&&x.status==='SYNTHETIC_TEST'));
 a.equal(f.records.map(x=>x.prompt).join(','),'one,two,three,four,five,six,seven,eight,nine,ten,eleven,twelve');
 a.equal(f.records.map(x=>x.answer).join(','),'하나,둘,셋,넷,다섯,여섯,일곱,여덟,아홉,열,열하나,열둘');
});
test('old release research pinned, no real IDs and 117 fields remain HOLD',()=>{
 a.equal(blob(read('../specialist-quote-final.json')),m.baseline.researchQuoteBlob);a.equal(blob(read('../pilot-revision-v3.json')),m.baseline.researchV3Blob);
 const q=json('../specialist-quote-final.json'),v=json('../pilot-revision-v3.json');
 a.equal(q.summary.releaseEligible,0);a.equal(q.summary.languageHold,117);a.equal(q.summary.rightsHold,117);
 a(v.rows.every(x=>x.status==='HOLD'&&x.rights==='HOLD'&&x.permanentIds===null));
 a.equal(f.releaseEligible,false);a.equal(f.externalHosting,'HOLD');a.equal(f.commercialRights,'HOLD');
});
for(const mode of ['release','production','external-host','public-preview',undefined])test('deny '+mode,()=>a.throws(()=>exportCandidate(s,r,mode),/release-or-hosting-HOLD/));
for(const [name,mut] of [
 ['duplicate headword',x=>x[0].records[1].headword=x[0].records[0].headword],
 ['duplicate Korean',x=>x[0].records[1].meaningKo=x[0].records[0].meaningKo],
 ['unapproved extra entry',x=>x[0].records.push(cp(x[0].records[0]))],
 ['old data injection',x=>x[0].records[0].status='HOLD'],
 ['external corpus input',x=>x[0].authoring.externalInputs.push('unknown-corpus')],
 ['wrong source',x=>x[1].sourceKey='another'],
 ['false human review',x=>x[0].authoring.humanReview='PASS'],
 ['false legal clearance',x=>x[1].legalPermissions.appDistribution='ALLOW'],
 ['false host approval',x=>x[1].projectApproval.externalHostCopy='APPROVED'],
 ['false license grant',x=>x[1].license.status='EXECUTED'],
 ['false release',x=>x[1].releaseRights='PASS']
])test('reject '+name,()=>{const x=cp([s,r]);mut(x);a.throws(()=>build(...x))});
test('reject altered exact bytes even if syntactically valid',()=>{
 for(const n of ['source','rights','fixture']){const p=m.files[n],b=read(p.file);a.throws(()=>verifyPinned(Buffer.concat([b,Buffer.from(' ')]),p),/exact-byte-pin/);}
});
