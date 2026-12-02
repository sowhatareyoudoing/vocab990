'use strict';
// ADR-017 isolated synthetic domain; no production IDs or writes.
const {schedule,R,DAY,assert}=require('../simulator/model-v2.cjs');
const supplemental=require('./supplement.cjs');
const VERSION='0.5.0-alpha.2',MODEL='fsrs6-core-v0.2.0',POLICY='binary-due-first-v1';
const MODES=['orthographic_semantic','auditory_semantic','productive_form'];
const token=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(s);
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=253402300799999;
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&[null,Object.prototype].includes(Object.getPrototypeOf(o));
const eq=(a,b)=>canonical(a)===canonical(b);
function canonical(x){if(x===null||typeof x==='boolean'||typeof x==='string')return JSON.stringify(x);if(typeof x==='number'){assert(Number.isFinite(x),'nonfinite');return JSON.stringify(x)}if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';assert(plain(x),'object');return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'}
function fields(o,k){assert(plain(o)&&eq(Object.keys(o).sort(),k.slice().sort()),'fields')}
function cardCatalog(words,legacyData){
 const out=[];for(const w of words)if(!w.retired&&w.senseIds.length===1){
  const senseId=w.senseIds[0];for(const modality of MODES)out.push({cardId:senseId+'-'+modality,wordId:w.wordId,senseId,modality,task:'free_recall',legacyDue:modality==='orthographic_semantic'&&legacyData.r[w.wordId]?.state==='learn'?legacyData.r[w.wordId].due:null});
 }
 return out.sort((a,b)=>a.cardId.localeCompare(b.cardId));
}
function normalize(input){
 if(supplemental.TYPES.includes(input?.type))return JSON.parse(canonical(supplemental.normalize(input)));
 assert(plain(input)&&token(input.eventId)&&token(input.sessionId)&&time(input.at),'identity/time');
 const base=['eventId','type','sessionId','at'];
 if(input.type==='start'){fields(input,[...base,'cardIds']);assert(Array.isArray(input.cardIds)&&input.cardIds.length>0&&input.cardIds.length<=100&&new Set(input.cardIds).size===input.cardIds.length&&input.cardIds.every(token),'session cards')}
 else if(input.type==='close'){fields(input,base)}
 else{
  assert(input.type==='recall','command');
  fields(input,[...base,'cardId','assessment','responseMode','correct','attempted','hintUsed','revealedBeforeResponse','reason']);
  assert(token(input.cardId)&&['objective','self'].includes(input.assessment)&&['typed','spoken','mental'].includes(input.responseMode)&&typeof input.correct==='boolean'&&input.attempted===true&&input.hintUsed===false&&input.revealedBeforeResponse===false&&['new','review','relearn','known_audit'].includes(input.reason),'eligible unaided recall only');
  assert(input.assessment!=='objective'||input.responseMode!=='mental','objective source');
 }
 return JSON.parse(canonical(input));
}
function newMeta(sourceHash){return {id:'meta',version:VERSION,model:MODEL,policy:POLICY,retention:.9,revision:0,seq:0,phase:'staged',sourceHash,lastAt:null,activationAt:null}}
function verifyMeta(m){fields(m,['id','version','model','policy','retention','revision','seq','phase','sourceHash','lastAt','activationAt']);assert(m.id==='meta'&&m.version===VERSION&&m.model===MODEL&&m.policy===POLICY&&m.retention===.9&&['staged','intent','active','restore-staged'].includes(m.phase)&&Number.isSafeInteger(m.revision)&&m.revision>=0&&Number.isSafeInteger(m.seq)&&m.seq>=0&&typeof m.sourceHash==='string'&&/^[a-f0-9]{64}$/.test(m.sourceHash),'meta version');assert(m.revision===(m.phase==='staged'?0:m.phase==='intent'?1:2+m.seq)&&m.seq<=250000,'revision invariant');assert((m.phase==='active'||m.phase==='restore-staged')?time(m.activationAt):m.activationAt===null,'activation');assert(m.seq===0?m.lastAt===null:time(m.lastAt)&&m.lastAt>=m.activationAt,'last time');assert(!['staged','intent'].includes(m.phase)||m.seq===0,'inactive sequence')}
const day=at=>new Date(at).toISOString().slice(0,10);
function advance(meta,e){verifyMeta(meta);assert(meta.phase==='active'&&meta.seq<250000&&e.at>=meta.activationAt&&(meta.lastAt===null||e.at>=meta.lastAt),'phase/time/limit');return {...meta,revision:meta.revision+1,seq:meta.seq+1,lastAt:e.at}}
function transition(e,session,card,prior,count){
 if(e.type==='start'){assert(!session,'session exists');return {session:{id:e.sessionId,cardIds:e.cardIds,cursor:0,status:'open',startedAt:e.at},memory:null,daily:null}}
 assert(session&&session.status==='open','session closed or missing');
 if(e.type==='close')return {session:{...session,status:'closed',closedAt:e.at},memory:null,daily:null};
 assert(card&&session.cardIds[session.cursor]===e.cardId,'stale cursor/card');
 const grade=e.correct?3:1,next=schedule(prior?.state??null,grade,e.at,.9),d=day(e.at);
 assert(!count||Number.isSafeInteger(count.count)&&count.count>=0&&count.count<Number.MAX_SAFE_INTEGER,'daily count');
 return {session:{...session,cursor:session.cursor+1},memory:{cardId:e.cardId,state:next,model:MODEL,assessment:e.assessment},daily:{id:d,count:(count?.count??0)+1}};
}
function ordered(rows,key){return rows.slice().sort((a,b)=>String(a[key]).localeCompare(String(b[key])))}
function replay(cards,events,activationAt){
 const cardMap=new Map(cards.map(c=>[c.cardId,c])),sessions=new Map(),memory=new Map(),daily=new Map(),claims=new Map(),ids=new Set();
 assert(cardMap.size===cards.length&&events.length<=250000&&time(activationAt),'replay bounds');
 let last=activationAt,seq=0,profile=null;
 for(const row of events){fields(row,['eventId','seq','payload']);const e=normalize(row.payload);assert(row.eventId===e.eventId&&!ids.has(row.eventId)&&row.seq===++seq&&e.at>=last,'event sequence');ids.add(row.eventId);last=e.at;
  const s=sessions.get(e.sessionId);
  if(supplemental.TYPES.includes(e.type)){profile=supplemental.apply(e,profile,cardMap.get(e.cardId),s,claims.get(e.cardId));continue}
  if(e.type==='start'){for(const id of e.cardIds)assert(cardMap.has(id)&&!claims.has(id),'card unavailable');for(const id of e.cardIds)claims.set(id,e.sessionId)}
  else if(e.type==='recall')assert(claims.get(e.cardId)===e.sessionId,'card ownership');
  const next=transition(e,s,cardMap.get(e.cardId),memory.get(e.cardId),daily.get(day(e.at)));
  if(e.type==='close')for(const id of s.cardIds){assert(claims.get(id)===s.id,'claim mismatch');claims.delete(id)}
  sessions.set(next.session.id,next.session);if(next.memory)memory.set(next.memory.cardId,next.memory);if(next.daily)daily.set(next.daily.id,next.daily);
 }
 return {sessions:ordered([...sessions.values()],'id'),memory:ordered([...memory.values()],'cardId'),daily:ordered([...daily.values()],'id'),claims:ordered([...claims].map(([cardId,sessionId])=>({cardId,sessionId})),'cardId'),lastAt:seq?last:null,seq,...(profile?{profile}:{})};
}
// Bounded duplicate-key detection before JSON.parse; no raw prototype setters.
function strictParse(raw,max=128*1024*1024){
 assert(typeof raw==='string'&&raw.length<=max&&new TextEncoder().encode(raw).length<=max,'backup size');
 let i=0,n=0;const ws=()=>{while(i<raw.length&&/[ \t\r\n]/.test(raw[i]))i++};
 function str(){const a=i;assert(raw[i++]==='"','string');while(i<raw.length){const c=raw[i++];if(c==='"')return JSON.parse(raw.slice(a,i));if(c==='\\'){assert(i<raw.length,'escape');i++}}throw Error('truncated string')}
 function val(d){ws();assert(d<=32&&++n<=10000000,'parse bound');const c=raw[i];
  if(c==='"'){str();return}
  if(c==='{'){i++;ws();const keys=new Set();if(raw[i]==='}'){i++;return}while(true){ws();const k=str();assert(!keys.has(k)&&!['__proto__','prototype','constructor'].includes(k),'duplicate or dangerous key');keys.add(k);ws();assert(raw[i++]===':','colon');val(d+1);ws();const t=raw[i++];if(t==='}')return;assert(t===',','object comma')}}
  if(c==='['){i++;ws();if(raw[i]===']'){i++;return}while(true){val(d+1);ws();const t=raw[i++];if(t===']')return;assert(t===',','array comma')}}
  const re=/(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/y;re.lastIndex=i;const m=re.exec(raw);assert(m,'value');i=re.lastIndex;assert(Number.isFinite(Number(m[0]))||['true','false','null'].includes(m[0]),'finite');
 }
 val(0);ws();assert(i===raw.length,'trailing bytes');return JSON.parse(raw);
}
module.exports={VERSION,MODEL,POLICY,MODES,canonical,eq,fields,assert,time,cardCatalog,normalize,newMeta,verifyMeta,advance,transition,ordered,replay,strictParse,day};
