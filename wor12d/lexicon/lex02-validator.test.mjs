import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateMappings,validateFrozen,validateEvidence,verifyEmptyReleaseDirectory} from './lex02-validator.mjs';
import {releaseProjection} from './draft-validator.mjs';
const pilot=readFileSync(new URL('./pilot-drafts.json',import.meta.url));
const b0=readFileSync(process.env.LEX02_B0);
const ledger=JSON.parse(readFileSync(new URL('./field-evidence.json',import.meta.url)));
const observation=JSON.parse(readFileSync(new URL('./cmu-observations.json',import.meta.url)));
const {batch,b0:source}=validateFrozen(pilot,b0);
const clone=structuredClone;
test('pinned bytes and exact legacy field mappings',()=>assert.deepEqual(validateMappings(batch,source),{lexemes:12,senses:13,releaseReady:0}));
test('117 field dispositions',()=>assert.deepEqual(validateEvidence(batch,ledger,observation),{fields:117,releaseReady:0}));
for(const [name,mutate,re] of [
 ['fake valid-looking source hash',x=>x.rows[0].provenance.blob='a'.repeat(40),/source-pin/],
 ['fake source ref',x=>x.rows[0].provenance.ref='b'.repeat(40),/source-pin/],
 ['fake source path',x=>x.rows[0].provenance.path='fake.json',/source-pin/],
 ['duplicate legacy slot',x=>x.rows[1].provenance=clone(x.rows[0].provenance),/duplicate-legacy-slot/],
 ['false source slot',x=>x.rows[0].provenance.slotId='v999999:s01',/source-identity/],
 ['altered source content',x=>x.rows[0].meaningKo='다른 뜻',/source-content/],
 ['rights bypass',x=>x.rows[0].rights='ALLOW',/hold-bypass/],
 ['omit a row',x=>x.rows.pop(),/fixed-count/],
 ['fake independent review',x=>x.rows[0].independentReview='PASS',/hold-bypass/]
]) test(name,()=>{const x=clone(batch);mutate(x);assert.throws(()=>validateMappings(x,source),re)});
test('tampered pilot bytes',()=>assert.throws(()=>validateFrozen(Buffer.concat([pilot,Buffer.from(' ')]),b0),/pilot-blob/));
test('tampered original source bytes',()=>assert.throws(()=>validateFrozen(pilot,Buffer.concat([b0,Buffer.from(' ')])),/b0-blob/));
for(const [name,mutate,re] of [
 ['fake field location',x=>x.rows[0].fields.ipa.locator='cmudict.dict:999',/field-evidence/],
 ['promote unverified field',x=>x.rows[0].fields.grammar.status='PASS',/field-evidence/],
 ['fake independent actor',x=>x.rows[0].fields.ipa.independent='PASS',/field-evidence/],
 ['alter source version',x=>x.source.version='other',/ledger-pin/],
 ['missing evidence row',x=>x.rows.pop(),/evidence-count/],
 ['omit field',x=>delete x.rows[0].fields.variants,/evidence-fields/],
 ['fake release status',x=>x.rows[0].status='RELEASE',/evidence-id-status/]
]) test(name,()=>{const x=clone(ledger);mutate(x);assert.throws(()=>validateEvidence(batch,x,observation),re)});
test('altered raw-source observation',()=>{const x=clone(observation);x.rows[0].lineNumbers=[999];assert.throws(()=>validateEvidence(batch,ledger,x),/observation-mismatch/)});
test('release export still disabled',()=>assert.throws(()=>releaseProjection(batch),/release disabled/));
function fixture(fn){const d=mkdtempSync(join(tmpdir(),'lex02-'));try{writeFileSync(join(d,'manifest.json'),JSON.stringify({schemaVersion:1,entries:[]}));fn(d)}finally{rmSync(d,{recursive:true,force:true})}}
test('synthetic empty payload',()=>fixture(d=>verifyEmptyReleaseDirectory(d)));
test('reject extra draft file',()=>fixture(d=>{writeFileSync(join(d,'pilot-drafts.json'),'{}');assert.throws(()=>verifyEmptyReleaseDirectory(d),/unexpected-payload/)}));
test('reject nested directory',()=>fixture(d=>{mkdirSync(join(d,'hidden'));assert.throws(()=>verifyEmptyReleaseDirectory(d),/unexpected-payload/)}));
test('reject nonempty manifest',()=>fixture(d=>{writeFileSync(join(d,'manifest.json'),JSON.stringify({schemaVersion:1,entries:[{status:'HOLD'}]}));assert.throws(()=>verifyEmptyReleaseDirectory(d),/release-not-authorized/)}));
