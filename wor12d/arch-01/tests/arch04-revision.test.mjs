import test from "node:test";import assert from "node:assert/strict";import {webcrypto,sign} from "node:crypto";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";
import {validate,backup,parseBackup,stage,plan} from "../src/arch04-revision/transaction.mjs";
import {PUBLIC_DER,evidenceLabel} from "../src/arch04-revision/contract.mjs";
import {decodeContent,canonical,sha256,approvalMessage,hash,ROLES} from "../../learning/revision-manifest.mjs";
import {harness,change,signed,testKey,T} from "./fixtures/arch04-revision-harness.mjs";
import {openRevisionSqlite} from "../src/arch04-revision/sqlite.mjs";
test("interleaved actual recall/revision/retirement, archive, zero revision reward, old retry",()=>{
 const h=harness();h.doIt("start");h.prep();const first=h.recall();h.commit(first);const card=first.event.cardId,original=h.s.states[card];
 h.prep();const stale=h.recall();const b=h.s.cards.find(x=>decodeContent(x).card.cardId===card);
 const c=h.revision([change(b,{card:{contentRevision:2},content:{displayNote:"synthetic note"}})]);const before=h.s;
 h.commit(c);assert.equal(h.s.pending,null);assert.deepEqual(h.s.states[card],{...original,contentRevision:2});assert.deepEqual(h.s.revisions[0].archive[0].state,original);assert.deepEqual(h.s.world,before.world);assert.deepEqual(h.s.day,before.day);assert.deepEqual(h.s.session,before.session);
 assert.equal(h.commit(c,0).status,"duplicate");assert.equal(h.commit({...c,id:h.id("cmd")},0).status,"duplicate");assert.equal(h.commit(first,0).status,"duplicate");assert.throws(()=>h.commit(stale),/attempt-required/);
 h.now=T+600000;h.prep();const correction=h.recall("good");assert.equal(correction.event.contentRevision,2);h.commit(correction);assert.equal(h.s.world.credits,1);assert.equal(h.s.world.journal.length,2);
 const old=h.s.cards.find(x=>decodeContent(x).card.cardId===card),newCard="crd_0000000000000064",newSense="sen_0000000000000064";
 const material=h.revision([change(old,{card:{cardId:newCard,senseId:newSense,contentRevision:1},content:{cue:"synthetic replacement",answer:"replacement",acceptedAnswers:["replacement"]}},"MATERIAL","meaning")]);const previous=h.s;
 h.commit(material);assert.equal(h.s.states[card],undefined);assert.ok(h.s.usedCardIds.includes(card)&&h.s.usedCardIds.includes(newCard));assert.deepEqual(h.s.world,previous.world);assert.deepEqual(h.s.revisions[1].archive[0].state,previous.states[card]);assert.equal(h.commit(correction,0).status,"duplicate");
 const active=h.s.cards.find(x=>decodeContent(x).card.cardId===newCard);
 const reuse=h.revision([change(active,{card:{cardId:card,senseId:"sen_0000000000000065"},content:{displayNote:"reuse"}},"MATERIAL","meaning")]);assert.throws(()=>h.commit(reuse),/retired-card-reuse/);
 validate(h.s);assert.deepEqual(parseBackup(backup(h.s)),h.s);
});
test("evidence/signature/base binding, conservative compatible and HOLD, distinct Node/WebCrypto vectors",async()=>{
 const h=harness();h.doIt("start");const b=h.s.cards[0];
 assert.throws(()=>h.revision([change(b,{card:{contentRevision:2},content:{cue:"changed"}})]),/recall-impact-hold/);
 const c=h.revision([change(b,{card:{contentRevision:2},content:{displayNote:"note"}})]);
 assert.throws(()=>h.commit({...c,evidenceBytes:c.evidenceBytes.replace("synthetic evidence only","tampered evidence")}),/approval-evidence-binding/);
 assert.throws(()=>h.commit({...c,approvals:c.approvals.map((a,i)=>i===0?{...a,signature:"00".repeat(64)}:a)}),/approval-signature/);
 const hold=h.revision([change(b,{card:{contentRevision:2},content:{displayNote:"uncertain"}},"UNCERTAIN")]);assert.throws(()=>h.commit(hold),/revision-hold/);
 for(const [i,role] of ROLES.entries()){
 const msg=Buffer.from(approvalMessage(role,hash(c.manifest),evidenceLabel(c.evidenceBytes))),sig=Buffer.from(c.approvals[i].signature,"hex");
 const key=await webcrypto.subtle.importKey("spki",Buffer.from(PUBLIC_DER[role],"hex"),{name:"Ed25519"},false,["verify"]);
 assert.equal(await webcrypto.subtle.verify("Ed25519",key,sig,msg),true);assert.equal(await webcrypto.subtle.verify("Ed25519",key,sig,Buffer.from("different")),false);assert.deepEqual(sign(null,msg,testKey(i)),sig);
 assert.equal(Buffer.from(await webcrypto.subtle.digest("SHA-256",Buffer.from(c.evidenceBytes))).toString("hex"),sha256(c.evidenceBytes));
 }
 h.prep();assert.throws(()=>h.commit(c),/evidence-binding/);assert.equal(h.s.revisions.length,0);
 const fresh=h.revision([change(b,{card:{contentRevision:2},content:{displayNote:"note"}})]);h.commit(fresh);assert.equal(h.s.revisions.length,1);
 const bad=structuredClone(h.s);bad.revisions[0].evidenceDigest="0".repeat(64);assert.throws(()=>validate(bad),/projection/);
});
test("actual SQLite mixed revision CAS and rollback/reopen/backup restore",{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-rev-")),path=join(dir,"state.db"),opened=[];const clock=()=>T;const open=(p=path,o={})=>{const d=openRevisionSqlite(p,{clock,...o});opened.push(d);return d;};
 try{const h=harness();h.doIt("start");h.prep();h.commit(h.recall());const before=h.s,c=h.revision([change(before.cards[0],{card:{contentRevision:2},content:{displayNote:"note"}})]);
 const a=open();await a.restoreEmpty(backup(before));const f=open(path,{afterPut(){throw Error("injected");}});await assert.rejects(f.execute(before.revision,c),/injected/);assert.deepEqual(await a.load(),before);assert.equal(await a.readback(c),null);
 h.commit(c);const result=await a.execute(before.revision,c);assert.deepEqual(result.snapshot,h.s);const b=open();assert.equal((await b.readback(c)).status,"duplicate");await assert.rejects(b.execute(before.revision,h.make("end")),/revision-conflict/);assert.deepEqual(await b.load(),h.s);
 const target=open(join(dir,"restore.db"));assert.deepEqual(await target.restoreEmpty(backup(h.s)),h.s);await assert.rejects(target.restoreEmpty(backup(before)),/not-empty/);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
