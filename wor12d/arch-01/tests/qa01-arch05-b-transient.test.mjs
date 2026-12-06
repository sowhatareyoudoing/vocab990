import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openRevisionJournal} from '../src/arch05-revision/sqlite.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
test('QA B semantic replay must reject altered intermediate revision state even if a later ordinary recall overwrites it',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-b-semantic-')),opened=[];let now=T;
 const open=(name,options={})=>{const db=openRevisionJournal(join(dir,name),{clock:()=>now,checkpointEvery:128,...options});opened.push(db);return db;};
 const dump=p=>{const d=new DatabaseSync(p);try{return ['jguard','jhead','jcheckpoint','jrows','jpaid'].map(t=>d.prepare('SELECT * FROM '+t+' ORDER BY 1').all());}finally{d.close();}};
 try{
  const db=open('source',{mode:'create'}),h=await harness(db);await h.doIt('start');await h.prep();const first=h.recall('again');await h.commit(first);const card=first.event.cardId;
  const c=await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:'QA audit note'}})]);await h.commit(c);
  now=T+600000;h.now=now;await h.prep();assert.equal(h.s.pending.cardId,card);await h.commit(h.recall('good'));await h.doIt('end');
  const good=JSON.parse(await db.exportBackup()),bad=structuredClone(good),row=bad.records.find(x=>x.decisionId===c.manifest.decisionId),delta=JSON.parse(row.payload);
  const originalDue=delta.states[card].due;delta.states[card].due=originalDue+123456;row.payload=JSON.stringify(delta);
  assert.equal(bad.checkpoint.ordinal,0);assert.ok(bad.records.slice(row.ordinal).some(x=>JSON.parse(x.payload).states[card]));assert.equal(bad.records.filter(x=>x.decisionId).length,1);
  let prev=bad.records[0].previous;
  for(const x of bad.records){x.previous=prev;const idx={ordinal:x.ordinal,commandId:x.commandId,eventId:x.eventId,worldId:x.worldId,decisionId:x.decisionId};x.digest=sha(JSON.stringify([bad.version,prev,idx,x.payload]));prev=x.digest;}
  bad.head.boundary=prev;bad.marker.head=structuredClone(bad.head);
  const target=open('target',{mode:'create'}),p=join(dir,'target'),before=dump(p),bytes=JSON.stringify(bad);
  await assert.rejects(target.restoreEmpty(bytes,{anchor:good.head}),/external-anchor-mismatch/);assert.deepEqual(dump(p),before);
  let error=null,accepted=null;
  try{accepted=await target.restoreEmpty(bytes);}catch(e){error=e.message;}
  if(accepted){assert.deepEqual(accepted,h.s);assert.equal(await target.exportBackup(),bytes);assert.deepEqual(await open('target').load(),h.s);}
  else assert.deepEqual(dump(p),before);
  console.log('QA_B_TRANSIENT '+JSON.stringify({ordinal:row.ordinal,originalDue,forgedDue:delta.states[card].due,finalDue:h.s.states[card].due,externalAnchorRejected:true,unanchoredAccepted:!!accepted,error,finalProjectionUnchanged:!!accepted}));
  assert.equal(!!accepted,false,'semantic replay must bind each stored delta to its authorized transition, not only final projection');
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
