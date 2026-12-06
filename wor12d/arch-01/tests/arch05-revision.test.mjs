import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync,readFileSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {DatabaseSync} from "node:sqlite";import {createHash} from "node:crypto";
import {openRevisionJournal} from "../src/arch05-revision/sqlite.mjs";
import {openJournal} from "../src/arch05-journal/sqlite.mjs";
import {buildEvidence,applyRevision,contentProjection,projection} from "../src/arch05-revision/contract.mjs";
import {stage} from "../src/arch05-revision/transaction.mjs";
import {decodeContent,encodeContent,canonical,hash,sha256,ROLES,MANIFEST_VERSION} from "../../learning/revision-manifest.mjs";
import {harness,change,approvalsFor,T} from "./fixtures/arch05-revision-harness.mjs";
const cardId="crd_0000000000000001",sibling="crd_0000000000000100";
const unchanged=b=>change(b,{},"UNCHANGED");
const view=s=>({cards:s.cards,states:s.states,usedCardIds:s.usedCardIds,usedSenseIds:s.usedSenseIds,world:s.world,day:s.day,session:s.session,pending:s.pending,events:s.events,audits:s.audits,exposed:s.exposed,lastCommittedAtMs:s.lastCommittedAtMs,lastAcceptedAtMs:s.lastAcceptedAtMs});
const meaning=(h,id,newId,newSense)=>change(h.bytes(id),{card:{cardId:newId,senseId:newSense,contentRevision:1},content:{cue:"replacement "+id,answer:"replacement",acceptedAnswers:["replacement"]}},"MATERIAL","meaning");
test("actual B adapter matches exact independently authored golden wire vectors",()=>{
 const f=JSON.parse(readFileSync(new URL("../../learning/arch05-revision-vectors.json",import.meta.url),"utf8"));
 for(const [i,v] of f.vectors.entries()){
  const old=encodeContent(f.card,f.content),s={cards:[old],states:{},usedCardIds:[f.card.cardId],usedSenseIds:[f.card.senseId],revision:0,lastCommandAtMs:f.clock,commands:f.commands,pin:f.pin,revisions:[],pending:null};
  const ch=v.classification==="COMPATIBLE"?change(old,{card:{contentRevision:2},content:{displayNote:f.compatibleNote}}):unchanged(old);
  const manifest={version:MANIFEST_VERSION,mode:f.mode,decisionId:"rev_"+(i+1).toString(16).padStart(16,"0"),baseRevision:0,baseDigest:hash(projection(s)),changes:[ch]};
  const bytes=buildEvidence(s,manifest,[f.reason],f.priorJournalBoundary),approvals=ROLES.map(role=>({role,evidence:"arch05-evidence-sha256:"+sha256(bytes),signature:v.signatures[role]}));
  assert.equal(hash(manifest),v.manifestDigest);assert.equal(sha256(bytes),v.evidenceDigest);
  applyRevision(s,{manifest,evidenceBytes:bytes,approvals},f.clock+1,f.priorJournalBoundary);
  assert.equal(s.revisions[0].boundary,v.receiptBoundary);assert.equal(hash(contentProjection(s)),v.nextContentDigest);
 }
});
test("actual mixed journal: unchanged receipt, compatible memory, atomic sibling retirement, paid/zero/build, exact history",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-b-")),p=join(dir,"db"),opened=[];let now=T;
 const open=(p,o={})=>{const d=openRevisionJournal(p,{clock:()=>now,checkpointEvery:1,...o});opened.push(d);return d;};
 try{
 const db=open(p,{mode:"create"}),h=await harness(db);
 await h.doIt("start");await h.prep();const first=h.recall();assert.equal(first.event.cardId,cardId);await h.commit(first);
 now=T+600000;h.now=now;await h.prep();const stale=h.recall("good"),before=h.s,prior=await db.receipt(),u=await h.revision([unchanged(h.bytes(cardId))]);
 await h.commit(u);const ur=h.s.revisions[0];assert.deepEqual(view(h.s),view(before));assert.equal(ur.receipt.status,"unchanged");assert.equal(ur.receipt.priorJournalBoundary,prior.boundary);assert.equal(ur.receipt.previousReceiptBoundary,"0".repeat(64));assert.equal(ur.receipt.aggregateRevision,before.revision+1);
 assert.equal((await h.commit(u,0)).status,"duplicate");await assert.rejects(h.commit({...u,id:h.id("cmd")},0),/decision-id-conflict/);
 const compat=await h.revision([change(h.bytes(cardId),{card:{contentRevision:2},content:{displayNote:"verified synthetic note"}})]),oldMemory=h.s.states[cardId],preCompat=await db.receipt(),world=h.s.world;
 await h.commit(compat);assert.deepEqual(h.s.states[cardId],{...oldMemory,contentRevision:2});assert.deepEqual(h.s.revisions[1].archive[0].state,oldMemory);assert.deepEqual(h.s.world,world);assert.equal(h.s.pending,null);
 assert.equal(h.s.revisions[1].receipt.priorJournalBoundary,preCompat.boundary);assert.equal(h.s.revisions[1].receipt.previousReceiptBoundary,ur.boundary);assert.notEqual(preCompat.boundary,ur.boundary);
 await assert.rejects(h.commit(stale),/attempt-required/);await h.prep();const zero=h.recall("good");await h.commit(zero);assert.equal(h.s.world.credits,1);assert.equal(h.s.world.journal.length,2);
 const newSense="sen_0000000000000064",newCard="crd_0000000000000064",newSibling="crd_0000000000000065",m1=meaning(h,cardId,newCard,newSense),m2=meaning(h,sibling,newSibling,newSense);
 const pre=await db.exportBackup(),old=h.s,partial=await h.revision([m1]);await assert.rejects(h.commit(partial),/incomplete-sense-batch/);assert.equal(await db.exportBackup(),pre);
 const other=h.s.cards.find(b=>decodeContent(b).card.cardId==="crd_0000000000000002"),extra=change(other,{card:{contentRevision:2},content:{displayNote:"batch note"}});
 const m=await h.revision([m1,m2,extra]);await h.commit(m);assert.equal(h.s.states[cardId],undefined);assert.equal(h.s.states[newCard],undefined);assert.ok(h.s.usedCardIds.includes(cardId)&&h.s.usedCardIds.includes(sibling)&&h.s.usedCardIds.includes(newSibling));assert.ok(h.s.usedSenseIds.includes(newSense));assert.deepEqual(h.s.revisions[2].archive.find(x=>decodeContent(x.bytes).card.cardId===cardId).state,old.states[cardId]);assert.deepEqual(h.s.world,old.world);assert.equal((await h.commit(first,0)).status,"duplicate");assert.equal((await h.commit(zero,0)).status,"duplicate");assert.equal((await h.commit(compat,0)).status,"duplicate");
 for(let i=0;i<9;i++){await h.prep();await h.commit(h.recall("good"));}
 assert.equal(h.s.world.credits,10);await h.commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));assert.equal(h.s.world.credits,0);assert.equal(h.s.world.buildings.length,7);
 const raw=await db.exportBackup(),bundle=JSON.parse(raw),anchor=await db.receipt();assert.ok(bundle.paid.some(x=>x.cardId===cardId));assert.equal(bundle.records.filter(x=>x.decisionId).length,3);assert.ok(bundle.records.some(x=>JSON.parse(x.payload).statesDelete.includes(cardId)));
 assert.deepEqual(await open(p,{anchor}).load(),h.s);
 const target=open(join(dir,"restore"),{mode:"create"});assert.deepEqual(await target.restoreEmpty(raw,{anchor}),h.s);assert.equal((await target.execute(0,m)).status,"duplicate");
 assert.throws(()=>openJournal(p),/foreign-or-damaged-db/);const a=openJournal(join(dir,"A"),{mode:"create"});try{const oldA=await a.init();assert.throws(()=>open(join(dir,"A")),/foreign-or-damaged-db/);assert.deepEqual(await a.load(),oldA);}finally{a.close();}
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
test("authoritative both boundaries, exact signature bytes, rollback, revision CAS, guarded restore",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-bind-")),p=join(dir,"db"),opened=[];
 const open=(p,o={})=>{const d=openRevisionJournal(p,{clock:()=>T,checkpointEvery:1,...o});opened.push(d);return d;};
 try{
 const db=open(p,{mode:"create"}),h=await harness(db);await h.doIt("start");await h.prep();await h.commit(h.recall());
 const u=await h.revision([unchanged(h.bytes(cardId))]);await h.commit(u);const prior=h.s,raw=await db.exportBackup(),head=await db.receipt(),b=h.bytes(cardId),ch=change(b,{card:{contentRevision:2},content:{displayNote:"note"}});
 const wrong=await h.revision([ch],"f".repeat(64));await assert.rejects(h.commit(wrong),/evidence-binding/);
 const c=await h.revision([ch]),e=JSON.parse(c.evidenceBytes);e.previousReceiptBoundary="0".repeat(64);const bytes=canonical(e);
 await assert.rejects(h.commit({...c,evidenceBytes:bytes,approvals:approvalsFor(c.manifest,bytes)}),/evidence-binding/);
 await assert.rejects(h.commit({...c,approvals:c.approvals.map((a,i)=>i===0?{...a,signature:"00".repeat(64)}:a)}),/approval-signature/);assert.equal(await db.exportBackup(),raw);
 const fault=open(p,{afterWrite(){throw Error("injected");}});await assert.rejects(fault.execute(prior.revision,c),/injected/);assert.equal(await db.exportBackup(),raw);assert.equal(await db.readback(c),null);
 const other=open(p),rev=prior.revision;await h.commit(c);await assert.rejects(other.execute(rev,h.make("end")),/revision-conflict/);assert.equal((await other.execute(rev,c)).status,"duplicate");
 const good=JSON.parse(await db.exportBackup()),anchor=await db.receipt();
 // Rehash a deliberately signed FALSE prior-journal boundary and matching receipt/checkpoint.
 // The full replay must derive priorJournalBoundary from the chain, never from signed evidence alone.
 const base=JSON.parse(raw),bad=structuredClone(good),row=bad.records.at(-1),falseBoundary="f".repeat(64);
 const falseCommand={...wrong,id:c.id,manifest:{...wrong.manifest,decisionId:c.manifest.decisionId}};
 falseCommand.evidenceBytes=buildEvidence(prior,falseCommand.manifest,["synthetic evidence only"],falseBoundary);falseCommand.approvals=approvalsFor(falseCommand.manifest,falseCommand.evidenceBytes);
 const fake=stage(prior,falseCommand,rev,T,base.records.map(x=>x.previous),falseBoundary).snapshot,d=JSON.parse(row.payload);d.append.commands=[fake.commands.at(-1)];d.append.revisions=[fake.revisions.at(-1)];row.payload=JSON.stringify(d);
 const sha=x=>createHash("sha256").update(x,"utf8").digest("hex"),idx={ordinal:row.ordinal,commandId:row.commandId,eventId:row.eventId,worldId:row.worldId,decisionId:row.decisionId};row.digest=sha(JSON.stringify([bad.version,row.previous,idx,row.payload]));bad.head={ordinal:row.ordinal,boundary:row.digest};const payload=canonical(fake);bad.checkpoint={ordinal:row.ordinal,boundary:row.digest,payload,digest:sha(JSON.stringify([bad.version,row.ordinal,row.digest,payload]))};bad.marker={version:bad.version,status:"initialized",head:bad.head,checkpointDigest:bad.checkpoint.digest};
 const target=open(join(dir,"target"),{mode:"create"});await assert.rejects(target.restoreEmpty(JSON.stringify(bad)),/evidence-binding/);assert.equal(await target.load(),null);
 await assert.rejects(target.restoreEmpty(raw,{anchor}),/external-anchor-mismatch/);assert.deepEqual(await target.restoreEmpty(JSON.stringify(good),{anchor}),h.s);
 const sql=new DatabaseSync(p);sql.exec("DELETE FROM jguard");sql.close();await assert.rejects(db.execute(h.s.revision,h.make("end")),/missing-marker/);assert.throws(()=>open(p),/missing-marker/);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
