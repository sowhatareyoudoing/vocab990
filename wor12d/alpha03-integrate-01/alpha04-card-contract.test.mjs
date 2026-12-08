import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import {createHash} from "node:crypto";
import catalog from "../lexicon/alpha04-refine-01/catalog.json" with {type:"json"};
import prior from "../lexicon/alpha03-pilot/catalog.json" with {type:"json"};
import plan from "../lexicon/alpha04-refine-01/sense-card-plan.json" with {type:"json"};
import {validateSyntheticDescriptors,exportRuntime} from "./alpha04-card-contract.mjs";
const sha=x=>createHash("sha256").update(x).digest("hex");
const values=r=>[r.headword,r.pos,r.senseScopeKo,r.meaningKo,r.example.en,r.example.ko];
test("exact frozen catalog, 48 IDs, 3 revised values, inactive plan",()=>{
 assert.equal(sha(fs.readFileSync(new URL("../lexicon/alpha04-refine-01/catalog.json",import.meta.url))),plan.catalogSha256);
 assert.equal(catalog.records.length,24);assert.equal(plan.records.length,24);assert.equal(plan.cardCount,0);assert.equal(plan.activation,false);assert.equal(catalog.releaseEligible,false);assert.equal(catalog.externalHosting,"HOLD");assert.equal(catalog.independentHuman,"NOT_RUN");
 const ids=new Set(),deltas=[];for(const r of catalog.records){const old=prior.records.find(x=>x.senseId===r.senseId),p=plan.records.find(x=>x.senseId===r.senseId);assert(old&&p);assert.equal(r.lexemeId,old.lexemeId);ids.add(r.lexemeId);ids.add(r.senseId);
 assert.equal(r.activation,false);assert.equal(r.rights,"HOLD");assert.equal(r.releaseStatus,"HOLD");assert.equal(r.pronunciation,null);assert.equal(r.cefr,null);assert.equal(r.frequency,null);assert.equal(p.lexemeId,r.lexemeId);assert.equal(p.lexicalDraftRevision,r.contentRevision);assert.equal(p.sourceRecordSha256,r.source.recordSha256);assert.equal(p.activation,false);assert.equal(p.cardId,null);assert.equal(p.cardContentRevision,null);assert.equal(p.acceptedAnswers,null);assert.equal(p.eligibility,"HOLD");for(const [k,v] of Object.entries(p.fieldPins))assert.equal(v,r.fieldReview[k].valueSha256);
 values(r).forEach((v,i)=>{if(v!==values(old)[i])deltas.push([r.headword,i,v])});}
 assert.equal(ids.size,48);assert.deepEqual(deltas.sort((a,b)=>a[0].localeCompare(b[0])),[["gentle",5,"화면을 닦을 때는 힘을 주지 말고 살살 닦으세요."],["narrow",5,"좁은 길을 따라 내려가면 호수가 나왔다."],["shelter",3,"피신처; 대피소"]]);
});
const id=(p,i)=>p+"_fa04"+i.toString(16).padStart(12,"0");
const row=(i=1)=>({lexemeId:id("lex",i),senseId:id("sen",i),cardId:id("crd",i),promptKind:"recognition",contentRevision:1});
test("synthetic mapping one sense to two prompt kinds, explicit nonactivation",()=>{const a=row(),b={...a,cardId:id("crd",2),promptKind:"production"};const result=validateSyntheticDescriptors([a,b]);assert.equal(result.count,2);assert.equal(result.active,false);assert(Object.isFrozen(result.descriptors[0]));assert.throws(exportRuntime,/HOLD/);});
test("reject duplicate cards, duplicate tasks, inconsistent sense/lexeme, old IDs, real sense IDs, invalid revision or extra fields",()=>{const a=row();assert.throws(()=>validateSyntheticDescriptors([a,a]),/duplicate-card/);assert.throws(()=>validateSyntheticDescriptors([a,{...a,cardId:id("crd",2)}]),/duplicate-task/);assert.throws(()=>validateSyntheticDescriptors([a,{...row(2),senseId:a.senseId}]),/sense-lexeme-conflict/);for(const b of [{...a,cardId:"crd_0000000000000001"},{...a,senseId:catalog.records[0].senseId},{...a,contentRevision:2},{...a,prompt:"real"}])assert.throws(()=>validateSyntheticDescriptors([b]));});
