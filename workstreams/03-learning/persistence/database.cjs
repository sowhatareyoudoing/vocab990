'use strict';
// Synthetic-only IDB prototype. Never opens production storage or keys.
const d=require('./domain.cjs'),old=require('../migration/migration-proof.cjs'),s341=require('../migration/reference/safety-v341.cjs'),s350=require('./reference/safety-v350.cjs');
const {assert,eq,canonical,verifyMeta,fields}=d;
const STORES={meta:'id',source:'id',cards:'cardId',events:'eventId',memory:'cardId',sessions:'id',claims:'cardId',daily:'id'};
const request=r=>new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
const sha=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
const safeName=n=>typeof n==='string'&&/^vocab990-adr017-fixture-[a-z0-9-]{1,60}$/.test(n);
function isolated(){assert(typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.protocol==='http:','isolated localhost only')}
async function prepare(input,words){
 fields(input,['fixture','raw','legacy','prev']);assert(input.fixture===true,'synthetic only');
 const raw=s341.parse(input.raw),reader=raw.appVersion==='3.5.0'?s350:s341;
 const v=reader.state(input.raw),digest=input.legacy===null?null:await sha(input.legacy);
 assert(v.migration.sourceDigest===digest,'legacy digest');if(input.legacy!==null)reader.parse(input.legacy);
 if(input.prev!==null){const p=reader.state(input.prev);assert(p.revision<v.revision&&p.migration.sourceDigest===digest,'previous snapshot')}
 const catalog=old.catalog(words),cards=d.cardCatalog(catalog);
 const backup=reader.backup(v.data,v.updatedAt);assert(eq(reader.imported(backup),v.data),'backup roundtrip');
 const source={id:'source',input,reader:reader.APP,rawHash:await sha(input.raw),legacyHash:digest,prevHash:input.prev===null?null:await sha(input.prev),backup,backupHash:await sha(backup),legacyData:v.data,sourceRevision:v.revision,catalog};
 return {source,cards,sourceHash:await sha(canonical(source))};
}
function openDatabase(name){
 isolated();assert(safeName(name),'fixture database name');
 return new Promise((ok,bad)=>{let done=false;const r=indexedDB.open(name,1);
  r.onupgradeneeded=()=>{if(r.oldVersion!==0){r.transaction.abort();return}for(const [n,keyPath] of Object.entries(STORES)){const s=r.result.createObjectStore(n,{keyPath});if(n==='events')s.createIndex('seq','seq',{unique:true})}};
  r.onblocked=()=>{done=true;bad(Error('open blocked'))};r.onerror=()=>{done=true;bad(r.error)};
  r.onsuccess=()=>{if(done){r.result.close();return}const db=r.result;db.onversionchange=()=>db.close();try{assert(db.version===1&&eq(Array.from(db.objectStoreNames).sort(),Object.keys(STORES).sort()),'schema');ok(db)}catch(e){db.close();bad(e)}};
 });
}
function connection(db,{readSource,isFenced}){
 assert(typeof readSource==='function'&&typeof isFenced==='function','adapters');
 let blocked=false,durability='unknown',pending=false;
 const sourceGuard=s=>{assert(eq(readSource(),s.input)&&isFenced()===true,'source drift or fence missing')};
 const checkSource=s=>assert(eq(readSource(),s.input),'source drift');
 async function tx(names,mode,fn){
  let t;if(mode==='readwrite'){try{t=db.transaction(names,mode,{durability:'strict'})}catch(e){if(!(e instanceof TypeError))throw e;t=db.transaction(names,mode)}durability=t.durability??'unsupported'}else t=db.transaction(names,mode);
  const finished=new Promise((ok,bad)=>{t.oncomplete=ok;t.onabort=()=>bad(t.error||Error('transaction aborted'));t.onerror=()=>{}});
  // Install a rejection handler immediately; requests below can reject before completion.
  finished.catch(()=>{});
  const api={get:(s,k)=>request(t.objectStore(s).get(k)),put:(s,v)=>request(t.objectStore(s).put(v)),add:(s,v)=>request(t.objectStore(s).add(v)),del:(s,k)=>request(t.objectStore(s).delete(k)),all:s=>request(t.objectStore(s).getAll()),events:()=>request(t.objectStore('events').index('seq').getAll()),abort:()=>t.abort()};
  try{const result=await fn(api);await finished;return result}catch(e){try{t.abort()}catch{}try{await finished}catch{}throw e}
 }
 async function operation(fn){assert(!blocked&&!pending,'blocked or busy; reopen');pending=true;try{return await fn()}catch(e){blocked=true;throw e}finally{pending=false}}
 async function readMeta(a){const m=await a.get('meta','meta');assert(m,'not staged');verifyMeta(m);return m}
 const allNames=Object.keys(STORES);
 async function stage(words){
  return operation(async()=>{const p=await prepare(readSource(),words);checkSource(p.source);
   const m=await tx(allNames,'readwrite',async a=>{const existing=await a.get('meta','meta');if(existing){verifyMeta(existing);assert(existing.sourceHash===p.sourceHash&&eq(await a.get('source','source'),p.source),'stage conflict');return existing}
    await a.add('source',p.source);for(const c of p.cards)await a.add('cards',c);const meta=d.newMeta(p.sourceHash);await a.add('meta',meta);return meta});
   checkSource(p.source);return m});
 }
 async function intent(expected){return operation(async()=>{const {m,s}=await tx(['meta','source'],'readwrite',async a=>{const m=await readMeta(a),s=await a.get('source','source');sourceGuard(s);assert(m.phase==='staged'&&m.revision===expected&&s.legacyData.session===null,'activation blocked');const n={...m,phase:'intent',revision:1};await a.put('meta',n);return {m:n,s}});sourceGuard(s);return m})}
 async function activate(expected,at){return operation(async()=>{assert(d.time(at),'activation time');const {m,s}=await tx(['meta','source'],'readwrite',async a=>{const m=await readMeta(a),s=await a.get('source','source');sourceGuard(s);assert(m.revision===expected&&['intent','restore-staged'].includes(m.phase)&&s.legacyData.session===null,'activation state');const n={...m,phase:'active',revision:2+m.seq,activationAt:m.phase==='restore-staged'?m.activationAt:at};verifyMeta(n);await a.put('meta',n);return {m:n,s}});sourceGuard(s);return m})}
 async function apply(expected,input,{fault=null}={}){
  return operation(async()=>{const e=d.normalize(input);
   const out=await tx(allNames,'readwrite',async a=>{const m=await readMeta(a),s=await a.get('source','source');sourceGuard(s);assert(m.phase==='active','not active');
    const previous=await a.get('events',e.eventId);if(previous){assert(eq(previous.payload,e),'event ID conflict');return {meta:m,duplicate:true,source:s}}
    assert(expected===m.revision,'stale revision');const next=d.advance(m,e),session=await a.get('sessions',e.sessionId);
    let card=null,prior=null,count=null;
    if(e.type==='start'){for(const id of e.cardIds){assert(await a.get('cards',id),'unknown card');assert(!await a.get('claims',id),'card owned by another session')} }
    if(e.type==='recall'){card=await a.get('cards',e.cardId);prior=await a.get('memory',e.cardId);count=await a.get('daily',d.day(e.at));assert((await a.get('claims',e.cardId))?.sessionId===e.sessionId,'ownership')}
    const change=d.transition(e,session,card,prior,count);
    if(e.type==='start')for(const id of e.cardIds)await a.add('claims',{cardId:id,sessionId:e.sessionId});
    if(e.type==='close')for(const id of session.cardIds){assert((await a.get('claims',id))?.sessionId===session.id,'ownership');await a.del('claims',id)}
    await a.add('events',{eventId:e.eventId,seq:next.seq,payload:e});
    if(fault==='abort'||fault==='quota'){a.abort();throw Error('injected '+fault)}
    await a.put('sessions',change.session);if(change.memory)await a.put('memory',change.memory);if(change.daily)await a.put('daily',change.daily);await a.put('meta',next);
    return {meta:next,duplicate:false,source:s};
   });
   // Transaction complete is the only commit signal. Post-commit drift/ack loss blocks this handle.
   sourceGuard(out.source);if(fault==='lost-ack')throw Error('injected lost acknowledgement');
   return {meta:out.meta,duplicate:out.duplicate,durability};
  })
 }
 async function snapshot(){return tx(allNames,'readonly',async a=>{const m=await readMeta(a),source=await a.get('source','source');const out={meta:m,source,events:await a.events()};for(const [n,k] of Object.entries(STORES))if(!['meta','source','events'].includes(n))out[n]=d.ordered(await a.all(n),k);return out})}
 async function status(){return operation(async()=>{const v=await tx(['meta','source'],'readonly',async a=>({meta:await readMeta(a),source:await a.get('source','source')}));checkSource(v.source);if(v.meta.phase==='active')sourceGuard(v.source);return v.meta})}
 async function exportBackup(){
  // Rescue export is read-only and permitted on a blocked handle. No source mutation.
  const snap=await snapshot();await validateSnapshot(snap);const payload=canonical(snap);
  assert(new TextEncoder().encode(payload).length<=120*1024*1024,'export size');
  return canonical({format:'VOCAB990_ADR017_FIXTURE_BACKUP',version:d.VERSION,digest:await sha(payload),payload:snap});
 }
 async function restoreBackup(raw){return operation(async()=>{const b=d.strictParse(raw);fields(b,['format','version','digest','payload']);assert(b.format==='VOCAB990_ADR017_FIXTURE_BACKUP'&&b.version===d.VERSION&&b.digest===await sha(canonical(b.payload)),'backup integrity');
  const v=b.payload;await validateSnapshot(v);checkSource(v.source);assert(['active','restore-staged'].includes(v.meta.phase),'restore active backups only');
  const next={...v.meta,phase:'restore-staged'};
  await tx(allNames,'readwrite',async a=>{const existing=await a.get('meta','meta');if(existing){assert(eq(existing,next),'restore target not empty');const src=await a.get('source','source');assert(eq(src,v.source),'restore conflict');for(const n of Object.keys(STORES).filter(n=>!['meta','source'].includes(n))){const rows=n==='events'?await a.events():d.ordered(await a.all(n),STORES[n]);assert(eq(rows,v[n]),'restore conflict '+n)}return}
   await a.add('source',v.source);for(const n of Object.keys(STORES).filter(n=>!['meta','source'].includes(n)))for(const row of v[n])await a.add(n,row);await a.add('meta',next)});
  checkSource(v.source);return next})}
 return {stage,intent,activate,apply,status,snapshot,exportBackup,restoreBackup,close:()=>db.close(),blocked:()=>blocked,durability:()=>durability};
}
async function validateSnapshot(v){
 fields(v,['meta','source','cards','events','sessions','memory','daily','claims']);verifyMeta(v.meta);
 const p=await prepare(v.source.input,v.source.catalog);assert(eq(v.source,p.source)&&v.meta.sourceHash===p.sourceHash&&eq(v.cards,p.cards),'source/catalog mismatch');
 if(v.meta.phase==='staged'||v.meta.phase==='intent'){assert(v.events.length===0&&['sessions','memory','daily','claims'].every(n=>v[n].length===0),'staged invariant');return true}
 assert(v.source.legacyData.session===null,'unfinished legacy session');
 const r=d.replay(v.cards,v.events,v.meta.activationAt);assert(r.seq===v.meta.seq&&r.lastAt===v.meta.lastAt,'sequence mismatch');
 for(const n of ['sessions','memory','daily','claims'])assert(eq(v[n],r[n]),'replay mismatch '+n);
 return true;
}
async function open(name,adapters){return connection(await openDatabase(name),adapters)}
module.exports={open,prepare,validateSnapshot,sha,STORES};
