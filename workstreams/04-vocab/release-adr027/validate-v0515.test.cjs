'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0515.cjs');
test('four new targeted checks; unchanged cumulative linkage and HOLD',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.queue.first100TargetedCumulative,m.ledger.linkedWords,m.ledger.linkedSenses,m.queue.partialUnlinked,m.ledger.releaseReady],[24,133,157,96,0])});
const cases=[
['pin drift',a=>a.blobs['catalog500.json']='bad',/pinned inputs/],
['missing direct',a=>a.D.evidence.pop(),/direct identities/],
['wrong sense',a=>a.D.evidence[0].senses[0].senseId='bad',/identity/],
['same dictionary',a=>a.D.evidence[0].sources[1]=a.D.evidence[0].sources[0],/dictionary independence/],
['snippet counted',a=>a.D.evidence[0].sources[0].access='snippet',/source metadata/],
['audio mislabel',a=>a.D.evidence[0].ipaStatus='verified',/IPA or rights gate/],
['grade changed',a=>a.D.evidence[0].senses[0].priorGrade='bad',/original fields/],
['source repeated',a=>a.D.evidence[0].senses[0].context=a.D.evidence[0].sources[0],/context scope/],
['patch applied',a=>a.D.evidence[0].senses[0].applied=true,/sense HOLD/],
['exam rank invented',a=>a.D.evidence[0].senses[0].actualRank=1,/sense HOLD/],
['release enabled',a=>a.D.evidence[0].senses[0].releaseReady=true,/sense HOLD/],
['failed source counted',a=>a.D.sourceAttempts[0].counted=true,/failed sources/],
['queue drift',a=>a.queue.slots.pop(),/queue parity/],
['recheck count inflated',a=>a.queue.metrics.first100TargetedCumulative=100,/queue parity/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
