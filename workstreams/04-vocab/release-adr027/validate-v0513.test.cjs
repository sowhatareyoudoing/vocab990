'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0513.cjs');
test('full inventory, direct links, draft triage, mapping plan and HOLD',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.ledger.words,m.ledger.senses,m.ledger.linkedWords,m.ledger.linkedSenses,m.queue.partialUnlinked,m.triage.drafts,m.triage.nonmatches,m.integration.legacyMappings,m.ledger.releaseReady],[500,616,129,150,103,112,52,24,0])});
const cases=[
['pin drift',a=>a.blobs['catalog500.json']='bad',/pinned inputs/],
['missing direct',a=>a.D.evidence.pop(),/direct identities/],
['wrong source sense',a=>a.D.evidence[0].senses[0].senseId='bad',/direct sense identity/],
['same dictionary',a=>a.D.evidence[0].sources[1]=a.D.evidence[0].sources[0],/dictionary independence/],
['snippet counted',a=>a.D.evidence[0].sources[0].access='snippet',/source metadata/],
['audio mislabel',a=>a.D.evidence[0].ipaStatus='verified',/IPA or rights gate/],
['prior grade changed',a=>a.D.evidence[0].senses[0].priorGrade='bad',/original fields/],
['original translation changed',a=>a.D.evidence[0].senses[0].originalExamples[0].ko='bad',/original fields/],
['dictionary only inflated W1',a=>a.D.evidence.find(e=>e.word==='express').senses[0].gradeProposal='W1',/grade proposal scope/],
['patch applied',a=>a.D.evidence[0].senses[0].applied=true,/sense HOLD/],
['actual exam rank',a=>a.D.evidence[0].senses[0].actualRank=1,/sense HOLD/],
['draft missing',a=>a.G.drafts.pop(),/draft coverage/],
['draft baseline changed',a=>a.G.drafts[0].original.meaningKo='bad',/draft baseline/],
['draft full pass mislabel',a=>a.G.drafts[0].externalFullFieldQC='PASS',/draft gate/],
['draft false evidence',a=>a.G.drafts[0].directEvidenceThisRevision=true,/draft source status/],
['list nonmatch altered',a=>a.G.listNonmatch[0].id='bad',/historical nonmatch IDs/],
['nonmatch frequency invented',a=>a.G.listNonmatch[0].actualFrequency=9,/nonmatch scope/],
['release enabled',a=>a.ledger.rows[0].releaseReady=true,/ledger projection parity/],
['prior ID rewrite',a=>a.ledger.rows[0].id='bad',/ledger projection parity/],
['CSV drift',a=>a.storedCsv+='bad',/CSV parity/],
['missing queue slot',a=>a.queue.slots.pop(),/queue parity/],
['queue premature pass',a=>a.queue.slots[0].releaseReady=true,/queue parity/],
['legacy ID removed',a=>a.I.mapping.pop(),/legacy mapping IDs/],
['memory copied',a=>a.I.mapping[0].copyHistoryToNewSense=true,/integration gate/],
['pre-reveal exposure',a=>a.I.mapping[0].preRevealExposureAllowed=true,/integration gate/],
['new card approved',a=>a.I.mapping[0].approvedCardId='new',/integration gate/],
['migration claim',a=>a.I.plan.actualExecution='PASS',/rights and execution scope/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
