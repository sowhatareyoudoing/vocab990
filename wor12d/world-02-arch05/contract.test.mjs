// Independent WORLD contract audit, Stage A only; never imported in app.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openJournal} from '../../.world-arch05-pin/wor12d/arch-01/src/arch05-journal/sqlite.mjs';
import {harness,T} from '../../.world-arch05-pin/wor12d/arch-01/tests/fixtures/core-harness.mjs';
const DAY=86400000;
async function run(fn){
 const dir=mkdtempSync(join(tmpdir(),'world05-'));let db;
 try{const h=harness(),p=join(dir,'state.db');let now=T;db=openJournal(p,{mode:'create',clock:()=>now,checkpointEvery:4});await db.init();
 const sync=async()=>{for(const row of h.s.commands.slice((await db.receipt()).ordinal)){now=row.acceptedAtMs;assert.equal((await db.execute((await db.receipt()).ordinal,row.command)).status,'staged');}assert.deepEqual(await db.load(),h.s);};
 const setTime=t=>{now=t;h.now=t;};
 const reopen=async()=>{const anchor=await db.receipt();db.close();db=openJournal(p,{clock:()=>now,checkpointEvery:4,anchor});assert.deepEqual(await db.load(),h.s);};
 await fn({h,sync,setTime,reopen,get db(){return db;}});
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
}
test('guarded journal: paid then zero then later paid, clock rollback and exact historical retry',()=>run(async x=>{
 const {h,sync,setTime,reopen}=x;h.start();h.prep();const first=h.recall('again');h.commit(first);await sync();
 setTime(T+600000);h.prep();const zero=h.recall('good');h.commit(zero);await sync();
 h.end();await sync();const old=await x.db.exportBackup(),oldHead=await x.db.receipt();
 setTime(T);assert.equal((await x.db.execute(0,first)).status,'duplicate');assert.equal((await x.db.execute(0,zero)).status,'duplicate');
 const start=h.make('start');await assert.rejects(x.db.execute(h.s.revision,start),/clock-rollback/);
 assert.equal(await x.db.exportBackup(),old);assert.deepEqual(await x.db.receipt(),oldHead);
 const due=h.s.states[first.event.cardId].due;assert.ok(due>=T+DAY);setTime(due);h.start();assert.equal(h.next(),first.event.cardId);h.prep();const later=h.recall('good');h.commit(later);await sync();await reopen();
 const b=JSON.parse(await x.db.exportBackup());assert.equal(b.paid.length,1);assert.deepEqual(b.paid[0],{cardId:later.event.cardId,eventId:later.event.eventId,occurredAtMs:later.event.occurredAtMs});assert.equal(b.marker.head.ordinal,h.s.revision);assert.equal(h.s.world.credits,2);assert.equal(h.s.world.journal.length,3);assert.equal(h.s.world.ledger.length,2);
 const exact=await x.db.exportBackup();assert.equal((await x.db.execute(0,zero)).status,'duplicate');assert.equal(await x.db.exportBackup(),exact);
}));
test('characterize known Stage C alias gap: alias ack is not a durable reservation (NOT acceptance criterion)',()=>run(async x=>{
 const {h,sync}=x;h.start();h.prep();const first=h.recall('good');h.commit(first);await sync();
 const alias={...first,id:h.id('cmd')},before=await x.db.exportBackup();assert.equal((await x.db.execute(0,alias)).status,'duplicate');assert.equal(await x.db.exportBackup(),before);
 const reused={id:alias.id,kind:'end'};h.commit(reused);await sync();assert.equal(h.s.session,null);
 await assert.rejects(x.db.execute(0,alias),/command-id-conflict/);assert.equal(h.s.world.credits,1);
 console.log('WORLD05_KNOWN_GAP alias acknowledged then reused; reject different cmd alias in Stage C, no reward minted in this scenario');
}));
