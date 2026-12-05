// QA independent follow-up: same-head divergent valid history, IDB concurrency.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openGuardedSqlite} from '../src/storage-guard/sqlite.mjs';
import {head} from '../src/storage-guard/head.mjs';
import {backup,validate} from '../src/core-loop/transaction.mjs';
import {harness,T} from './fixtures/core-harness.mjs';
function history(grade){
 const h=harness();h.start();h.prep();h.commit(h.recall(grade));h.end();return h.s;
}
test('QA01-P1-02 follow-up: valid divergent same-head history must not pass surviving marker',async()=>{
 const a=history('good'),b=history('again');
 validate(a);validate(b);assert.deepEqual(head(a),head(b));assert.notDeepEqual(a,b);
 const dir=mkdtempSync(join(tmpdir(),'qa01-guard-')),path=join(dir,'guard.db');
 try{
  const db=openGuardedSqlite(path);try{await db.restoreEmpty(backup(a));}finally{db.close();}
  const raw=new DatabaseSync(path);try{raw.prepare('UPDATE snapshot SET payload=? WHERE id=1').run(JSON.stringify(b));}finally{raw.close();}
  const reopened=openGuardedSqlite(path);try{
   let rejected=false,loaded;try{loaded=await reopened.load();}catch{rejected=true;}
   const card=a.events[0].cardId;
   console.log('QA01_SAME_HEAD '+JSON.stringify({marker:head(a),originalGrade:a.events[0].grade,alternateGrade:b.events[0].grade,originalDue:a.states[card].due,alternateDue:b.states[card].due,loadedGrade:loaded?.events[0].grade,rejected}));
   assert.equal(rejected,true,'surviving marker should bind full valid history, not only counters and last command');
  }finally{reopened.close();}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('QA01 guard: two handles serialize conflicting recall and session end, retry stays idempotent',async()=>{
 const h=harness();h.start();h.prep();const before=h.s,c=h.recall(),end=h.make('end');
 const dir=mkdtempSync(join(tmpdir(),'qa01-guard-cas-')),path=join(dir,'guard.db');
 try{
  const a=openGuardedSqlite(path,{clock:()=>T}),b=openGuardedSqlite(path,{clock:()=>T});
  try{
   await a.restoreEmpty(backup(before));const race=await Promise.allSettled([a.execute(before.revision,c),b.execute(before.revision,end)]);
   assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
   assert.equal(race.filter(x=>x.status==='rejected').length,1);
   const after=await b.load();assert.equal(after.revision,before.revision+1);
   assert.equal(after.events.length,1);assert.equal(after.world.credits,1);
   assert.equal((await b.execute(before.revision,c)).status,'duplicate');assert.deepEqual(await a.load(),after);
   console.log('QA01_GUARD_CAS '+JSON.stringify({race:race.map(x=>x.status),revision:after.revision,credits:after.world.credits}));
  }finally{a.close();b.close();}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
