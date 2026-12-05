import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)));
const v=read('pilot-revision-v2.json'),v3=read('pilot-revision-v3.json'),r=read('blind-review-reconciliation.json'),p=read('blind-review-input-v2.json');
function verify(v,v3,r,p){
 assert.equal(r.input.reviewerInputIdentity,'UNVERIFIED');assert.equal(r.input.sourceAccess,'NONE');assert.equal(r.input.human,'NOT_RUN');
 assert.equal(r.rows.length,13);assert.equal(v3.draftVersion,3);assert.equal(v3.parentRevisionBlob,'6f72be1b0e6dd31436a5ac8cf926d7213e3635db');
 const counts={PASS:0,REVISE:0,HOLD:0};let inferred=0;
 for(const [i,row] of r.rows.entries()){assert.equal(row.key,p.rows[i].reviewKey);assert.equal(row.headword,p.rows[i].headword);assert.equal(Object.keys(row.fields).length,9);assert.equal(row.status,'HOLD');assert.equal(row.rights,'HOLD');for(const f of Object.values(row.fields)){assert(Object.hasOwn(counts,f.reported));counts[f.reported]++;if(f.reportBasis==='INFERRED_FROM_AGGREGATE')inferred++;assert.equal(f.finalDisposition,'HOLD');assert.equal(f.sourceVerification,'NONE_FROM_REVIEWER');assert.equal(f.independentHuman,'NOT_RUN')}}
 assert.deepEqual(counts,{PASS:115,REVISE:2,HOLD:0});assert.equal(inferred,16);assert.equal(r.changes.length,2);
 const rebuilt=structuredClone(v);rebuilt.draftVersion=3;rebuilt.parentRevisionBlob=v3.parentRevisionBlob;assert.deepEqual(r.changes.map(c=>c.reviewKey),['R05','R12']);
 for(const c of r.changes){assert.equal(c.path,'examples.0.ko');assert.equal(c.decision,'ADOPT_EDITORIAL');const row=rebuilt.rows.find(x=>x.candidateSenseId===c.id);assert(row);assert.equal(row.examples[0].ko,c.before);row.examples[0].ko=c.after}
 assert.deepEqual(rebuilt,v3);assert(v3.rows.every(x=>x.status==='HOLD'&&x.rights==='HOLD'&&x.permanentIds===null&&x.independentReview==='NOT_RUN'));
}
test('relay counts, inferred fields, two edit replay, all HOLD',()=>verify(v,v3,r,p));
for(const [name,mut] of [['false identity',x=>x[2].input.reviewerInputIdentity='VERIFIED'],['invented sources',x=>x[2].rows[0].fields.pos.sourceVerification='PASS'],['release promotion',x=>x[1].rows[0].status='RELEASE'],['untracked edit',x=>x[1].rows[0].meaningKo='changed'],['false independent human',x=>x[2].rows[0].fields.pos.independentHuman='PASS']])test(name,()=>{const x=structuredClone([v,v3,r,p]);mut(x);assert.throws(()=>verify(...x))});
