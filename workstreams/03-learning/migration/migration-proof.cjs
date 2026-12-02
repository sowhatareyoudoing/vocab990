'use strict';
// ADR-009 synthetic proof only. No browser APIs, filesystem, real storage keys or production activation.
const safety=require('./reference/safety-v341.cjs');
const {createJournal,restore,MODES}=require('../simulator/research-journal-v4.cjs');
const {assert}=require('../simulator/model-v2.cjs');
const VERSION='0.5.0-alpha.1',FORMAT='VOCAB990_SYNTHETIC_MIGRATION';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[null,Object.prototype].includes(Object.getPrototypeOf(x));
function exact(x,keys){assert(obj(x)&&same(Object.keys(x).sort(),keys.slice().sort()),'unexpected fields')}
const hash=(raw,digest)=>{if(raw===null)return null;assert(typeof raw==='string','raw type');const h=digest(raw);assert(typeof h==='string'&&/^[a-f0-9]{64}$/.test(h),'digest contract');return h};
const id=x=>typeof x==='string'&&/^v[0-9]{6}$/.test(x)&&x!=='v000000';
const sense=x=>typeof x==='string'&&/^fixture-[0-9]{6}-s[0-9]{2}$/.test(x);
const at=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
function catalog(raw){
 assert(Array.isArray(raw)&&raw.length>=24&&raw.length<=4000,'catalog size');
 const words=new Set(),senses=new Set(),out=[];
 for(const c of raw){
  exact(c,['wordId','headword','senseIds','retired']);
  assert(id(c.wordId)&&!words.has(c.wordId)&&typeof c.headword==='string'&&c.headword.length>0&&c.headword.length<=100&&typeof c.retired==='boolean','word identity');
  assert(Array.isArray(c.senseIds)&&c.senseIds.length>=1&&c.senseIds.length<=5,'sense mapping');
  for(const s of c.senseIds){assert(sense(s)&&!senses.has(s),'sense identity');senses.add(s)}
  words.add(c.wordId);out.push({wordId:c.wordId,headword:c.headword,senseIds:c.senseIds.slice().sort(),retired:c.retired});
 }
 for(let i=0;i<safety.IDS.length;i++){const w=out.find(c=>c.wordId===safety.IDS[i]);assert(w&&w.headword===safety.WORDS[i],'legacy identity mismatch')}
 return out.sort((a,b)=>a.wordId.localeCompare(b.wordId));
}
function prepare(source,mapping,digest){
 exact(source,['fixture','raw','legacy','prev']);
 assert(source.fixture===true&&typeof source.raw==='string'&&(source.legacy===null||typeof source.legacy==='string')&&(source.prev===null||typeof source.prev==='string'),'synthetic source required');
 const v=safety.state(source.raw),legacyDigest=hash(source.legacy,digest);
 assert(v.migration.sourceDigest===legacyDigest,'legacy digest mismatch');
 // Legacy may be a repaired historical input; parse and preserve, do not re-migrate it.
 if(source.legacy!==null)safety.parse(source.legacy);
 if(source.prev!==null){const p=safety.state(source.prev);assert(p.revision<v.revision&&p.migration.sourceDigest===legacyDigest,'previous snapshot mismatch')}
 const words=catalog(mapping),byId=new Map(words.map(c=>[c.wordId,c]));
 const legacyRows=Object.entries(v.data.r).sort(([a],[b])=>a.localeCompare(b)).map(([wordId,r])=>{
  const c=byId.get(wordId);assert(c,'unmapped word');
  // All historic evidence remains word-level, including one-to-many and retired targets.
  return {wordId,record:clone(r),classification:r.state==='known'?'unverified_word_claim':r.state==='learn'?'legacy_due_only':'unobserved',mapping:c.senseIds.length===1?'one-to-one':'ambiguous-word-only',retired:c.retired};
 });
 const backup=safety.backup(v.data,v.updatedAt);assert(same(safety.imported(backup),v.data),'backup round trip');
 return {format:FORMAT,version:VERSION,source:clone(source),digests:{raw:hash(source.raw,digest),legacy:legacyDigest,prev:hash(source.prev,digest),backup:hash(backup,digest)},sourceRevision:v.revision,legacyData:clone(v.data),legacyRows,catalog:words,backup,unfinishedSession:v.data.session!==null};
}
function activeSenses(p){return p.catalog.filter(w=>!w.retired&&w.senseIds.length===1).flatMap(w=>w.senseIds)}
function freshJournal(p){return createJournal(p.catalog.flatMap(w=>w.senseIds))}
function makeStage(p){const j=freshJournal(p);return {format:FORMAT,version:VERSION,phase:'staged',revision:0,prepared:p,activation:null,session:null,journal:j.export(),projection:j.state(),counts:{}}}
function validateRecord(r,digest){
 exact(r,['format','version','phase','revision','prepared','activation','session','journal','projection','counts']);
 assert(r.format===FORMAT&&r.version===VERSION&&['staged','active'].includes(r.phase),'record version');
 const p=prepare(r.prepared.source,r.prepared.catalog,digest);assert(same(p,r.prepared),'prepared mismatch');
 const j=restore(r.journal,p.catalog.flatMap(w=>w.senseIds)),records=j.records();
 const counts={};let cursor=0,expectedRevision=0;
 if(r.phase==='staged'){assert(r.activation===null&&r.session===null&&records.length===0,'stage invariant')}
 else{
  exact(r.activation,['at','backupConfirmed','oldWritersStopped']);assert(at(r.activation.at)&&r.activation.backupConfirmed===true&&r.activation.oldWritersStopped===true&&!p.unfinishedSession,'activation invariant');expectedRevision=1;
  if(r.session===null)assert(records.length===0,'orphan events');
  else{
   exact(r.session,['id','senseIds','modality','cursor']);
   assert(typeof r.session.id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(r.session.id)&&MODES.includes(r.session.modality)&&Array.isArray(r.session.senseIds)&&r.session.senseIds.length>0&&r.session.senseIds.length<=4000&&new Set(r.session.senseIds).size===r.session.senseIds.length,'session');
   const allowed=new Set(activeSenses(p));assert(r.session.senseIds.every(s=>allowed.has(s)),'unapproved sense');
   for(const {event:e,derived:d} of records){
    assert(e.kind==='observation'&&e.sessionId===r.session.id&&e.senseId===r.session.senseIds[cursor]&&e.modality===r.session.modality&&e.at>=r.activation.at&&d.grade!==null,'session observation');
    const day=new Date(e.at).toISOString().slice(0,10);assert(/^\d{4}-\d{2}-\d{2}$/.test(day),'UTC day');
    counts[day]=(counts[day]||0)+1;cursor++;
   }
   assert(r.session.cursor===cursor&&cursor<=r.session.senseIds.length,'cursor mismatch');
   expectedRevision+=1+cursor;
  }
 }
 assert(r.revision===expectedRevision&&same(r.projection,j.state())&&same(r.counts,counts),'derived state mismatch');
 return j;
}
// Object-copy CAS simulator. Failures after commit are deliberately ambiguous to caller.
function memoryBackend(){
 let value=null,fault=null;
 return {read(){if(fault==='read'){fault=null;throw Error('read failure')}return clone(value)},
  cas(expected,next){assert(same(value,expected),'CAS conflict');if(fault==='before'||fault==='quota'){const reason=fault;fault=null;throw Error(reason==='quota'?'simulated quota exceeded':'aborted before commit')}value=clone(next);if(fault==='after'){fault=null;throw Error('acknowledgement lost')}if(fault==='readback')fault='read';return true},
  failNext(x){assert(['read','before','quota','after','readback'].includes(x),'fault');fault=x},
  inspect:()=>clone(value),corruptForTest(fn){value=fn(clone(value))}};
}
// One staged/active record, one synthetic session; no rollback/delete API.
function controller({backend,readSource,digest}){
 assert(typeof readSource==='function'&&typeof digest==='function','adapters');
 let blocked=false;
 const sourceCheck=r=>assert(same(readSource(),r.prepared.source),'source drift');
 function load(){const r=backend.read();if(r!==null){validateRecord(r,digest);sourceCheck(r)}return r}
 function execute(fn){assert(!blocked,'blocked; explicit inspection and reopen required');try{return fn()}catch(e){blocked=true;throw e}}
 function publish(old,next){validateRecord(next,digest);sourceCheck(next);backend.cas(old,next);const actual=load();assert(same(actual,next),'readback mismatch');return clone(actual)}
 function stage(mapping){return execute(()=>{const old=load(),p=prepare(readSource(),mapping,digest);if(old!==null){assert(same(old.prepared,p),'staged identity conflict');return clone(old)}return publish(null,makeStage(p))})}
 function activate(expected,{backupConfirmed,oldWritersStopped,at:time}){return execute(()=>{const r=load();assert(r&&r.phase==='staged'&&r.revision===expected&&!r.prepared.unfinishedSession,'activation blocked');assert(backupConfirmed===true&&oldWritersStopped===true&&at(time),'explicit attestation required');return publish(r,{...r,phase:'active',revision:1,activation:{at:time,backupConfirmed:true,oldWritersStopped:true}})})}
 function start(expected,{id,senseIds,modality}){return execute(()=>{const r=load();assert(r&&r.phase==='active'&&r.revision===expected&&r.session===null,'session conflict');return publish(r,{...r,revision:r.revision+1,session:{id,senseIds:clone(senseIds),modality,cursor:0}})})}
 function append(expected,e){return execute(()=>{
  const r=load();assert(r&&r.phase==='active'&&r.session!==null,'session required');
  const j=restore(r.journal,r.prepared.catalog.flatMap(w=>w.senseIds));
  const result=j.append(e,j.revision());if(result.duplicate)return {duplicate:true,record:clone(r)};
  assert(r.revision===expected&&e.kind==='observation'&&e.sessionId===r.session.id&&e.senseId===r.session.senseIds[r.session.cursor]&&e.modality===r.session.modality&&e.at>=r.activation.at&&result.derived.grade!==null,'invalid recall or revision');
  const day=new Date(e.at).toISOString().slice(0,10),counts={...r.counts,[day]:(r.counts[day]||0)+1};
  const next={...r,revision:r.revision+1,session:{...r.session,cursor:r.session.cursor+1},journal:j.export(),projection:j.state(),counts};
  return {duplicate:false,record:publish(r,next)};
 })}
 return {stage,activate,start,append,read:()=>execute(load),blocked:()=>blocked,inspect:()=>backend.inspect()};
}
module.exports={VERSION,prepare,catalog,validateRecord,memoryBackend,controller};
