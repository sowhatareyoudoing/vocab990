'use strict';
// Synthetic-only IDB prototype. Never opens production storage or keys.
const d=require('./domain.cjs'),old=require('../migration/migration-proof.cjs'),s341=require('../migration/reference/safety-v341.cjs'),s350=require('./reference/safety-v350.cjs');
const {assert,eq,canonical,verifyMeta,fields}=d;
const supplement=require('./supplement.cjs'),checkpoint=require('./verified-checkpoint.cjs');
const STORES={meta:'id',source:'id',cards:'cardId',events:'eventId',memory:'cardId',sessions:'id',claims:'cardId',daily:'id'};
const {transaction}=require('./idb-kernel.cjs');
const paged=require('./paged-replay.cjs'),frames=require('./frame-backup.cjs'),restore=require('./frame-restore.cjs'),transport=require('./byte-transport.cjs');
const sha=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
const safeName=n=>typeof n==='string'&&/^vocab990-adr017-fixture-[a-z0-9-]{1,60}$/.test(n);
function isolated(){assert(typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.protocol==='http:','isolated localhost only')}
async function prepare(input,words){
 fields(input,['fixture','raw','legacy','prev']);assert(input.fixture===true,'synthetic only');
 const raw=s341.parse(input.raw),reader=raw.appVersion==='3.5.0'?s350:s341;
 const v=reader.state(input.raw),digest=input.legacy===null?null:await sha(input.legacy);
 assert(v.migration.sourceDigest===digest,'legacy digest');if(input.legacy!==null)reader.parse(input.legacy);
 if(input.prev!==null){const p=reader.state(input.prev);assert(p.revision<v.revision&&p.migration.sourceDigest===digest,'previous snapshot')}
 const catalog=old.catalog(words),cards=d.cardCatalog(catalog,v.data);
 const backup=reader.backup(v.data,v.updatedAt);assert(eq(reader.imported(backup),v.data),'backup roundtrip');
 const source={id:'source',input,reader:reader.APP,rawHash:await sha(input.raw),legacyHash:digest,prevHash:input.prev===null?null:await sha(input.prev),backup,backupHash:await sha(backup),legacyData:v.data,sourceRevision:v.revision,catalog};
 return {source,cards,sourceHash:await sha(canonical(source))};
}
function openDatabase(name){
 isolated();assert(safeName(name),'fixture database name');
 return new Promise((ok,bad)=>{let done=false;const r=indexedDB.open(name,1);const timer=setTimeout(()=>{done=true;bad(Error('open timeout'))},15000);
  r.onupgradeneeded=e=>{if(done||e.oldVersion!==0){r.transaction.abort();return}for(const [n,keyPath] of Object.entries(STORES)){const s=r.result.createObjectStore(n,{keyPath});if(n==='events')s.createIndex('seq','seq',{unique:true});if(n==='memory')s.createIndex('due','state.due');if(n==='cards')s.createIndex('legacyDue','legacyDue')}};
  r.onblocked=()=>{clearTimeout(timer);done=true;bad(Error('open blocked'))};r.onerror=()=>{clearTimeout(timer);done=true;bad(r.error)};
  r.onsuccess=()=>{clearTimeout(timer);if(done){r.result.close();return}const db=r.result;db.onversionchange=()=>db.close();try{assert(db.version===1&&eq(Array.from(db.objectStoreNames).sort(),Object.keys(STORES).sort()),'schema');ok(db)}catch(e){db.close();bad(e)}};
 });
}
function connection(db,{readSource,isFenced}){
 assert(typeof readSource==='function'&&typeof isFenced==='function','adapters');
 let blocked=false,durability='unknown',pending=false,ready=false;
 const sourceGuard=s=>{assert(eq(readSource(),s.input)&&isFenced()===true,'source drift or fence missing')};
 const checkSource=s=>assert(eq(readSource(),s.input),'source drift');
 const tx=(names,mode,fn)=>transaction(db,names,mode,fn,v=>{durability=v});
 async function operation(fn){assert(!blocked&&!pending,'blocked or busy; reopen');pending=true;try{return await fn()}catch(e){blocked=true;throw e}finally{pending=false}}
 async function readMeta(a){const m=await a.get('meta','meta');assert(m,'not staged');assert(!await a.get('meta',restore.MARKER),'partial restore conflict');verifyMeta(m);return m}
 async function readGuard(a,m){const s=await a.get('source','guard');assert(s&&s.sourceHash===m.sourceHash,'guard metadata');return s}
 const allNames=Object.keys(STORES);
 async function stage(words){
  return operation(async()=>{const p=await prepare(readSource(),words);checkSource(p.source);
   const m=await tx(allNames,'readwrite',async a=>{assert(!await a.get('meta',restore.MARKER),'partial restore pending');const existing=await a.get('meta','meta');if(existing){verifyMeta(existing);assert(existing.sourceHash===p.sourceHash&&eq(await a.get('source','source'),p.source),'stage conflict');return existing}
    await a.add('source',p.source);await a.add('source',{id:'guard',input:p.source.input,sourceHash:p.sourceHash,unfinished:p.source.legacyData.session!==null});for(const c of p.cards)await a.add('cards',c);const meta=d.newMeta(p.sourceHash);await a.add('meta',meta);return meta});
   checkSource(p.source);await verifyPaged();ready=true;return m});
 }
 async function intent(expected){return operation(async()=>{const {m,s}=await tx(['meta','source'],'readwrite',async a=>{assert(ready,'validate first');const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(m.phase==='staged'&&m.revision===expected&&!s.unfinished,'activation blocked');const n={...m,phase:'intent',revision:1};await a.put('meta',n);return {m:n,s}});sourceGuard(s);return m})}
 async function activate(expected,at){return operation(async()=>{assert(d.time(at),'activation time');const {m,s}=await tx(['meta','source'],'readwrite',async a=>{assert(ready,'validate first');const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(m.revision===expected&&['intent','restore-staged'].includes(m.phase)&&!s.unfinished,'activation state');const n={...m,phase:'active',revision:2+m.seq,activationAt:m.phase==='restore-staged'?m.activationAt:at};verifyMeta(n);await a.put('meta',n);return {m:n,s}});sourceGuard(s);return m})}
 async function apply(expected,input,{fault=null}={}){
  return operation(async()=>{assert(ready,'validate first');const e=d.normalize(input);assert([null,'abort','quota','lost-ack'].includes(fault),'fault');
   const out=await tx(allNames,'readwrite',async a=>{const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(m.phase==='active','not active');
    const previous=await a.get('events',e.eventId);if(previous){assert(eq(previous.payload,e),'event ID conflict');return {meta:m,duplicate:true,source:s}}
    assert(expected===m.revision,'stale revision');const next=d.advance(m,e),session=e.sessionId?await a.get('sessions',e.sessionId):null;
    let card=null,prior=null,count=null;
    if(e.type==='start'){for(const id of e.cardIds){assert(await a.get('cards',id),'unknown card');assert(!await a.get('claims',id),'card owned by another session')} }
    if(e.type==='recall'){card=await a.get('cards',e.cardId);prior=await a.get('memory',e.cardId);count=await a.get('daily',d.day(e.at));assert((await a.get('claims',e.cardId))?.sessionId===e.sessionId,'ownership')}
    if(supplement.TYPES.includes(e.type)){
     const profile=await a.get('meta',supplement.PROFILE),c=e.cardId?await a.get('cards',e.cardId):null;
     const n=supplement.apply(e,profile??null,c,session,e.type==='observe'?(await a.get('claims',e.cardId))?.sessionId:null);
     await a.add('events',{eventId:e.eventId,seq:next.seq,payload:e});
     if(fault==='abort'||fault==='quota'){a.abort();throw Error('injected '+fault)}
     if(n)await a.put('meta',n);await a.del('meta',checkpoint.ID);await a.put('meta',next);
     return {meta:next,duplicate:false,source:s};
    }
    const change=d.transition(e,session,card,prior,count);
    if(e.type==='start')for(const id of e.cardIds)await a.add('claims',{cardId:id,sessionId:e.sessionId});
    if(e.type==='close')for(const id of session.cardIds){assert((await a.get('claims',id))?.sessionId===session.id,'ownership');await a.del('claims',id)}
    await a.add('events',{eventId:e.eventId,seq:next.seq,payload:e});
    if(fault==='abort'||fault==='quota'){a.abort();throw Error('injected '+fault)}
    await a.put('sessions',change.session);if(change.memory)await a.put('memory',change.memory);if(change.daily)await a.put('daily',change.daily);await a.del('meta',checkpoint.ID);await a.put('meta',next);
    return {meta:next,duplicate:false,source:s};
   });
   // Transaction complete is the only commit signal. Post-commit drift/ack loss blocks this handle.
   sourceGuard(out.source);if(fault==='lost-ack')throw Error('injected lost acknowledgement');
   return {meta:out.meta,duplicate:out.duplicate,durability};
  })
 }
 async function snapshot(){return tx(allNames,'readonly',async a=>{const m=await readMeta(a),source=await a.get('source','source');const guard=await readGuard(a,m);assert(eq(guard.input,source.input)&&guard.unfinished===(source.legacyData.session!==null),'guard/source mismatch');const out={meta:m,source,events:await a.events()};for(const [n,k] of Object.entries(STORES))if(!['meta','source','events'].includes(n))out[n]=d.ordered(await a.all(n),k);const profile=await a.get('meta',supplement.PROFILE);if(profile)out.profile=profile;return out})}
 async function verifyPaged(){
  const v=await tx(allNames,'readonly',async a=>{
   const meta=await readMeta(a),source=await a.get('source','source'),guard=await readGuard(a,meta);
   assert(eq(guard.input,source.input)&&guard.unfinished===(source.legacyData.session!==null),'guard/source mismatch');
   const cards=d.ordered(await a.all('cards'),'cardId');
   const r=await paged.scan(cards,meta,{count:await a.eventCount(),readPage:(after,limit)=>a.eventPage(after,limit)});
   const actual={};for(const n of ['sessions','memory','daily','claims'])actual[n]=d.ordered(await a.all(n),STORES[n]);
   const profile=await a.get('meta',supplement.PROFILE);if(profile)actual.profile=profile;
   paged.compareProjection(actual,r.projection);
   if(['active','restore-staged','intent'].includes(meta.phase))assert(!guard.unfinished,'unfinished legacy session');
   return {meta,source,cards,pages:r.pages,peakPage:r.peakPage,projection:r.projection,checkpoint:await a.get('meta',checkpoint.ID)};
  });
  // Hash/canonical source verification after the IDB transaction completes.
  const p=await prepare(v.source.input,v.source.catalog);
  assert(eq(v.source,p.source)&&v.meta.sourceHash===p.sourceHash&&eq(v.cards,p.cards),'source/catalog mismatch');
  if(v.checkpoint!==undefined)await checkpoint.verify(v.checkpoint,v.meta,v.projection,sha);
  return v;
 }
 async function status(){return operation(async()=>{const v=await verifyPaged();checkSource(v.source);if(v.meta.phase==='active')sourceGuard(v.source);ready=true;return v.meta})}
 async function saveCheckpoint(expected){return operation(async()=>{assert(ready,'validate first');const v=await verifyPaged();sourceGuard(v.source);assert(v.meta.revision===expected,'checkpoint stale revision');const record=await checkpoint.make(v.meta,v.projection,sha);await tx(['meta','source'],'readwrite',async a=>{const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(eq(m,v.meta),'checkpoint revision changed');await a.put('meta',record)});sourceGuard(v.source);return record})}
 async function preferences(){return operation(async()=>{assert(ready,'validate first');return tx(['meta','source'],'readonly',async a=>{const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(m.phase==='active','not active');return supplement.materialize((await a.get('source','source')).legacyData,await a.get('meta',supplement.PROFILE))})})}
 async function queryDue(at,limit=100){return operation(async()=>{assert(ready&&d.time(at)&&Number.isSafeInteger(limit)&&limit>=1&&limit<=1000,'due query');return tx(['meta','source','cards','memory'],'readonly',async a=>{const m=await readMeta(a),s=await readGuard(a,m);sourceGuard(s);assert(m.phase==='active','not active');const rows=(await a.due('memory','due',at,limit)).map(x=>({cardId:x.cardId,due:x.state.due,kind:'fsrs'}));for(const c of await a.due('cards','legacyDue',at,24))if(!await a.get('memory',c.cardId))rows.push({cardId:c.cardId,due:c.legacyDue,kind:'legacy'});return rows.sort((x,y)=>x.due-y.due||x.cardId.localeCompare(y.cardId)).slice(0,limit)})})}
 async function exportBackup(){
  // Rescue export is read-only and permitted on a blocked handle. No source mutation.
  const snap=await snapshot();await validateSnapshot(snap);const payload=canonical(snap);
  assert(new TextEncoder().encode(payload).length<=120*1024*1024,'export size');
  return canonical({format:'VOCAB990_ADR017_FIXTURE_BACKUP',version:d.VERSION,digest:await sha(payload),payload:snap});
 }
 async function restoreBackup(raw){return operation(async()=>{const b=d.strictParse(raw);fields(b,['format','version','digest','payload']);assert(b.format==='VOCAB990_ADR017_FIXTURE_BACKUP'&&b.version===d.VERSION&&b.digest===await sha(canonical(b.payload)),'backup integrity');
  const v=b.payload;await validateSnapshot(v);checkSource(v.source);assert(['active','restore-staged'].includes(v.meta.phase),'restore active backups only');
  const next={...v.meta,phase:'restore-staged'};
  await tx(allNames,'readwrite',async a=>{assert(!await a.get('meta',restore.MARKER),'partial restore pending');const existing=await a.get('meta','meta');if(existing){assert(eq(existing,next),'restore target not empty');const src=await a.get('source','source');assert(eq(src,v.source),'restore conflict');for(const n of Object.keys(STORES).filter(n=>!['meta','source'].includes(n))){const rows=n==='events'?await a.events():d.ordered(await a.all(n),STORES[n]);assert(eq(rows,v[n]),'restore conflict '+n)}assert(eq((await a.get('meta',supplement.PROFILE))??null,v.profile??null),'restore profile conflict');return}
   await a.add('source',v.source);await a.add('source',{id:'guard',input:v.source.input,sourceHash:v.meta.sourceHash,unfinished:v.source.legacyData.session!==null});for(const n of Object.keys(STORES).filter(n=>!['meta','source'].includes(n)))for(const row of v[n])await a.add(n,row);if(v.profile)await a.add('meta',v.profile);await a.add('meta',next)});
  checkSource(v.source);await verifyPaged();ready=true;return next})}
 async function* exportFrames(){
  const v=await verifyPaged(),header={format:frames.FORMAT,version:frames.VERSION,meta:v.meta,source:v.source,cards:v.cards};
  // No external awaits in a transaction: each page is a short readonly transaction pinned to the verified revision.
  const readPage=(after,limit)=>tx(['meta','events'],'readonly',async a=>{assert(eq(await readMeta(a),v.meta),'export revision changed');return a.eventPage(after,limit)});
  yield* frames.encode(header,{readPage,hash:sha});
 }
 async function restoreFrames(input){return operation(async()=>{
  const sink=restore.createSink({tx,names:allNames,prepare,checkSource});
  const next=await frames.decode(input,{hash:sha,sink});await verifyPaged();checkSource((await tx(['source'],'readonly',a=>a.get('source','source'))));ready=true;return next;
 })}
 async function exportFile(writable){return transport.writeFrames(exportFrames(),writable)}
 async function restoreFile(blob){return restoreFrames(transport.unpack(transport.blobChunks(blob)))}
 return {stage,intent,activate,apply,status,saveCheckpoint,preferences,queryDue,snapshot,exportBackup,restoreBackup,exportFrames,restoreFrames,exportFile,restoreFile,close:()=>db.close(),blocked:()=>blocked,durability:()=>durability};
}
async function validateSnapshot(v){
 fields(v,['meta','source','cards','events','sessions','memory','daily','claims',...(Object.hasOwn(v,'profile')?['profile']:[])]);verifyMeta(v.meta);assert(!Object.hasOwn(v,'profile')||v.profile!==null,'null profile');
 const p=await prepare(v.source.input,v.source.catalog);assert(eq(v.source,p.source)&&v.meta.sourceHash===p.sourceHash&&eq(v.cards,p.cards),'source/catalog mismatch');
 if(v.meta.phase==='staged'||v.meta.phase==='intent'){assert(v.events.length===0&&!Object.hasOwn(v,'profile')&&['sessions','memory','daily','claims'].every(n=>v[n].length===0),'staged invariant');return true}
 assert(v.source.legacyData.session===null,'unfinished legacy session');
 const r=d.replay(v.cards,v.events,v.meta.activationAt);assert(r.seq===v.meta.seq&&r.lastAt===v.meta.lastAt,'sequence mismatch');
 paged.compareProjection(v,r);
 return true;
}
async function open(name,adapters){return connection(await openDatabase(name),adapters)}
module.exports={open,prepare,validateSnapshot,sha,STORES};
