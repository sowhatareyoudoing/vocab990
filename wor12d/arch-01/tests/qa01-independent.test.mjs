// QA-01 independent regression probes against frozen PR17. Synthetic test DB only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openCoreSqlite} from '../src/core-loop/sqlite-node.mjs';
import {initial,stage,validate,backup,parseBackup,readback,plan} from '../src/core-loop/transaction.mjs';
import {harness,T,DAY} from './fixtures/core-harness.mjs';

async function withDb(fn){
 const dir=mkdtempSync(join(tmpdir(),'qa01-'));
 const path=join(dir,'state.sqlite');let now=T;
 const open=()=>openCoreSqlite(path,{clock:()=>now});
 try {await fn({path,open,setTime:t=>now=t});}
 finally{rmSync(dir,{recursive:true,force:true});}
}
function seed(){
 const h=harness();h.start();h.prep();const c=h.recall();h.commit(c);
 return {h,c,past:structuredClone(h.s)};
}

test('QA01-P1-01: missing singleton after initialization must not silently initialize',async()=>{
 await withDb(async({path,open})=>{
  const {past}=seed();const a=open();try{await a.restoreEmpty(backup(past));}finally{a.close();}
  const raw=new DatabaseSync(path);try{assert.equal(raw.prepare('DELETE FROM snapshot WHERE id=1').run().changes,1);}finally{raw.close();}
  const b=open();try{
   const loaded=await b.load();assert.equal(loaded,null);
   let rejected=false, result;
   try{result=await b.init();}catch{rejected=true;}
   console.log('QA01_MISSING '+JSON.stringify({priorRevision:past.revision,priorCredits:past.world.credits,loadWasNull:loaded===null,initRejected:rejected,newRevision:result?.revision,newCredits:result?.world.credits}));
   assert.equal(rejected,true,'existing initialized DB lost row; must fail closed rather than initialize');
  }finally{b.close();}
 });
});

test('QA01-P1-02: self-consistent rollback is undetectable with current snapshot-only persistence',async()=>{
 await withDb(async({path,open})=>{
  const {h,past}=seed();h.learn();const newer=h.s;
  const a=open();try{await a.restoreEmpty(backup(newer));}finally{a.close();}
  const raw=new DatabaseSync(path);try{raw.prepare('UPDATE snapshot SET payload=? WHERE id=1').run(JSON.stringify(past));}finally{raw.close();}
  const b=open();try{
   let rejected=false,result;
   try{result=await b.load();}catch{rejected=true;}
   console.log('QA01_ROLLBACK '+JSON.stringify({priorRevision:newer.revision,replacedRevision:past.revision,priorCredits:newer.world.credits,loadedRevision:result?.revision,loadedCredits:result?.world.credits,rejected}));
   assert.equal(rejected,true,'consistent historical prefix must be distinguished from latest committed head when trusted watermark survives');
  }finally{b.close();}
 });
});

test('QA01-P2-01: acknowledged retry alias can subsequently be used for a different command',()=>{
 const {h,c}=seed();const alias={...c,id:h.id('cmd')};
 assert.equal(h.commit(alias,0).status,'duplicate');
 assert.equal(h.s.commands.some(x=>x.command.id===alias.id),false);
 const before=h.s.revision;let rejected=false;
 try{h.commit({id:alias.id,kind:'end'});}catch{rejected=true;}
 let retryConflict=false;try{readback(h.s,alias,T);}catch(e){retryConflict=/command-id-conflict/.test(e.message);}
 console.log('QA01_ALIAS '+JSON.stringify({alias:alias.id,before,after:h.s.revision,reuseRejected:rejected,retryConflict}));
 assert.equal(rejected,true,'acknowledged command ID should be permanently bound or alternative IDs explicitly rejected');
});

test('QA01-P1-03: future clock acceptance can block all nonduplicate mutations after correction',()=>{
 const {h,c}=seed();
 h.now=T+30*DAY;h.end();const future=h.s.lastCommandAtMs;h.now=T;
 const start=h.make('start');let startBlocked=false,planBlocked=false;
 try{h.commit(start);}catch(e){startBlocked=/clock-rollback/.test(e.message);}
 try{plan(h.s,T);}catch(e){planBlocked=/clock-rollback/.test(e.message);}
 assert.equal(h.commit(c,0).status,'duplicate');
 console.log('QA01_CLOCK '+JSON.stringify({future,corrected:T,startBlocked,planBlocked}));
 // Characterization only: fail-closed rollback is intentional, trusted recovery not implemented.
 assert.equal(startBlocked,true);assert.equal(planBlocked,true);
});

test('QA01 positive control: coherent older backup works only on an empty destination',async()=>{
 await withDb(async({open})=>{
  const {h,past}=seed();h.learn();const db=open();
  try{await db.restoreEmpty(backup(h.s));await assert.rejects(db.restoreEmpty(backup(past)),/not-empty/);assert.deepEqual(await db.load(),h.s);}finally{db.close();}
 });
});

test('QA01 positive control: altered projections and incomplete suffix are rejected',()=>{
 const {h}=seed();h.learn();
 const bad=structuredClone(h.s);bad.commands.pop();bad.revision--;
 assert.throws(()=>validate(bad));assert.throws(()=>parseBackup(JSON.stringify({format:'wor12d-core-loop-synthetic',version:1,snapshot:bad})));
});
