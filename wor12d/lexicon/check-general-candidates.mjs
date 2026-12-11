import {readdir,readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {candidateIdentity} from "./candidate-identity.mjs";

const load=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),"utf8"));
const app="../alpha07-review-candidate-01/";
const [pilot,...supplements]=await Promise.all(
  ["pilot-package.json","supplement-8.json","daily-16.json","beta-24.json"].map(name=>load(app+name))
);
const heads=new Set([
  ...pilot.cards.map(card=>card.content.cue.headword),
  ...supplements.flat().map(card=>card.headword)
].map(head=>head.normalize("NFKC").toLowerCase()));
const parts=new Set(["noun","verb","adjective","adverb"]);
const exampleKeys=new Set();
function checkEntry(entry){
  assert.ok(Array.isArray(entry)&&entry.length===6);
  assert.ok(entry.every(value=>typeof value==="string"&&value.trim()===value&&value.length>0));
  const [head,pos,meaning,example,translation,target]=entry;
  assert.match(head,/^[a-z]+(?:[- ][a-z]+)*$/);
  assert.ok(parts.has(pos),head+": part of speech");
  assert.ok(!heads.has(head),head+": duplicate headword");
  assert.match(meaning,/[가-힣]/);
  assert.match(translation,/[가-힣]/);
  assert.match(target,/^[A-Za-z]+(?:[- ][A-Za-z]+)*$/);
  assert.equal(target.toLowerCase(),head,head+": target must match the headword in these batches");
  const pattern=new RegExp("(?<![\\p{L}\\p{N}-])"+target+"(?![\\p{L}\\p{N}-])","giu");
  const hits=[...example.matchAll(pattern)];
  assert.equal(hits.length,1,head+": target must occur once as a whole expression");
  assert.equal(hits[0][0],target,head+": target capitalization must match the displayed example");
  const exampleKey=example.normalize("NFKC").toLowerCase().replace(/\s+/g," ");
  assert.ok(!exampleKeys.has(exampleKey),head+": duplicate English example");
  exampleKeys.add(exampleKey);
  heads.add(head);
}
const files=(await readdir(new URL(".",import.meta.url)))
  .filter(name=>/^general-candidates-\d+\.json$/.test(name)).sort();
const paths=[...new Set([...files,...process.argv.slice(2)].map(path=>new URL(path,import.meta.url).href))];
assert.ok(paths.length>0,"no candidate batches");
const pins=await load("./candidate-pins.json");
const occupied=new Set();
for(const {content:{identity:{lexemeId,senseId,provisionalCardId}}} of pilot.cards){
  for(const id of [lexemeId,senseId,provisionalCardId])occupied.add(id);
}
for(const {lexemeId,senseId} of supplements.flat()){
  for(const id of [lexemeId,senseId,"crd_"+senseId.slice(4)])occupied.add(id);
}
const namespaces=new Set();
for(const [file,{namespace,pin}] of Object.entries(pins)){
  assert.ok(files.includes(file),file+": missing pinned batch");
  assert.match(namespace,/^[0-9a-f]{4}$/);
  assert.ok(!namespaces.has(namespace),file+": reused ID namespace");
  namespaces.add(namespace);
  const bytes=await readFile(new URL(file,import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),pin,file+": pinned batch changed");
  const {entries}=JSON.parse(bytes.toString("utf8"));
  assert.equal(entries.length,12,file+": pinned batch size");
  for(const index of entries.keys()){
    for(const id of Object.values(candidateIdentity(namespace,index))){
      assert.ok(!occupied.has(id),file+": existing ID "+id);
      occupied.add(id);
    }
  }
}
let checked=0;
for(const path of paths){
  const batch=await load(path);
  assert.equal(batch.source,"original-in-repository",path);
  assert.equal(batch.review,"author-reviewed",path);
  assert.equal(batch.admission,"internal-candidate",path);
  assert.ok(Array.isArray(batch.entries)&&batch.entries.length>0,path);
  for(const [index,entry] of batch.entries.entries()){
    try{checkEntry(entry);checked++;}
    catch(error){
      console.error(`${path} [${index+1}]: ${error.message}`);
      process.exitCode=1;
    }
  }
}
console.log(`Checked ${checked} internal candidates in ${paths.length} batches against ${pilot.cards.length+supplements.flat().length} existing cards`);
