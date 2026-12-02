'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{load,validate,migrationPlan,syntheticCheck}=require('./validate-qc-release.cjs');
test('frozen actual 500 and sidecar parity',()=>assert.deepEqual(validate(load()),{words:500,slots:616,posHits:613,general:112,proposals:25,overlap:10,held:500,releaseReady:0}));
const mutations=[
['baseline bytes',d=>d.raw+=' '],['baseline object mutation',d=>d.base.existingEntries[0].id='wrong'],
['missing first word',d=>d.first.records.pop()],['duplicate new ID',d=>d.next.rows[1].temporaryId=d.next.rows[0].temporaryId],
['new word promotion',d=>d.next.rows[0].releaseReady=true],['false human review',d=>d.first.records[0].humanReviewed=true],
['unverified IPA promotion',d=>d.first.records[0].senses[0].fieldReview.ipa='verified'],
['unlinked synset',d=>d.first.records[0].senses[0].wordnetReview.offset='99999999'],
['missing general example',d=>d.next.rows.find(r=>r.generalAddition).generalAddition.example.ko=''],
['general rights mismatch',d=>d.next.rows.find(r=>r.generalAddition).generalAddition.example.rights='unknown'],
['source missing IPA',d=>d.screen.rows[0].ipaCandidateCount=0],['source POS changed',d=>d.screen.rows[0].senses[0].pos='noun'],
['proposal assigned ID',d=>d.proposals.rows[0].assignedSenseId='new'],
['choice answer role missing',d=>d.proposals.rows[0].currentContext[0].answerStatus=''],
['overlap target missing',d=>d.proposals.overlap[0].target='missing'],
['nonmatch exclusion',d=>d.screen.nonmatchReview[0].decision='exclude'],
['ledger ready count',d=>d.ledger.releaseReadyCount=100],['ledger allocated ID',d=>d.ledger.rows[0].permanentIdAllocated=true],
['CSV differs',d=>d.csv+='\n'],['batch totals',d=>d.ledger.batches[0].words=99]
];for(const [name,mutate] of mutations)test('reject '+name,()=>{const d=load();mutate(d);assert.throws(()=>validate(d))});
const legacy={id:'fixture:legacy',due:123,history:[{id:'fixture:event',grade:3}],bookmarked:true};
const tasks=[{key:'fixture:meaning-a'},{key:'fixture:meaning-b'}];
test('ambiguous legacy stays intact',()=>{const p=migrationPlan(legacy,tasks);assert.deepEqual(p.legacy,legacy);assert.equal(p.status,'hold-until-approved');assert.equal(p.writes,0)});
test('new tasks receive no old memory or fabricated events',()=>{const p=migrationPlan(legacy,tasks);for(const x of p.tasks){assert.equal(x.memoryState,null);assert.equal(x.assignedId,null);assert.deepEqual(x.history,[])}assert.equal(p.generatedEvents,0)});
test('dry run deterministic and input untouched',()=>{const before=structuredClone(legacy);const a=migrationPlan(legacy,tasks),b=migrationPlan(legacy,tasks);assert.deepEqual(a,b);a.legacy.history.length=0;assert.deepEqual(legacy,before)});
test('reject duplicate fixture task',()=>assert.throws(()=>migrationPlan(legacy,[tasks[0],tasks[0]])));
test('reject non-fixture key',()=>assert.throws(()=>migrationPlan(legacy,[{key:'v000101'}])));
test('synthetic unique 4000 held',()=>assert.equal(syntheticCheck(load().ledger.rows),4000));
