import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validateAlphaFixture,ALPHA_PARTITION,ALPHA_FIXTURE_SHA256} from './validate-fixture.mjs';
const read=n=>readFileSync(new URL(n,import.meta.url));
const raw=read('fixture.json'),manifest=JSON.parse(read('provenance.json'));
const root=process.env.ALPHA01_PIN_ROOT;assert(root,'source pin root required');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const opts={mode:'synthetic-test',partition:ALPHA_PARTITION};
const fixture=validateAlphaFixture(raw,opts);
const importSource=path=>import(pathToFileURL(resolve(root,path)).href);
test('exact bytes and seven pinned source files; unchanged original records and one existing sibling',async()=>{
 assert.equal(manifest.sourceCommit,'4c747a4f4ac1230ece2a578ba5a9ca2b32f57ca3');assert.equal(Object.keys(manifest.sourcePins).length,7);
 for(const [p,h] of Object.entries(manifest.sourcePins))assert.equal(blob(readFileSync(resolve(root,p))),h,p);
 assert.equal(blob(raw),manifest.package.gitBlob);assert.equal(sha(raw),manifest.package.sha256);assert.equal(sha(raw),ALPHA_FIXTURE_SHA256);assert.equal(raw.length,manifest.package.byteLength);
 assert.equal(raw.at(-1),10);assert(!raw.includes(13));assert.equal(fixture.records.length,13);
 const {FIXTURES,assertPackage}=await importSource('wor12d/arch-01/src/core-loop/content.mjs');
 const {genesisCards}=await importSource('wor12d/arch-01/src/arch05-revision/contract.mjs');
 const {encodeContent,decodeContent}=await importSource('wor12d/learning/revision-manifest.mjs');
 const {buildCatalog}=await importSource('wor12d/core/domain.mjs');
 assert.deepEqual(fixture.records.slice(0,12),FIXTURES);assertPackage('synthetic-test',fixture.records.slice(0,12));
 const descriptors=fixture.records.map(({prompt,answer,status,...card})=>card);
 assert.equal(buildCatalog(descriptors).size,13);
 const bytes=fixture.records.map(({prompt,answer,status,...card})=>encodeContent(card,{cue:prompt,answer,acceptedAnswers:[answer],displayNote:''}));
 assert.deepEqual(bytes,genesisCards());
 for(const b of bytes)assert.equal(decodeContent(b).mode,'synthetic-test');
 assert.deepEqual(manifest.counts,{records:13,lexemes:12,senses:12,recognition:12,production:1,newLexicalContent:0,releaseEligible:0});
});
test('provenance and frozen research HOLD; package has no research record or release ID',()=>{
 assert.equal(manifest.records.length,13);for(const [i,c] of fixture.records.entries()){
 const p=manifest.records[i];assert.equal(p.cardId,c.cardId);assert.equal(p.senseId,c.senseId);assert.equal(p.lexemeId,c.lexemeId);assert.equal(p.contentRevision,c.contentRevision);assert.equal(p.sourceBlob,manifest.sourcePins[p.sourcePath]);assert.equal(p.status,'SYNTHETIC_TEST');assert.equal(p.commercialRights,'HOLD');assert.equal(p.independentHuman,'NOT_RUN');assert.equal(p.productionId,false);assert.match(c.cardId,/^crd_0{12}[0-9a-f]{4}$/);
 }
 for(const [n,h] of Object.entries(manifest.researchExclusion.sourcePins))assert.equal(blob(readFileSync(new URL('../'+n,import.meta.url))),h,n);
 const research=JSON.parse(readFileSync(new URL('../pilot-revision-v3.json',import.meta.url)));
 assert.equal(research.rows.length,13);assert(research.rows.every(x=>x.status==='HOLD'&&x.rights==='HOLD'&&x.permanentIds===null));
 const final=JSON.parse(readFileSync(new URL('../specialist-quote-final.json',import.meta.url)));
 assert.equal(final.summary.languageHold,117);assert.equal(final.summary.rightsHold,117);assert.equal(final.summary.releaseEligible,0);
 assert.equal(manifest.researchExclusion.importedRows,0);assert.equal(manifest.researchExclusion.releaseEligible,0);assert.equal(manifest.integration.freshPartitionRequired,true);assert.equal(manifest.integration.allowMigration,false);
 assert(!raw.toString('utf8').includes('draft-legacy-'));assert(!raw.toString('utf8').includes('draft-new-'));
});
for(const mode of ['release','production','development',undefined])test('reject non-synthetic mode '+String(mode),()=>assert.throws(()=>validateAlphaFixture(raw,{...opts,mode}),/release-packaging-HOLD/));
test('reject missing or old partition',()=>{for(const partition of [undefined,'vocab990','arch05','alpha01'])assert.throws(()=>validateAlphaFixture(raw,{...opts,partition}),/alpha-partition-required/)});
for(const [name,change] of [
 ['altered cue',x=>x.records[0].prompt='wrong'],
 ['HOLD research injected',x=>x.records.push({status:'HOLD',headword:'confirm'})],
 ['fake release clearance',x=>x.releaseEligible=true],
 ['fake human review',x=>x.independentHuman='PASS'],
 ['reassigned synthetic identity',x=>x.records[0].cardId='crd_0000000000000999'],
 ['missing sibling',x=>x.records.pop()]
])test('reject '+name,()=>{const x=JSON.parse(raw);change(x);assert.throws(()=>validateAlphaFixture(Buffer.from(JSON.stringify(x,null,2)+'\n'),opts),/alpha-fixture-digest/)});
test('reject byte changes even with equivalent JSON',()=>{for(const b of [Buffer.from(JSON.stringify(fixture)),Buffer.concat([Buffer.from([239,187,191]),raw]),Buffer.from(raw.toString().replace(/\n/g,'\r\n'))])assert.throws(()=>validateAlphaFixture(b,opts),/alpha-fixture-digest/)});
