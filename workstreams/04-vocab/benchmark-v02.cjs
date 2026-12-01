"use strict";
const {performance}=require("node:perf_hooks"),os=require("node:os"),assert=require("node:assert/strict"),{validate,parseStrict,toCSV,checkCSV,load}=require("./validate-v02.cjs");
const [d0,m0,l]=load(),clone=x=>JSON.parse(JSON.stringify(x));
const d=clone(d0),m=clone(m0);d.entries=d.entries.filter(r=>r.origin==="legacy");m.kind="synthetic";d.catalogVersion=m.catalogVersion="synthetic-4000-v1";m.count=4000;m.ledger={};
function letters(n){let s="";do{s=String.fromCharCode(97+n%26)+s;n=Math.floor(n/26)}while(n);return s}
for(let i=25;i<=4000;i++){const r=clone(d0.entries[24]);r.id="v"+String(i).padStart(6,"0");r.headword="fixture-"+letters(i);r.ipa.cmu=null;r.senses[0].id=r.id+":s01";r.senses[0].sources=[{name:"fixture",url:null,scope:"synthetic",status:"synthetic",accessed:null,evidence:"not linguistic evidence",level:"none"}];d.entries.push(r)}
for(const r of d.entries)m.ledger[r.id]={headword:r.headword,legacyId:r.legacyId??null,senses:r.senses.map(s=>s.id)};
const raw=JSON.stringify(d),csv=toCSV(d);
function run(){const t=performance.now(),parsed=parseStrict(raw),p=performance.now();assert.deepEqual(validate(parsed,m,l),[]);const v=performance.now();assert.deepEqual(checkCSV(parsed,csv),[]);return {parseMs:p-t,validateMs:v-p,csvMs:performance.now()-v}}
for(let i=0;i<3;i++)run();const samples=[];for(let i=0;i<10;i++){if(global.gc)global.gc();const before=process.memoryUsage(),t=run(),after=process.memoryUsage();samples.push({...t,heapDeltaBytes:after.heapUsed-before.heapUsed,rssBytes:after.rss})}
const summary={};for(const k of Object.keys(samples[0])){const a=samples.map(x=>x[k]).sort((a,b)=>a-b);summary[k]={median:(a[4]+a[5])/2,max:a[9]}}
assert.ok(validate(d,m,l,{release:true}).length);
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,logicalCPU:os.cpus().length,ramBytes:os.totalmem(),entries:4000,synthetic:3976,legacy:24,senses:d.entries.reduce((a,r)=>a+r.senses.length,0),jsonBytes:Buffer.byteLength(raw),csvBytes:Buffer.byteLength(csv),warmup:3,repeats:10,samples,summary,limit:"heap/RSS snapshots, not peak; Node host only; no iPhone guarantee"},null,2));
