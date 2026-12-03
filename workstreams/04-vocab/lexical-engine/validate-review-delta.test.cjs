'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),{test}=require('node:test');
const {replay,canonical}=require('./replay-genesis.cjs');
const {validate,priorValue,digest,DIRECT}=require('./validate-review-delta.cjs');
const genesis=fs.readFileSync(process.env.LEXICAL_GENESIS);
const {state,checkpoint}=replay(genesis);
const snapshot=state.sources.find(x=>x.key===DIRECT).payload;
const rowIndex=snapshot.original.evidence.findIndex(x=>x.id==='v000031');
const row=snapshot.original.evidence[rowIndex],wordId=row.id,slotId=row.senses[0].senseId;
const w=state.words.find(x=>x.key===wordId).payload,s=state.slots.find(x=>x.key===slotId).payload;
const evidence=row.sources.map((x,sourceIndex)=>({snapshot:DIRECT,blob:snapshot.blob,version:snapshot.original.version,rowIndex,sourceIndex,locator:x.locator,recordSha256:digest(x),rights:'REFERENCE_ONLY_PENDING'}));
const change=(field='meaningKo',kind='REPLACE_PROPOSAL',value='합성 시험용 문구')=>({wordId,slotId,field,kind,priorSha256:digest(priorValue(w,s,field)),value,evidence:structuredClone(evidence),rights:'ORIGINAL_FIXTURE_ONLY_PENDING',status:'HOLD'});
const fresh=()=>({schemaVersion:1,parentCheckpointSha256:digest(checkpoint),mode:'SYNTHETIC_ONLY',status:'HOLD',actor:{id:'fixture-editor',role:'AI_EDITOR'},reviewer:{id:'fixture-reviewer',role:'AI_REVIEWER'},changes:[change()]});
const encode=b=>Buffer.from(canonical({...b,batchId:'review-'+digest(b)})+'\n');
const run=b=>validate(genesis,encode(b));
test('valid HOLD and deterministic result; original state unchanged',()=>{
 const b=fresh(),x=run(b),y=run(b);
 a.deepEqual(x,y);a.equal(x.status,'VALID_HOLD_ONLY');a.equal(x.changes,1);
 for(const k of ['applied','linguisticCertification','rightsCleared','humanReviewed','releaseReady','permanentIdAllocated'])a.equal(x[k],false);
 a.deepEqual(replay(genesis),{state,checkpoint});
});
test('valid distinct fields and findings',()=>{
 const b=fresh();b.changes.push(change('ipaUS','REPLACE_PROPOSAL','/ˈmiːtɪŋ/'),change('grammar','REVIEW_FINDING','synthetic finding'),change('examples','REPLACE_PROPOSAL',[{en:'Synthetic fixture.',ko:'합성 시험.'}]));
 a.equal(run(b).changes,4);
});
test('prior mapping for staging fields, no permanent IDs',()=>{
 const entry=state.words.find(x=>x.payload.kind==='staging');
 const slot=state.slots.find(x=>x.payload.wordId===entry.key);
 a.equal(priorValue(entry.payload,slot.payload,'pos'),slot.payload.original.pos??null);
 a.equal(priorValue(entry.payload,slot.payload,'ipaUS'),entry.payload.original.ipaUS??null);
});
for(const [name,mutate,reason] of [
 ['unknown envelope',b=>b.releaseReady=true,/batch keys/],
 ['schema version',b=>b.schemaVersion=2,/batch scope/],
 ['nonfixture',b=>b.mode='PRODUCTION',/batch scope/],
 ['release promotion',b=>b.status='PASS',/batch scope/],
 ['stale parent',b=>b.parentCheckpointSha256='0'.repeat(64),/stale parent/],
 ['same actor',b=>b.reviewer.id=b.actor.id,/same actor/],
 ['human claim',b=>b.reviewer.role='HUMAN',/actor role/],
 ['empty changes',b=>b.changes=[],/change count/],
 ['unknown word',b=>b.changes[0].wordId='v999999',/unknown or mismatched target/],
 ['wrong slot',b=>b.changes[0].slotId='v000001:s01',/unknown or mismatched target/],
 ['unknown slot',b=>b.changes[0].slotId='missing',/unknown or mismatched target/],
 ['grade edit',b=>b.changes[0].field='grade',/field forbidden/],
 ['permanent ID edit',b=>b.changes[0].field='id',/field forbidden/],
 ['metric edit',b=>b.changes[0].field='actualFrequency',/field forbidden/],
 ['prototype field',b=>b.changes[0].field='__proto__',/field forbidden/],
 ['stale field',b=>b.changes[0].priorSha256='0'.repeat(64),/stale prior/],
 ['duplicate field',b=>b.changes.push(structuredClone(b.changes[0])),/duplicate or conflicting/],
 ['conflicting field',b=>b.changes.push({...structuredClone(b.changes[0]),value:'다른 문구'}),/duplicate or conflicting/],
 ['change promotion',b=>b.changes[0].status='PASS',/change scope/],
 ['rights clearance',b=>b.changes[0].rights='CLEARED',/change scope/],
 ['unknown nested claim',b=>b.changes[0].humanReviewed=true,/change keys/],
 ['bad meaning',b=>b.changes[0].value=42,/Korean meaning/],
 ['bad kind',b=>b.changes[0].kind='APPLY',/finding value/],
 ['bad POS',b=>b.changes[0]=change('pos','REPLACE_PROPOSAL','invalid'),/POS value/],
 ['bad IPA',b=>b.changes[0]=change('ipaUS','REPLACE_PROPOSAL','no slashes'),/IPA notation/],
 ['bad pair',b=>b.changes[0]=change('examples','REPLACE_PROPOSAL',[{en:'fixture',ko:'시험',source:'external'}]),/pair keys/],
 ['finding-only grammar',b=>b.changes[0]=change('grammar'),/finding-only/],
 ['missing evidence',b=>b.changes[0].evidence=[],/evidence count/],
 ['unapproved source',b=>b.changes[0].evidence[0].snapshot='external.json',/source pin/],
 ['source blob',b=>b.changes[0].evidence[0].blob='bad',/source pin/],
 ['source version',b=>b.changes[0].evidence[0].version='unknown',/source pin/],
 ['source rights',b=>b.changes[0].evidence[0].rights='CLEARED',/source rights/],
 ['source locator',b=>b.changes[0].evidence[0].locator='wrong',/source locator/],
 ['source digest',b=>b.changes[0].evidence[0].recordSha256='0'.repeat(64),/source locator/],
 ['evidence index',b=>b.changes[0].evidence[0].sourceIndex=-1,/source index/],
 ['wrong evidence word',b=>b.changes[0].evidence[0].rowIndex=rowIndex+1,/evidence target/],
 ['duplicate evidence',b=>b.changes[0].evidence.push(b.changes[0].evidence[0]),/duplicate evidence/],
])test('reject '+name,()=>{const b=fresh();mutate(b);a.throws(()=>run(b),reason);});
test('reject malformed JSON',()=>a.throws(()=>validate(genesis,Buffer.from('{')),/invalid UTF-8 or JSON/));
test('reject malformed UTF-8',()=>a.throws(()=>validate(genesis,Buffer.from([0xff])),/invalid UTF-8 or JSON/));
test('reject noncanonical whitespace',()=>a.throws(()=>validate(genesis,Buffer.concat([Buffer.from(' '),encode(fresh())])),/noncanonical/));
test('reject duplicate JSON keys',()=>a.throws(()=>validate(genesis,Buffer.from(encode(fresh()).toString().replace('"schemaVersion":1','"schemaVersion":1,"schemaVersion":1'))),/noncanonical/));
test('reject tampered batch identity',()=>{const b=JSON.parse(encode(fresh()));b.batchId='review-'+'0'.repeat(64);a.throws(()=>validate(genesis,Buffer.from(canonical(b)+'\n')),/batch identity/);});
test('reject altered genesis',()=>a.throws(()=>validate(Buffer.concat([genesis,Buffer.from('x')]),encode(fresh())),/unapproved genesis bytes/));
