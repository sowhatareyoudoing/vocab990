import {readdir,readFile,writeFile} from "node:fs/promises";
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
const args=process.argv.slice(2);
const csvFlag=args.find(arg=>arg.startsWith("--review-csv="));
const reviewFlag=args.find(arg=>arg.startsWith("--check-review-csv="));
const carryFlag=args.find(arg=>arg.startsWith("--carry-review-csv="));
assert.ok(!carryFlag||csvFlag&&!reviewFlag,"--carry-review-csv requires --review-csv without --check-review-csv");
const extra=args.filter(arg=>arg!==csvFlag&&arg!==reviewFlag&&arg!==carryFlag);
assert.ok(extra.every(arg=>!arg.startsWith("--")),"unknown candidate-check option");
const paths=[...new Set([...files,...extra].map(path=>new URL(path,import.meta.url).href))];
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
const reviewRows=[];
for(const path of paths){
  const batch=await load(path);
  assert.equal(batch.source,"original-in-repository",path);
  assert.equal(batch.review,"author-reviewed",path);
  assert.equal(batch.admission,"internal-candidate",path);
  assert.ok(Array.isArray(batch.entries)&&batch.entries.length>0,path);
  for(const [index,entry] of batch.entries.entries()){
    try{
      checkEntry(entry);
      checked++;
      if(csvFlag||reviewFlag){
        const file=files.find(name=>new URL(name,import.meta.url).href===path);
        const batchPin=pins[file];
        if(batchPin){
          const {senseId}=candidateIdentity(batchPin.namespace,index);
          reviewRows.push([file,index+1,senseId,batchPin.pin,...entry,"",""]);
        }
      }
    }
    catch(error){
      console.error(`${path} [${index+1}]: ${error.message}`);
      process.exitCode=1;
    }
  }
}
console.log(`Checked ${checked} internal candidates in ${paths.length} batches against ${pilot.cards.length+supplements.flat().length} existing cards`);
const header=["Batch","Row","Sense ID","Batch SHA-256","Headword","Part of speech","Korean gloss",
    "English example","Korean translation","Highlighted expression","Independent review decision","Review notes"];
function spreadsheetText(value){
  const text=String(value);
  return /^[=+@\-\t\r\n]/.test(text)?"'"+text:text;
}
function parseReviewCsv(text){
  const source=text.replace(/^\uFEFF/,"");
  const field=/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|$)/y;
  const rows=[];
  let row=[];
  while(field.lastIndex<source.length){
    const match=field.exec(source);
    assert.ok(match,"invalid review CSV");
    row.push(match[1]===undefined?match[2]:match[1].replaceAll('""','"'));
    if(match[3]===","){
      if(field.lastIndex===source.length)row.push("");
      else continue;
    }
    rows.push(row);
    row=[];
  }
  return rows;
}
if((reviewFlag||carryFlag)&&!process.exitCode){
  const filename=(reviewFlag??carryFlag).slice((reviewFlag?"--check-review-csv=":"--carry-review-csv=").length);
  assert.ok(filename,"review CSV path required");
  const [columns,...rows]=parseReviewCsv(await readFile(filename,"utf8"));
  assert.deepEqual(columns,header,"wrong review columns");
  const expected=new Map(reviewRows.map(row=>[row[2],row]));
  const counts={pending:0,accept:0,revise:0,reject:0};
  for(const row of rows){
    const [,,senseId]=row;
    assert.ok(expected.has(senseId),senseId+": unknown or duplicate review row");
    assert.equal(row.length,header.length,senseId+": wrong column count");
    const pinned=expected.get(senseId);
    assert.deepEqual(row.slice(0,-2),pinned.slice(0,-2).map(spreadsheetText),senseId+": source fields changed");
    expected.delete(senseId);
    const decision=row.at(-2).trim()||"pending";
    assert.ok(["","accept","revise","reject"].includes(row.at(-2).trim()),senseId+": invalid decision");
    if(decision==="revise"||decision==="reject")assert.ok(row.at(-1).trim(),senseId+": review note required");
    if(carryFlag)pinned.splice(-2,2,row.at(-2).trim(),row.at(-1));
    counts[decision]++;
  }
  if(!carryFlag)assert.equal(expected.size,0,"review rows are missing");
  console.log("Review sheet matches pinned sources: "+JSON.stringify(counts));
}
if(csvFlag&&!process.exitCode){
  const filename=csvFlag.slice("--review-csv=".length);
  assert.ok(filename,"review CSV path required");
  const field=value=>'"'+spreadsheetText(value).replaceAll('"','""')+'"';
  const csv=[header,...reviewRows].map(row=>row.map(field).join(",")).join("\r\n");
  await writeFile(filename,"\uFEFF"+csv+"\r\n",{encoding:"utf8",flag:"wx"});
  console.log(`Exported ${reviewRows.length} pinned candidates for independent review`);
}
