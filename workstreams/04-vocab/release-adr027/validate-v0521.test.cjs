'use strict';const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0521.cjs');
test('six slots, cumulative projection and HOLD',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.ledger.linkedWords,m.ledger.linkedSenses,m.ledger.partialUnlinked,m.queue.first100TargetedCumulative],[145,173,80,48])});
const cases=[
['pin drift',a=>a.blobs['catalog500.json']='bad',/pins/],
['direct blob drift',a=>a.directBlob='bad',/pins/],
['missing word',a=>a.D.evidence.pop(),/direct IDs/],
['wrong sense',a=>a.D.evidence[0].senses[0].senseId='bad',/identity/],
['same dictionary',a=>a.D.evidence[0].sources[1]=a.D.evidence[0].sources[0],/dictionary independence/],
['snippet counted',a=>a.D.evidence[0].sources[0].access='snippet',/source metadata/],
['audio claimed',a=>a.D.evidence[0].ipaStatus='verified',/IPA gate/],
['old grade changed',a=>a.D.evidence[0].senses[0].priorGrade='bad',/original fields/],
['W1 inflated',a=>a.D.evidence[5].senses[0].gradeProposal='W2',/grade scope/],
['patch applied',a=>a.D.evidence[0].senses[0].applied=true,/sense HOLD/],
['human claimed',a=>a.D.evidence[0].senses[0].humanReviewed=true,/sense HOLD/],
['exam rank',a=>a.D.evidence[0].senses[0].actualRank=1,/sense HOLD/],
['permanent ID',a=>a.D.evidence[0].senses[0].permanentIdAllocated=true,/sense HOLD/],
['failure counted',a=>a.D.sourceAttempts.push({counted:true,access:'snippet'}),/failed source/],
['ledger changed',a=>a.N.rows[0].releaseReady=true,/ledger parity/],
['CSV changed',a=>a.storedCsv+='bad',/CSV parity/],
['queue inflated',a=>a.R.metrics.first100TargetedCumulative=100,/queue parity/],
['queue missing',a=>a.R.slots.pop(),/queue parity/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});

test('historical T preserved without new T claim',()=>{const a=v.inputs();assert.deepEqual(a.D.evidence.filter(e=>e.senses[0].priorGrade==='T').map(e=>e.id),['v000031','v000032']);a.D.evidence[1].senses[0].gradeProposal='T';assert.throws(()=>v.validate(a),/grade scope/)});

test('dictionary-only contribution does not inflate workplace evidence',()=>{const a=v.inputs();assert.equal(a.D.evidence[4].senses[0].context,null);assert.equal(a.D.evidence[4].senses[0].gradeProposal,'D');a.D.evidence[4].senses[0].gradeProposal='W1';assert.throws(()=>v.validate(a),/grade scope/)});
