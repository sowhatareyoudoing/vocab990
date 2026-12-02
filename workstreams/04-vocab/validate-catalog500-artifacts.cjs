"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {inputs,merged,csv,checkCSV,sha}=require("./validate-catalog500.cjs");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8"),json=n=>JSON.parse(read(n));
const a=inputs(),d=merged(a);
assert.equal(read("catalog500.json"),JSON.stringify(d),"merged JSON exact bytes");
assert.equal(read("catalog500.csv"),csv(d),"merged CSV exact bytes");checkCSV(d,read("catalog500.csv"));
const l=json("catalog500-lexical-results.json"),r=json("catalog500-existing-review.json");
const ids=new Map([...d.existingEntries.map(x=>[x.id,x.headword]),...d.newEntries.map(x=>[x.temporaryId,x.headword])]);
assert.equal(l.rows.length,500);assert.equal(new Set(l.rows.map(x=>x.id)).size,500);
for(const x of l.rows){assert.equal(ids.get(x.id),x.word);assert.equal(x.senseVerified,false);assert.equal(x.ipaUS,null)}
assert.equal(l.rows.filter(x=>x.cmuARPAbet?.length).length,500);
assert.equal(l.rows.filter(x=>Object.values(x.wordnetPOSOffsets).every(y=>y.length)).length,497);
assert.equal(l.sources.wordnet.sha256,"cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59");
assert.equal(l.sources.cmudict.sha256,"81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22");
const sense=new Map(d.existingEntries.flatMap(x=>x.senses.map(s=>[s.id,s.toeic.grade])));
const prop=new Map(d.existingProposals.map(x=>[x.proposalId,x.grade]));
assert.equal(r.existing.length,104);assert.equal(r.proposals.length,25);
for(const [items,map,key] of [[r.existing,sense,"id"],[r.proposals,prop,"proposalId"]]){
 assert.equal(new Set(items.map(x=>x[key])).size,map.size);
 for(const x of items){assert.equal(map.get(x[key]),x.originalGrade);assert.equal(x.qc,"review-needed");assert.equal(x.humanReviewed,false);if(x.proposedGrade!==x.originalGrade)assert(x.originalGrade==="U"&&x.proposedGrade==="D");}
}
console.log(JSON.stringify({status:"PASS",jsonHash:sha(read("catalog500.json")),csvHash:sha(read("catalog500.csv")),lexical:500,review:129,scope:"artifact parity and review bookkeeping, not linguistic certification"}));
