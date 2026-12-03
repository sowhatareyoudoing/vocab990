'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0510.cjs');
test('cumulative projection and CSV parity',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.words,m.senses,m.first100Linked,m.first100SecondReview,m.linkedWords,m.linkedSenses,m.partialUnlinked,m.releaseReady],[500,616,100,100,123,140,113,0])});
const cases=[
['pin drift',a=>a.blobs['qc-direct-v0510.json']='bad',/pinned inputs/],
['lineage drift',a=>a.direct.priorLedgerBlob='bad',/lineage/],
['missing record',a=>a.direct.records.pop(),/batch count/],
['duplicate identity',a=>a.direct.records[1].id=a.direct.records[0].id,/duplicate identity/],
['unknown identity',a=>a.direct.records[0].id='bad',/pending identity coverage/],
['prior overlap',a=>a.direct.records[0].id=a.prior.rows.find(r=>r.link).id,/pending identity coverage/],
['source duplicate',a=>a.direct.records[0].sources[1]=a.direct.records[0].sources[0],/source cardinality/],
['snippet not body',a=>a.direct.records[0].sources[0].access='snippet',/source fields/],
['fabricated W1',a=>a.direct.records.find(r=>!r.contexts.length).senses[0].proposedGrade='W1',/grade scope/],
['source reference mismatch',a=>a.direct.records[0].senses[0].contextRefs=[],/grade scope/],
['original fields drift',a=>a.direct.records[0].senses[0].baselineMeaningKo='changed',/original fields/],
['T recertification',a=>a.direct.records.find(r=>r.senses[0].priorGrade==='T').senses[0].priorTReview.status='recertified',/T metadata only/],
['actual exam frequency',a=>a.direct.records[0].actualFrequency=1,/HOLD or actual metrics/],
['new permanent ID',a=>a.direct.records[0].permanentIdAllocated=true,/HOLD or actual metrics/],
['release override',a=>a.direct.records[0].releaseReady=true,/HOLD or actual metrics/],
['human mislabel',a=>a.review.records[0].reviewPass.independentHuman=true,/reviewer status/],
['review sense drift',a=>a.review.records[0].senses=['bad'],/review sense/],
['ledger tamper',a=>a.ledger.rows[0].word='bad',/ledger projection parity/],
['CSV tamper',a=>a.storedCsv+='bad',/CSV parity/],
['unchanged row tamper',a=>a.ledger.rows.find(r=>!r.existing&&!r.link).disposition='PASS',/ledger projection parity/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
