'use strict';
// ADR-017 durable restore progress in the isolated database. Partial import has NO active meta.
const d=require('./domain.cjs'),p=require('./paged-replay.cjs'),supplement=require('./supplement.cjs');
const {assert,eq,fields}=d;
const MARKER='frame-progress';
const derived=['sessions','memory','daily','claims'];
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function checkpoint(m,header,headerDigest){
 fields(m,['id','headerDigest','meta','seq','chain']);
 assert(m.id===MARKER&&hex(m.headerDigest)&&m.headerDigest===headerDigest&&eq(m.meta,header.meta),'restore identity');
 assert(Number.isSafeInteger(m.seq)&&m.seq>=0&&m.seq<=header.meta.seq&&(m.seq===header.meta.seq||m.seq%p.PAGE===0)&&hex(m.chain),'restore checkpoint');
 if(m.seq===0)assert(m.chain===headerDigest,'initial chain');
 return m;
}
function createSink({tx,names,prepare,checkSource}){
 let h=null,hd=null,next=null;
 const guard=()=>({id:'guard',input:h.source.input,sourceHash:h.meta.sourceHash,unfinished:false});
 async function readBase(a){
  assert(eq(await a.get('source','source'),h.source)&&eq(await a.get('source','guard'),guard()),'restore source mismatch');
  assert(eq(d.ordered(await a.all('cards'),'cardId'),h.cards),'restore cards mismatch');
 }
 async function state(a){
  const current=await a.get('meta','meta'),mark=await a.get('meta',MARKER);
  if(current){assert(!mark&&eq(current,next),'restore target already active or different');return {complete:true,seq:current.seq}}
  assert(mark,'restore checkpoint missing');checkpoint(mark,h,hd);return {complete:false,seq:mark.seq,chain:mark.chain};
 }
 async function begin(header,headerDigest){
  assert(h===null&&hex(headerDigest),'restore begin');
  const prepared=await prepare(header.source.input,header.source.catalog);
  assert(eq(prepared.source,header.source)&&prepared.sourceHash===header.meta.sourceHash&&eq(prepared.cards,header.cards)&&header.source.legacyData.session===null,'restore source/catalog');
  h=header;hd=headerDigest;next={...h.meta,phase:'restore-staged'};d.verifyMeta(next);
  checkSource(h.source);
  await tx(names,'readwrite',async a=>{
   const m=await a.get('meta','meta'),mark=await a.get('meta',MARKER);
   checkSource(h.source);
   if(m||mark){const s=await state(a);await readBase(a);assert(await a.eventCount()===s.seq,'checkpoint event count');if(!s.complete){assert(!await a.get('meta',supplement.PROFILE),'partial profile');for(const n of derived)assert(await a.storeCount(n)===0,'partial projection')}return}
   for(const n of names)assert(await a.storeCount(n)===0,'restore target not empty');
   await a.add('source',h.source);await a.add('source',guard());for(const c of h.cards)await a.add('cards',c);
   await a.add('meta',{id:MARKER,headerDigest:hd,meta:h.meta,seq:0,chain:hd});
  });
  checkSource(h.source);
 }
 async function page(f){
  assert(h&&f.headerDigest===hd&&hex(f.previous)&&hex(f.digest),'restore page identity');
  const end=f.first+f.events.length-1;
  assert(Number.isSafeInteger(f.first)&&f.first>=1&&(f.first-1)%p.PAGE===0&&f.events.length===Math.min(p.PAGE,h.meta.seq-f.first+1)&&f.events.length>0,'restore page bounds');
  await tx(names,'readwrite',async a=>{
   checkSource(h.source);const s=await state(a);
   assert(await a.eventCount()===s.seq,'checkpoint event count');
   if(end<=s.seq){
    assert(eq(await a.eventPage(f.first-1,f.events.length),f.events),'restore prefix conflict');
    if(!s.complete&&end===s.seq)assert(s.chain===f.digest,'checkpoint chain mismatch');
    return;
   }
   assert(!s.complete&&s.seq===f.first-1&&s.chain===f.previous,'restore checkpoint conflict');
   for(const row of f.events)await a.add('events',row);
   await a.put('meta',{id:MARKER,headerDigest:hd,meta:h.meta,seq:end,chain:f.digest});
  });
  checkSource(h.source);
 }
 async function finish(f){
  assert(h&&f.headerDigest===hd&&eq(f.header,h)&&hex(f.footerDigest),'restore finish identity');
  await tx(names,'readwrite',async a=>{
   checkSource(h.source);const s=await state(a);await readBase(a);
   assert(s.seq===h.meta.seq&&(s.complete||s.chain===f.chain),'incomplete checkpoint');
   const r=await p.scan(h.cards,h.meta,{count:await a.eventCount(),readPage:(after,limit)=>a.eventPage(after,limit)});
   p.compareProjection(f.projection,r.projection);
   if(s.complete){
    const actual={};for(const n of derived)actual[n]=d.ordered(await a.all(n),n==='sessions'||n==='daily'?'id':'cardId');const profile=await a.get('meta',supplement.PROFILE);if(profile)actual.profile=profile;p.compareProjection(actual,r.projection);return;
   }
   for(const n of derived){assert(await a.storeCount(n)===0,'partial projection');for(const row of r.projection[n])await a.add(n,row)}
   assert(!await a.get('meta',supplement.PROFILE),'partial profile');if(r.projection.profile)await a.add('meta',r.projection.profile);
   await a.add('meta',next);await a.del('meta',MARKER);
  });
  checkSource(h.source);return next;
 }
 return {begin,page,finish};
}
module.exports={MARKER,createSink};
