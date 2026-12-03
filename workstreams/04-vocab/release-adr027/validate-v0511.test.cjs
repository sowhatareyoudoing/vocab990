'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),v=require('./validate-v0511.cjs');
test('field audit exact coverage and HOLD',()=>assert.deepEqual(v.validate(v.inputs()),{words:100,senses:104,targetedWords:9,historicalOnly:91,newW1Proposals:3,fullFieldPass:0,humanReviewed:0,releaseReady:0,permanentIdAllocated:0}));
const cases=[
['pin drift',a=>a.blobs['first100-editor-v058.json']='bad',/pinned lineage/],
['row missing',a=>a.audit.rows.pop(),/first100 count/],
['duplicate row',a=>a.audit.rows[1].id=a.audit.rows[0].id,/row identity/],
['historical link drift',a=>a.audit.rows[0].priorLink=null,/historical link/],
['prior patch drift',a=>a.audit.rows[0].priorProposals.editor={meaningKo:'bad'},/historical proposal/],
['historical row recertified',a=>a.audit.rows[0].sourceRecheck='verified',/source recheck status/],
['sense drift',a=>a.audit.rows[0].senses[0].id='bad',/sense identity/],
['frequency invented',a=>a.audit.rows[0].senses[0].actualFrequency=1,/actual metrics/],
['field full pass',a=>a.audit.rows[0].senses[0].fields.ipa='PASS',/field status/],
['release override',a=>a.audit.rows[0].releaseReady=true,/HOLD/],
['ID allocated',a=>a.audit.rows[0].permanentIdAllocated=true,/HOLD/],
['target audio mislabel',a=>a.audit.targeted[0].audio='PASS',/target gates/],
['patch applied',a=>a.audit.targeted[0].applied=true,/target gates/],
['source snippet',a=>a.audit.targeted[0].sources[0].access='snippet',/source metadata/],
['W1 unavailable context',a=>a.audit.targeted.find(t=>t.id==='v000085').sources[2].access='unavailable',/W1 scope/],
['supplier missing unavailable status',a=>a.audit.targeted[0].sources[3].access='body',/supplier partial/],
['QC metric inflated',a=>a.audit.metrics.fullFieldPass=9,/audit metrics/]
];for(const [name,mutate,re] of cases)test(name,()=>{const a=v.inputs();mutate(a);assert.throws(()=>v.validate(a),re)});
