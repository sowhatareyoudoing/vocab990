'use strict';
const {schedule,assert}=require('./model-v2.cjs');
const VERSION='0.3.0',FORMAT='VOCAB990_SYNTHETIC_JOURNAL',MAX=200000;
const copy=x=>JSON.parse(JSON.stringify(x));
const obj=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const fields=(x,keys)=>assert(obj(x)&&Object.keys(x).sort().join(',')===keys.slice().sort().join(','),'invalid fields');
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const word=x=>typeof x==='string'&&/^v[0-9]{6}$/.test(x)&&x!=='v000000';
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
function createJournal(catalog,{retention=.9,dataset='synthetic-v1'}={}){
 assert(Array.isArray(catalog)&&catalog.length>0&&catalog.length<=10000&&catalog.every(word)&&new Set(catalog).size===catalog.length,'invalid catalog');
 assert(id(dataset)&&Number.isFinite(retention)&&retention>=.8&&retention<=.97,'invalid configuration');
 const ids=new Set(catalog),states=new Map(),seen=new Map(),entries=[],previous=new Map();
 const config={version:VERSION,model:'fsrs6-core-v0.2.0',policy:'10min-again-24h-floor-v1',dataset,retention,catalog:[...catalog].sort()};
 let lastAt=-1,active=0;
 function canonical(e){
   assert(obj(e),'event object');
   const base=['eventId','kind','at','sessionId'];
   if(e.kind==='recall'){
     fields(e,[...base,'wordId','prompt','rating','source','durationMs','attempted','revealed']);
     assert(ids.has(e.wordId)&&e.prompt==='en-ko'&&integer(e.rating,1,4),'invalid recall');
     assert(['binary','four-grade'].includes(e.source)&&(e.source!=='binary'||[1,3].includes(e.rating)),'rating source');
     assert(integer(e.durationMs,1,300000)&&e.attempted===true&&e.revealed===true,'attempt/reveal/duration');
     assert(id(e.eventId)&&id(e.sessionId)&&epoch(e.at),'identity/time');
     return {eventId:e.eventId,kind:e.kind,at:e.at,sessionId:e.sessionId,wordId:e.wordId,prompt:e.prompt,rating:e.rating,source:e.source,durationMs:e.durationMs,attempted:e.attempted,revealed:e.revealed};
   }
   assert(e.kind==='undo','event kind');
   fields(e,[...base,'targetId']);assert(id(e.eventId)&&id(e.sessionId)&&id(e.targetId)&&epoch(e.at),'undo identity/time');
   return {eventId:e.eventId,kind:e.kind,at:e.at,sessionId:e.sessionId,targetId:e.targetId};
 }
 function append(input,expectedRevision){
   const e=canonical(input),encoded=JSON.stringify(e);
   if(seen.has(e.eventId)){assert(seen.get(e.eventId)===encoded,'event ID conflict');return {duplicate:true,revision:entries.length}}
   assert(expectedRevision===entries.length,'stale revision');
   assert(entries.length<MAX&&e.at>=lastAt,'journal limit or clock rollback');
   // All validation and scheduling precede in-memory mutation. No durable storage or multi-writer lock.
   if(e.kind==='recall'){
     const before=states.get(e.wordId)??null;
     const after=schedule(before,e.rating,e.at,retention);
     previous.set(e.eventId,before);states.set(e.wordId,Object.freeze(after));active++;
   }else{
     const target=entries[entries.length-1];
     assert(target&&target.kind==='recall'&&target.eventId===e.targetId&&target.sessionId===e.sessionId,'only latest recall in same session may be undone');
     const before=previous.get(target.eventId);
     if(before===null)states.delete(target.wordId);else states.set(target.wordId,before);
     active--;
   }
   entries.push(Object.freeze(e));seen.set(e.eventId,encoded);lastAt=e.at;
   return {duplicate:false,revision:entries.length};
 }
 return {append,revision:()=>entries.length,activeCount:()=>active,get:wordId=>states.has(wordId)?{...states.get(wordId)}:null,
   export:()=>({format:FORMAT,config:copy(config),revision:entries.length,events:entries.map(e=>({...e}))}),
   state:()=>Object.fromEntries([...states.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,{...v}]))};
}
function restoreJournal(snapshot,expectedCatalog,expectedConfig={}){
 fields(snapshot,['format','config','revision','events']);
 assert(snapshot.format===FORMAT&&Array.isArray(snapshot.events)&&snapshot.events.length<=MAX&&snapshot.revision===snapshot.events.length,'invalid envelope');
 const cfg=snapshot.config;fields(cfg,['version','model','policy','dataset','retention','catalog']);
 const j=createJournal(expectedCatalog,expectedConfig);
 assert(JSON.stringify(j.export().config)===JSON.stringify({version:cfg.version,model:cfg.model,policy:cfg.policy,dataset:cfg.dataset,retention:cfg.retention,catalog:cfg.catalog}),'configuration mismatch');
 // Object input only. A production raw JSON parser, durable integrity and locking remain out of scope.
 for(const e of snapshot.events){const r=j.append(e,j.revision());assert(!r.duplicate,'duplicate in replay')}
 assert(j.revision()===snapshot.revision,'revision mismatch');return j;
}
module.exports={VERSION,createJournal,restoreJournal};
