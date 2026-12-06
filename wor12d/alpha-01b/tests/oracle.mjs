import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {openRevisionJournal} from "../../arch-01/src/arch05-revision/sqlite.mjs";
const dir=process.argv[2],raw=readFileSync(resolve(dir,"native-backup.json"),"utf8"),b=JSON.parse(raw);
const native=openRevisionJournal(resolve(dir,"native.sqlite"),{mode:"existing"});
try{const s=await native.load();assert.equal(await native.exportBackup(),raw);assert.equal(s.revision,32);assert.equal(s.events.length,10);assert.equal(s.world.credits,0);assert.equal(s.world.buildings.length,7);assert.equal(b.paid.length,10);assert.equal(s.world.ledger.length,11);assert.equal(s.world.journal.length,11);assert.equal(s.events[0].grade,"again");assert.equal(s.states[s.events[0].cardId].due,s.events[0].occurredAtMs+600000);assert.equal(s.states[s.events[0].cardId].D,6.4133);assert.equal(s.states[s.events[0].cardId].S,0.212);
}finally{native.close();}
let at=1796439600000;
const ref=openRevisionJournal(resolve(dir,"oracle.sqlite"),{mode:"create",clock:()=>at,checkpointEvery:128});
try{await ref.init();for(const [i,row] of b.records.entries()){
 const accepted=JSON.parse(row.payload).append.commands[0];at=1796439600000+i*1000+20;assert.equal(accepted.acceptedAtMs,at);
 const out=await ref.execute(i,accepted.command);assert.equal(out.status,"staged");
}
assert.equal(await ref.exportBackup(),raw);console.log("ALPHA01B_ORACLE_PASS exact native format502 rows, semantic replay, original Node independent replay, same backup bytes");
}finally{ref.close();}
