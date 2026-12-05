import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const pins={'pilot-drafts.json':'737a691d62f7857247cd87c0b4bfbee1d5c05383','pilot-revision-v2.json':'6f72be1b0e6dd31436a5ac8cf926d7213e3635db','field-audit-v2.json':'172d566694b9e539621701fa37082c960478fd56','blind-review-input-v2.json':'91abb2fb1cba72b4775897563c62d091e47cd7d5'};
const read=name=>{const b=readFileSync(new URL(name,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pins[name],name+' blob');return JSON.parse(b)};
const o=read('pilot-drafts.json'),v=read('pilot-revision-v2.json'),l=read('field-audit-v2.json'),p=read('blind-review-input-v2.json');
const keys=['pos','meaningKo','ipa','stress','variants','grammar','collocations','examples','translation'];
const paths=new Set(['pronunciation.ipa','pronunciation.notation','pronunciation.variants','examples','collocations','grammar.noteKo','grammar']);
const order=[10,1,8,6,3,12,0,9,5,11,7,2,4];
function validate(o,v,l,p){
 assert.equal(v.parentBlob,pins['pilot-drafts.json']);assert.equal(l.parentBlob,v.parentBlob);
 assert.equal(v.scope,'LEX03_CORRECTION_RESEARCH_ONLY');assert.equal(l.scope,'LEX03_RESEARCH_ONLY');
 assert.equal(v.draftVersion,2);assert.equal(v.status,'HOLD');assert.equal(l.reviewer.blindAI,'NOT_RUN');assert.equal(l.reviewer.human,'NOT_RUN');
 for(const x of [o,v,l,p])assert.equal(x.rows.length,13);
 const rebuilt=structuredClone(o.rows),seen=new Set();
 assert.equal(l.changes.length,28);
 for(const c of l.changes){assert(paths.has(c.path));assert(keys.includes(c.field));const k=c.id+':'+c.path;assert(!seen.has(k));seen.add(k);let x=rebuilt.find(r=>r.candidateSenseId===c.id);assert(x);const ks=c.path.split('.');for(const part of ks.slice(0,-1)){assert(Object.hasOwn(x,part));x=x[part]}const end=ks.at(-1);assert(Object.hasOwn(x,end));assert.deepEqual(x[end],c.before);assert.notDeepEqual(c.before,c.after);x[end]=structuredClone(c.after)}
 assert.deepEqual(v.rows,rebuilt);
 const counts={PASS:0,REVISE:0,HOLD:0};
 for(let i=0;i<13;i++){
  const a=o.rows[i],b=v.rows[i],c=l.rows[i];for(const k of ['headword','pos','candidateLexemeId','candidateSenseId','provenance','origin'])assert.deepEqual(a[k],b[k]);
  for(const k of ['status','rights'])assert.equal(b[k],'HOLD');assert.equal(b.permanentIds,null);assert.equal(b.independentReview,'NOT_RUN');assert.equal(b.independentReference,'NOT_RUN');
  assert.equal(c.id,b.candidateSenseId);assert.equal(c.status,'HOLD');assert.equal(c.rights.status,'HOLD');assert.equal(c.rights.distribution,'NOT_CLEARED');assert.deepEqual(Object.keys(c.fields).sort(),[...keys].sort());
  for(const f of Object.values(c.fields)){assert(Object.hasOwn(counts,f.initial));counts[f.initial]++;assert.equal(f.finalDisposition,'HOLD');assert.equal(f.independentAI,'NOT_RUN');assert.equal(f.independentHuman,'NOT_RUN');assert.equal(f.method,'SAME_AI_EDITORIAL_NOT_BLIND')}
 }
 assert.deepEqual(counts,{PASS:83,REVISE:21,HOLD:13});
 assert.equal(p.purpose,'BLIND_AI_REVIEW_ONLY_NOT_RUNTIME');
 const expected=order.map((i,j)=>{const x=v.rows[i];return{reviewKey:'R'+String(j+1).padStart(2,'0'),headword:x.headword,pos:x.pos,meaningKo:x.meaningKo,pronunciation:{dialect:x.pronunciation.dialect,ipa:x.pronunciation.ipa,variants:x.pronunciation.variants?.map(z=>({ipa:z.ipa,condition:z.condition}))??null},grammar:x.grammar,collocations:x.collocations,examples:x.examples}});
 assert.deepEqual(p.rows,expected);
 assert.equal(new Set(p.rows.map(x=>x.headword)).size,12);
}
test('exact pinned research artifacts, change replay, field dispositions and blind projection',()=>validate(o,v,l,p));
for(const [name,change] of [
 ['release promotion',x=>x[1].rows[0].status='RELEASE'],
 ['unapproved ID',x=>x[1].rows[0].permanentIds={}],
 ['untracked edit',x=>x[1].rows[0].meaningKo='changed'],
 ['missing row',x=>x[1].rows.pop()],
 ['false human verification',x=>x[2].rows[0].fields.pos.independentHuman='PASS'],
 ['false field approval',x=>x[2].rows[0].fields.pos.finalDisposition='PASS'],
 ['forbidden ledger path',x=>x[2].changes[0].path='status'],
 ['duplicate audit edit',x=>x[2].changes[1]=structuredClone(x[2].changes[0])],
 ['blind judgment leak',x=>x[3].rows[0].priorJudgment='PASS'],
 ['blind projection mismatch',x=>x[3].rows[0].meaningKo='changed'],
 ['blind duplicate key',x=>x[3].rows[1].reviewKey=x[3].rows[0].reviewKey],
 ['missing field',x=>delete x[2].rows[0].fields.ipa]
])test(name,()=>{const x=structuredClone([o,v,l,p]);change(x);assert.throws(()=>validate(...x))});
