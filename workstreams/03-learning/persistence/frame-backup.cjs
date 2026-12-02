'use strict';
// ADR-017 frame-stream backup v1. Each input/output value is ONE JSON record, not arbitrary byte chunks.
// SHA-256 chain detects corruption, not malicious re-signing. Projection is reconstructed from raw history.
const d=require('./domain.cjs'),p=require('./paged-replay.cjs');
const {assert,fields,eq,canonical}=d;
const FORMAT='VOCAB990_ADR017_FRAME_BACKUP',VERSION=1,MAX_TOTAL=128*1024*1024;
const limits={header:48*1024*1024,page:4*1024*1024,footer:4096};
const bytes=s=>new TextEncoder().encode(s).length;
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function headerCheck(h){
 fields(h,['format','version','meta','source','cards']);
 assert(h.format===FORMAT&&h.version===VERSION,'stream version');d.verifyMeta(h.meta);
 assert(['active','restore-staged'].includes(h.meta.phase)&&h.source&&Array.isArray(h.cards)&&h.cards.length<=12000,'stream header');
}
async function seal(kind,body,prev,hash){
 const core={kind,prev,body},sum=await hash(canonical(core));
 assert(digest(sum),'hash contract');const raw=canonical({...core,digest:sum});
 assert(bytes(raw)<=limits[kind],'frame size');return {raw,digest:sum};
}
function budget(){let total=0;return raw=>{total+=bytes(raw);assert(total<=MAX_TOTAL,'stream total size');return total}}
async function* encode(header,{readPage,hash}){
 headerCheck(header);
 const charge=budget(),r=p.createReplay(header.cards,header.meta);
 let f=await seal('header',header,null,hash),prev=f.digest;charge(f.raw);yield f.raw;
 let pages=0;
 while(r.position()<header.meta.seq){
  const after=r.position(),events=await readPage(after,p.PAGE);
  assert(Array.isArray(events)&&events.length===Math.min(p.PAGE,header.meta.seq-after),'stream page length');
  r.push(events);f=await seal('page',{first:after+1,events},prev,hash);prev=f.digest;pages++;charge(f.raw);yield f.raw;
 }
 assert((await readPage(r.position(),p.PAGE)).length===0,'stream trailing rows');
 r.finish();f=await seal('footer',{pages,events:header.meta.seq},prev,hash);charge(f.raw);yield f.raw;
}
// Consumer must supply a staging sink. No activation occurs here. On any failure the sink must remain inactive.
async function decode(frames,{hash,sink}){
 assert(sink&&['begin','page','finish'].every(k=>typeof sink[k]==='function'),'restore sink');
 const charge=budget();let header=null,replay=null,prev=null,footer=null,pages=0,headerDigest=null;
 for await(const raw of frames){
  assert(footer===null&&typeof raw==='string'&&raw.length<=limits.header,'trailing or oversized frame');
  const total=charge(raw),f=d.strictParse(raw,limits.header);fields(f,['kind','prev','body','digest']);
  assert(Object.hasOwn(limits,f.kind)&&bytes(raw)<=limits[f.kind]&&digest(f.digest)&&f.prev===prev,'frame order or size');
  assert(f.digest===await hash(canonical({kind:f.kind,prev:f.prev,body:f.body})),'frame digest');
  if(header===null){
   assert(f.kind==='header','header required');headerCheck(f.body);header=f.body;headerDigest=f.digest;
   replay=p.createReplay(header.cards,header.meta);await sink.begin(header,headerDigest);
  }else if(f.kind==='page'){
   fields(f.body,['first','events']);const after=replay.position(),events=f.body.events;
   assert(f.body.first===after+1&&Array.isArray(events)&&events.length===Math.min(p.PAGE,header.meta.seq-after)&&events.length>0,'page boundary');
   replay.push(events);
   await sink.page({headerDigest,previous:prev,digest:f.digest,first:f.body.first,events});
   pages++;
  }else{
   assert(f.kind==='footer','duplicate header');
   fields(f.body,['pages','events']);assert(eq(f.body,{pages,events:header.meta.seq}),'footer counts');
   const result=replay.finish();footer={headerDigest,chain:prev,footerDigest:f.digest,projection:result.projection,header,pages,totalBytes:total};
  }
  prev=f.digest;
 }
 assert(footer!==null,'incomplete stream');
 // EOF must be seen BEFORE a staging sink may commit final metadata.
 return sink.finish(footer);
}
module.exports={FORMAT,VERSION,MAX_TOTAL,encode,decode,headerCheck};
