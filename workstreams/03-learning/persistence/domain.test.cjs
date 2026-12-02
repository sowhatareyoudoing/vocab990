'use strict';
const d=require('./domain.cjs'),{schedule,DAY}=require('../simulator/model-v2.cjs'),a=require('node:assert/strict');
const T=Date.UTC(2026,0,1),hash='a'.repeat(64);
const words=Array.from({length:4000},(_,i)=>({wordId:'v'+String(i+1).padStart(6,'0'),senseIds:['fixture-'+String(i+1).padStart(6,'0')+'-s01'],retired:false}));
const cards=d.cardCatalog(words,{r:{v000001:{state:'learn',due:T},v000002:{state:'known',due:null}}});
const ids=cards.filter(c=>c.modality==='orthographic_semantic').map(c=>c.cardId);
const start=(eventId,sessionId,at,cardIds)=>({eventId,type:'start',sessionId,at,cardIds});
const recall=(eventId,sessionId,at,cardId,correct=true)=>({eventId,type:'recall',sessionId,at,cardId,assessment:'objective',responseMode:'typed',correct,attempted:true,hintUsed:false,revealedBeforeResponse:false,reason:'review'});
const close=(eventId,sessionId,at)=>({eventId,type:'close',sessionId,at});
const rows=es=>es.map((payload,i)=>({eventId:payload.eventId,seq:i+1,payload}));
const base={...d.newMeta(hash),phase:'active',revision:2,activationAt:T};
function run(){
 const groups=[],t=(n,f)=>{f();groups.push(n)},eq=a.deepEqual,fail=a.throws;
 t('catalog cardinality and due only on orthographic card',()=>{eq(cards.length,12000);eq(ids.length,4000);eq(cards.filter(c=>c.legacyDue!==null).map(c=>c.cardId),[ids[0]])});
 t('ambiguous and retired word excluded',()=>{eq(d.cardCatalog([{...words[0],senseIds:['a','b']},{...words[1],retired:true}],{r:{}}),[])});
 t('metadata version and revision',()=>{d.verifyMeta(base);fail(()=>d.verifyMeta({...base,revision:9}));fail(()=>d.verifyMeta({...base,model:'other'}));fail(()=>d.verifyMeta({...base,extra:1}))});
 t('invalid phase, clock and limit',()=>{fail(()=>d.advance(d.newMeta(hash),start('a','s',T,[ids[0]])));fail(()=>d.advance(base,start('a','s',T-1,[ids[0]])));fail(()=>d.advance({...base,seq:250000,revision:250002,lastAt:T},start('a','s',T,[ids[0]])))});
 t('strict fields and canonical payload',()=>{const e=recall('a','s',T,ids[0]);eq(d.normalize(e),e);a.equal(d.canonical({b:1,a:2}),d.canonical({a:2,b:1}));fail(()=>d.normalize({...e,extra:true}));fail(()=>d.fields({'a|b':1},['a','b']))});
 t('only qualifying recalls admitted',()=>{for(const patch of [{hintUsed:true},{revealedBeforeResponse:true},{attempted:false},{reason:'delayed_test'},{assessment:'objective',responseMode:'mental'}])fail(()=>d.normalize({...recall('a','s',T,ids[0]),...patch}))});
 t('start size and distinct cards',()=>{fail(()=>d.normalize(start('a','s',T,[ids[0],ids[0]])));fail(()=>d.normalize(start('a','s',T,ids.slice(0,101))))});
 t('two disjoint sessions and one answer each',()=>{const r=d.replay(cards,rows([start('a','s1',T,[ids[0]]),start('b','s2',T,[ids[1]]),recall('c','s1',T+1,ids[0]),recall('d','s2',T+2,ids[1],false)]),T);eq(r.memory.length,2);eq(r.daily[0].count,2);eq(r.sessions.map(s=>s.cursor),[1,1]);eq(r.memory.find(m=>m.cardId===ids[1]).state,schedule(null,1,T+2,.9))});
 t('overlapping active ownership denied',()=>fail(()=>d.replay(cards,rows([start('a','s1',T,[ids[0]]),start('b','s2',T,[ids[0]])]),T)));
 t('unknown card and stale cursor denied',()=>{fail(()=>d.replay(cards,rows([start('a','s1',T,['unknown'])]),T));fail(()=>d.replay(cards,rows([start('a','s1',T,[ids[0]]),recall('b','s1',T,ids[1])]),T))});
 t('duplicate ID and sequence gap denied',()=>{const es=rows([start('a','s1',T,[ids[0]]),recall('a','s1',T,ids[0])]);fail(()=>d.replay(cards,es,T));es[1].eventId='b';es[1].payload.eventId='b';es[1].seq=3;fail(()=>d.replay(cards,es,T))});
 t('close releases claim and new session updates FSRS',()=>{const es=rows([start('a','s1',T,[ids[0]]),recall('b','s1',T,ids[0]),close('c','s1',T),start('d','s2',T+DAY,[ids[0]]),recall('e','s2',T+DAY,ids[0]),close('f','s2',T+DAY)]);const r=d.replay(cards,es,T);eq(r.claims,[]);eq(r.memory[0].state,schedule(schedule(null,3,T,.9),3,T+DAY,.9));eq(r.daily.map(x=>x.count),[1,1]);eq(r.sessions.map(x=>x.status),['closed','closed'])});
 t('closed session and repeated cursor denied',()=>{for(const es of [[start('a','s',T,[ids[0]]),close('b','s',T),recall('c','s',T,ids[0])],[start('a','s',T,[ids[0]]),recall('b','s',T,ids[0]),recall('c','s',T,ids[0])]])fail(()=>d.replay(cards,rows(es),T))});
 t('bounded parser duplicate escaped keys, dangerous key and malformed',()=>{for(const raw of ['{"a":1,"a":2}','{"a":1,"\\u0061":2}','{"__proto__":{}}','{"constructor":1}','[1,]','1e999','{"a":1} false','{'])fail(()=>d.strictParse(raw));eq(d.strictParse('{"한글":[1,true,null]}'),{'한글':[1,true,null]});fail(()=>d.strictParse('"abc"',2))});
 t('revision advancement and UTC day',()=>{eq(d.advance(base,start('a','s',T,[ids[0]])).revision,3);eq(d.day(T+DAY),'2026-01-02')});
 let stress=null;
 t('4000 distinct cards and 100000 recall in-memory replay',()=>{const es=[];let k=0;for(let cycle=0;cycle<25;cycle++)for(let g=0;g<40;g++){const sid='s-'+cycle+'-'+g,at=T+cycle*DAY+g*1000,cs=ids.slice(g*100,g*100+100);es.push(start('start-'+sid,sid,at,cs));for(let i=0;i<100;i++)es.push(recall('r-'+k,sid,at+i,cs[i],k++%7!==0));es.push(close('close-'+sid,sid,at+100))}
  const ev=rows(es),t0=performance.now(),r=d.replay(cards,ev,T),elapsed=performance.now()-t0;
  eq(k,100000);eq(r.seq,102000);eq(r.memory.length,4000);eq(r.sessions.length,1000);eq(r.claims.length,0);eq(r.daily.reduce((s,x)=>s+x.count,0),100000);
  const raw=d.canonical(ev),t1=performance.now(),parsed=d.strictParse(raw),parseMs=performance.now()-t1;eq(parsed.length,102000);eq(d.canonical(parsed),raw);
  stress={recalls:k,commands:r.seq,memory:r.memory.length,sessions:r.sessions.length,replayMs:elapsed,parseMs,serializedBytes:new TextEncoder().encode(raw).length};
 });
 return {groups,stress};
}
if(require.main===module)console.log(JSON.stringify({node:process.version,...run()},null,2));
module.exports={run};
