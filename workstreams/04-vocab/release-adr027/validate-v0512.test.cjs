'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0512.cjs');
test('semantic triage, delta projection, CSV and HOLD',()=>{const m=v.validate(v.inputs());assert.deepEqual([m.audit.proposalTriage,m.audit.overlapTriage,m.audit.patchTriage,m.audit.sourceRecheckedWords,m.ledger.linkedWords,m.ledger.linkedSenses,m.ledger.partialUnlinked,m.ledger.releaseReady],[25,10,19,9,125,142,111,0])});
const cases=[
['pin drift',a=>a.blobs['catalog500.json']='bad',/pinned inputs/],
['missing proposal',a=>a.audit.proposals.pop(),/audit counts/],
['duplicate proposal identity',a=>a.audit.proposals[1].proposalId=a.audit.proposals[0].proposalId,/proposal identity/],
['proposal prior grade rewrite',a=>a.audit.proposals[0].priorGrade='W2',/proposal baseline/],
['proposal ID allocated',a=>a.audit.proposals[0].assignedSenseId='new',/proposal gates/],
['proposal false exam stats',a=>a.audit.proposals[0].actualFrequency=1,/proposal gates/],
['proposal fake evidence',a=>a.audit.proposals[0].evidenceWord='cover',/proposal evidence link/],
['overlap tamper',a=>a.audit.warnings[0].kind='exact-overlap',/overlap projection/],
['patch loss',a=>a.audit.patchRows.pop(),/audit counts/],
['patch wrong POS sense',a=>a.audit.patchRows.find(x=>x.word==='purchase').targetSenseId='v000003:s01',/patch target/],
['patch applied',a=>a.audit.patchRows[0].applied=true,/patch gates/],
['audio mislabel',a=>a.audit.evidence[0].audio='PASS',/source gates/],
['source snippets',a=>a.audit.evidence[0].sources[0].access='snippet',/source metadata/],
['source duplicate',a=>a.audit.evidence[0].sources[1]=a.audit.evidence[0].sources[0],/source cardinality/],
['wrong evidence sense',a=>a.audit.evidence[0].refs[0]='bad',/evidence references/],
['W2 inflated',a=>a.audit.direct[0].proposedGrade='W2',/grade scope/],
['new original meaning drift',a=>a.audit.direct[0].meaningKo='bad',/original fields/],
['human mislabel',a=>a.audit.direct[0].reviewer.independentHuman=true,/editor\/reviewer/],
['new link releases',a=>a.audit.direct[0].releaseReady=true,/new link HOLD/],
['ledger tamper',a=>a.ledger.rows[0].word='bad',/ledger projection parity/],
['CSV tamper',a=>a.storedCsv+='bad',/CSV parity/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
