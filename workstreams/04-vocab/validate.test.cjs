"use strict";
const {validate}=require("./validate.cjs"), data=require("./catalog-candidate.json"),snapshot=require("./legacy-original.json");
const url=w=>"https://dictionary.cambridge.org/dictionary/english/"+w;
const tests=[];
function test(name,fn){try{if(!fn())throw Error("assertion");tests.push({name,result:"PASS"})}catch(e){tests.push({name,result:"FAIL",error:String(e)})}}
const copy=()=>JSON.parse(JSON.stringify(data))
function reject(mut){const c=copy();mut(c);return validate(c,snapshot).length>0}
test("valid staging",()=>validate(data,snapshot).length===0);
test("duplicate ID",()=>reject(c=>c.entries[25].id=c.entries[24].id));
test("normalized duplicate",()=>reject(c=>c.entries[25].headword="  ＳＣＨＥＤＵＬＥ "));
test("legacy mapping",()=>reject(c=>c.entries[0].headword="verify"));
test("empty translation",()=>reject(c=>c.entries[25].senses[0].examples[0].ko=" "));
test("missing source",()=>reject(c=>c.entries[25].senses[0].sources=[]));
test("wrong sense reference",()=>reject(c=>c.entries[25].senses[0].id="v999999:s01"));
test("frequency assertion",()=>reject(c=>c.entries[25].frequency=100));
test("count",()=>reject(c=>c.entries.pop()));
test("release blocked",()=>validate(data,snapshot,true).filter(e=>e.startsWith("release blocked")).length===100);
test("wrong source URL",()=>reject(c=>c.entries[25].senses[0].sources[0].url=url("other")));
test("missing IPA",()=>reject(c=>c.entries[25].ipa.us=""));
test("wrong visual reference",()=>reject(c=>c.entries[0].visual.id="v000002"));
console.log(JSON.stringify(tests,null,2));process.exitCode=tests.some(t=>t.result==="FAIL")?1:0;
