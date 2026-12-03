'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {replay,canonical,hash,GENESIS}=require('./replay-genesis.cjs');
const {test}=require('node:test');
const bytes=fs.readFileSync(process.env.LEXICAL_GENESIS),dir=path.resolve(__dirname,'..');
const original=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
const r=replay(bytes);
test('complete state and independent source identity',()=>{
 const c=original('catalog500.json'),d=original('release-adr027/catalog500-disposition-v0521.json'),q=original('release-adr027/remaining-qc-v0521.json');
 a.deepEqual([r.state.words.length,r.state.slots.length,r.state.proposals.length,r.state.sources.length],[500,616,25,4]);
 const w=new Map(r.state.words.map(x=>[x.key,x.payload])),s=new Map(r.state.slots.map(x=>[x.key,x.payload])),p=new Map(r.state.proposals.map(x=>[x.key,x.payload]));
 for(const e of c.existingEntries)a.deepEqual(w.get(e.id).original,e);
 for(const e of c.newEntries)a.deepEqual(w.get(e.temporaryId).original,e);
 for(const e of c.existingProposals)a.deepEqual(p.get(e.proposalId).original,e);
 for(const e of d.rows){a.deepEqual(w.get(e.id).disposition,e);for(const t of e.senses)a.deepEqual(s.get(t.id).disposition,t);}
 for(const e of q.slots)a.deepEqual(s.get(e.senseId).queue,e);
});
test('checkpoint binds exact genesis, head and materialized state',()=>{
 const last=JSON.parse(bytes.toString('utf8').trimEnd().split('\n').at(-1));
 a.equal(r.checkpoint.headEventId,last.eventId);a.equal(r.checkpoint.genesisSha256,GENESIS);a.equal(r.checkpoint.eventCount,1147);a.equal(r.checkpoint.stateSha256,hash(canonical(r.state)));a.equal(r.checkpoint.releaseStatus,'HOLD');
});
test('deterministic independent process replay',()=>{
 const script=path.join(__dirname,'replay-genesis.cjs');
 const run=()=>{const x=spawnSync(process.execPath,[script,process.env.LEXICAL_GENESIS],{maxBuffer:32*1024*1024,timeout:30000});a.ifError(x.error);a.equal(x.status,0,x.stderr.toString());return x.stdout;};
 const x=run(),y=run();a.deepEqual(x,y);a.deepEqual(JSON.parse(x),r);console.log('B1_RESULT '+JSON.stringify({...r.checkpoint,viewBytes:x.length,viewSha256:hash(x),words:500,slots:616,proposals:25}));
});
test('replay is isolated from caller mutation',()=>{const other=replay(bytes);other.state.words[0].payload.original.headword='synthetic';a.notDeepEqual(other.state,r.state);a.deepEqual(replay(bytes),r);});
for(const [label,mutate] of [
 ['truncated',()=>bytes.subarray(0,bytes.length-1)],
 ['changed byte',()=>{const b=Buffer.from(bytes);b[10]^=1;return b;}],
 ['appended unapproved delta',()=>Buffer.concat([bytes,Buffer.from('{}\n')])],
 ['duplicated genesis',()=>Buffer.concat([bytes,bytes])],
 ['empty',()=>Buffer.alloc(0)]
])test('reject '+label,()=>a.throws(()=>replay(mutate()),/unapproved genesis bytes/));
