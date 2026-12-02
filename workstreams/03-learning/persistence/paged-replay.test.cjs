'use strict';
const d=require('./domain.cjs'),p=require('./paged-replay.cjs'),a=require('node:assert/strict');
const T=Date.UTC(2026,0,1),DAY=86400000;
const words=Array.from({length:4000},(_,i)=>({wordId:'v'+String(i+1).padStart(6,'0'),senseIds:['fixture-'+String(i+1).padStart(6,'0')+'-s01'],retired:false}));
const cards=d.cardCatalog(words,{r:{}}),ids=cards.filter(c=>c.modality==='orthographic_semantic').map(c=>c.cardId);
const base={...d.newMeta('a'.repeat(64)),phase:'active',revision:2,activationAt:T};
const start=(eventId,sessionId,at,cardIds)=>({eventId,type:'start',sessionId,at,cardIds});
const recall=(eventId,sessionId,at,cardId,correct=true)=>({eventId,type:'recall',sessionId,at,cardId,assessment:'objective',responseMode:'typed',correct,attempted:true,hintUsed:false,revealedBeforeResponse:false,reason:'review'});
const close=(eventId,sessionId,at)=>({eventId,type:'close',sessionId,at});
const rows=es=>es.map((payload,i)=>({eventId:payload.eventId,seq:i+1,payload}));
const meta=es=>({...base,seq:es.length,revision:es.length+2,lastAt:es.at(-1)?.payload.at??null});
const fixture=rows([start('a','s1',T,[ids[0]]),start('b','s2',T,[ids[1]]),recall('c','s1',T+1,ids[0]),close('d','s1',T+1),recall('e','s2',T+2,ids[1],false),close('f','s2',T+2)]);
const scan=(es,m=meta(es),pageSize=2)=>p.scan(cards,m,{count:es.length,pageSize,readPage:async(after,n)=>es.slice(after,after+n)});
async function run(){
 const groups=[],t=async(n,f)=>{await f();groups.push(n)},eq=a.deepEqual;
 await t('page sizes agree with frozen full replay',async()=>{const expected=d.replay(cards,fixture,T);for(const n of [1,2,3,5,6,256]){const r=await scan(fixture,meta(fixture),n);eq(r.projection,expected);eq(r.peakPage,Math.min(n,6));eq(r.pages,Math.ceil(6/n))}});
 await t('empty staged and active state',async()=>{for(const m of [d.newMeta('a'.repeat(64)),base]){const r=await scan([],m);eq(r.projection,{sessions:[],memory:[],daily:[],claims:[],lastAt:null,seq:0});eq(r.pages,0)}});
 await t('cross-page duplicate ID and sequence gap rejected',async()=>{for(const patch of [x=>{x[2].eventId='a';x[2].payload.eventId='a'},x=>x[2].seq=4,x=>x[2].payload.at=T-1,x=>x[2].payload.cardId=ids[1]]){const x=JSON.parse(JSON.stringify(fixture));patch(x);await a.rejects(()=>scan(x))}});
 await t('truncated page and extra indexed row rejected',async()=>{await a.rejects(()=>p.scan(cards,meta(fixture),{count:6,pageSize:2,readPage:async(after,n)=>after>=4?[]:fixture.slice(after,after+n)}));await a.rejects(()=>p.scan(cards,meta(fixture),{count:6,pageSize:2,readPage:async(after,n)=>after===6?[fixture[0]]:fixture.slice(after,after+n)}))});
 await t('store count mismatch and malformed page rejected',async()=>{await a.rejects(()=>p.scan(cards,meta(fixture),{count:7,readPage:async()=>[]}));await a.rejects(()=>p.scan(cards,meta(fixture),{count:6,pageSize:2,readPage:async()=>fixture}));await a.rejects(()=>scan(fixture,meta(fixture),257))});
 await t('partial failure is terminal; final metadata checked',()=>{const r=p.createReplay(cards,meta(fixture),2);r.push(fixture.slice(0,2));a.throws(()=>r.push([fixture[4]]));a.throws(()=>r.push(fixture.slice(2,4)));a.throws(()=>r.finish());const bad=p.createReplay(cards,{...meta(fixture),lastAt:T+100});bad.push(fixture);a.throws(()=>bad.finish())});
 await t('projection tamper and claim mismatch rejected',async()=>{const r=(await scan(fixture)).projection;a.equal(p.compareProjection(r,r),true);a.throws(()=>p.compareProjection({...r,daily:[]},r));const x=rows([start('a','s1',T,[ids[0]]),start('b','s2',T,[ids[0]])]);await a.rejects(()=>scan(x,meta(x),1))});
 let stress;
 await t('100000 recall, 102000 commands, bounded generated pages',async()=>{
  const count=102000,last=T+24*DAY+39*1000+100,m={...base,seq:count,revision:count+2,lastAt:last};
  function* commands(){let k=0,seq=0;for(let c=0;c<25;c++)for(let g=0;g<40;g++){const sid='s-'+c+'-'+g,at=T+c*DAY+g*1000,cs=ids.slice(g*100,g*100+100);let e=start('start-'+sid,sid,at,cs);yield {eventId:e.eventId,seq:++seq,payload:e};for(let i=0;i<100;i++){e=recall('r-'+k,sid,at+i,cs[i],k++%7!==0);yield {eventId:e.eventId,seq:++seq,payload:e}}e=close('close-'+sid,sid,at+100);yield {eventId:e.eventId,seq:++seq,payload:e}}}
  const it=commands(),t0=performance.now();let served=0;
  const r=await p.scan(cards,m,{count,readPage:async(after,n)=>{eq(after,served);const page=[];while(page.length<n){const x=it.next();if(x.done)break;page.push(x.value);served++}return page}});
  const q=r.projection;eq(q.seq,count);eq(q.memory.length,4000);eq(q.sessions.length,1000);eq(q.claims.length,0);eq(q.daily.reduce((s,x)=>s+x.count,0),100000);eq(r.peakPage,256);
  stress={recalls:100000,commands:count,cards:4000,sessions:1000,pages:r.pages,peakPage:r.peakPage,elapsedMs:performance.now()-t0};
 });
 return {groups,stress};
}
if(require.main===module)run().then(r=>console.log(JSON.stringify({node:process.version,...r},null,2))).catch(e=>{console.error(e);process.exitCode=1});
module.exports={run};
