'use strict';
// ADR-017: bounded event-page replay, not a trusted persistent checkpoint.
// All pages and projection must be read from one consistent readonly snapshot.
const d=require('./domain.cjs'),supplemental=require('./supplement.cjs');
const {assert,fields,normalize,transition,ordered,verifyMeta,eq}=d;
const PAGE=256,MAX=250000;
function createReplay(cards,meta,pageSize=PAGE){
 verifyMeta(meta);
 assert(Number.isSafeInteger(pageSize)&&pageSize>=1&&pageSize<=PAGE,'page size');
 assert(Array.isArray(cards)&&cards.length<=12000,'catalog bound');
 const cardMap=new Map(cards.map(c=>[c.cardId,c]));
 assert(cardMap.size===cards.length,'duplicate card');
 const sessions=new Map(),memory=new Map(),daily=new Map(),claims=new Map(),ids=new Set();
 let seq=0,last=meta.activationAt,profile=null,failed=false,finished=false,pages=0,peakPage=0;
 function guard(){assert(!failed&&!finished,'replay closed')}
 function push(rows){
  guard();
  try{
   assert(Array.isArray(rows)&&rows.length>=1&&rows.length<=pageSize,'page bound');
   assert(seq+rows.length<=meta.seq&&seq+rows.length<=MAX,'excess events');
   for(const row of rows){
    fields(row,['eventId','seq','payload']);
    const e=normalize(row.payload);
    assert(row.eventId===e.eventId&&!ids.has(e.eventId)&&row.seq===seq+1&&e.at>=last,'event sequence');
    const s=sessions.get(e.sessionId);
    if(supplemental.TYPES.includes(e.type)){profile=supplemental.apply(e,profile,cardMap.get(e.cardId),s,claims.get(e.cardId));ids.add(e.eventId);seq++;last=e.at;continue}
    if(e.type==='start'){
     for(const id of e.cardIds)assert(cardMap.has(id)&&!claims.has(id),'card unavailable');
     for(const id of e.cardIds)claims.set(id,e.sessionId);
    }else if(e.type==='recall')assert(claims.get(e.cardId)===e.sessionId,'card ownership');
    const n=transition(e,s,cardMap.get(e.cardId),memory.get(e.cardId),daily.get(d.day(e.at)));
    if(e.type==='close')for(const id of s.cardIds){assert(claims.get(id)===s.id,'claim mismatch');claims.delete(id)}
    sessions.set(n.session.id,n.session);
    if(n.memory)memory.set(n.memory.cardId,n.memory);
    if(n.daily)daily.set(n.daily.id,n.daily);
    ids.add(e.eventId);seq++;last=e.at;
   }
   pages++;peakPage=Math.max(peakPage,rows.length);
  }catch(e){failed=true;throw e}
 }
 function finish(){
  guard();
  try{
   assert(seq===meta.seq&&(seq?last:null)===meta.lastAt,'sequence mismatch');
   const projection={sessions:ordered([...sessions.values()],'id'),memory:ordered([...memory.values()],'cardId'),daily:ordered([...daily.values()],'id'),claims:ordered([...claims].map(([cardId,sessionId])=>({cardId,sessionId})),'cardId'),lastAt:seq?last:null,seq,...(profile?{profile}:{})};
   finished=true;return {projection,pages,peakPage};
  }catch(e){failed=true;throw e}
 }
 return {push,finish,position:()=>seq};
}
// No crypto/network/timers inside this loop. IDB request promises only when used in a transaction.
async function scan(cards,meta,{readPage,count,pageSize=PAGE}){
 verifyMeta(meta);assert(typeof readPage==='function'&&count===meta.seq,'event count mismatch');
 const replay=createReplay(cards,meta,pageSize);
 while(replay.position()<meta.seq){
  const rows=await readPage(replay.position(),pageSize);
  assert(Array.isArray(rows)&&rows.length>0,'truncated event page');
  replay.push(rows);
 }
 const tail=await readPage(replay.position(),pageSize);
 assert(Array.isArray(tail)&&tail.length===0,'extra indexed events');
 return replay.finish();
}
function compareProjection(actual,expected){
 for(const n of ['sessions','memory','daily','claims'])assert(eq(actual[n],expected[n]),'replay mismatch '+n);
 assert(eq(actual.profile??null,expected.profile??null),'replay mismatch profile');
 return true;
}
module.exports={PAGE,createReplay,scan,compareProjection};
