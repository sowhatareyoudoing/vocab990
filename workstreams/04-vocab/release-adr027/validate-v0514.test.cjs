'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0514.cjs');
test('exact v0514 ledger and unresolved queue',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.ledger.words,m.ledger.senses,m.ledger.linkedWords,m.ledger.linkedSenses,m.queue.partialUnlinked,m.queue.first100TargetedCumulative,m.ledger.releaseReady],[500,616,133,157,96,20,0])});
const cases=[
['pin drift',a=>a.blobs['catalog500.json']='bad',/pinned inputs/],
['lineage drift',a=>a.D.pins['catalog500.json']='bad',/evidence lineage/],
['missing direct',a=>a.D.evidence.pop(),/direct identities/],
['wrong sense',a=>a.D.evidence[0].senses[0].senseId='bad',/direct sense identity/],
['duplicate dictionary',a=>a.D.evidence[0].sources[1]=a.D.evidence[0].sources[0],/dictionary independence/],
['snippet counted',a=>a.D.evidence[0].sources[0].access='snippet',/source metadata/],
['audio mislabel',a=>a.D.evidence[0].ipaStatus='verified',/IPA or rights gate/],
['grade changed',a=>a.D.evidence[0].senses[0].priorGrade='bad',/original fields/],
['example changed',a=>a.D.evidence[0].senses[0].originalExamples[0].ko='bad',/original fields/],
['dictionary only inflated',a=>a.D.evidence.find(e=>e.word==='occupy').senses[0].gradeProposal='W1',/grade proposal scope/],
['patch applied',a=>a.D.evidence[0].senses[0].applied=true,/sense HOLD/],
['exam rank invented',a=>a.D.evidence[0].senses[0].actualRank=1,/sense HOLD/],
['new permanent ID',a=>a.D.evidence[0].senses[0].permanentIdAllocated=true,/sense HOLD/],
['proposal original changed',a=>a.D.evidence[0].proposal.originalMeaningKo='bad',/proposal original/],
['proposal ID issued',a=>a.D.evidence[0].proposal.assignedSenseId='new',/proposal HOLD/],
['proposal context inflated',a=>a.D.evidence[0].proposal.gradeProposal='W1',/proposal HOLD/],
['failed source counted',a=>a.D.sourceAttempts[0].counted=true,/failed sources/],
['ledger prior grade changed',a=>a.N.rows[0].senses[0].priorGrade='bad',/ledger projection parity/],
['ledger release enabled',a=>a.N.rows[0].releaseReady=true,/ledger projection parity/],
['CSV drift',a=>a.storedCsv+='bad',/CSV parity/],
['queue slot missing',a=>a.queue.slots.pop(),/queue parity/],
['queue premature release',a=>a.queue.slots[0].releaseReady=true,/queue parity/],
['queue recheck inflation',a=>a.queue.metrics.first100TargetedCumulative=100,/queue parity/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
