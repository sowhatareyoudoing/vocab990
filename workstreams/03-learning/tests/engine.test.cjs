const {DAY,MIN,memory,schedule,legacy,knownDue,plan,eventStore,simulate,recommend,retrievability,interval,check}=require('../simulator/engine.cjs');
function runTests(){
 const results=[];const t=(name,f)=>{f();results.push(name)};const near=(a,b)=>check(Math.abs(a-b)<1e-10,`${a} != ${b}`);const rejects=f=>{let threw=false;try{f()}catch{threw=true}check(threw,"expected rejection")};const now=Date.UTC(2026,0,1);
 t("official initial S vector all 4",()=>[.212,1.2931,2.3065,8.2956].forEach((s,i)=>near(memory(null,i+1,now).S,s)));
 t("official R(S,S)=.9",()=>[.212,1,5,100].forEach(s=>near(retrievability(s,s),.9)));
 t("inverse curve",()=>[.85,.9,.93,.95].forEach(r=>near(retrievability(12,interval(12,r)),r)));
 t("retention monotonic",()=>check(interval(10,.95)<interval(10,.9)&&interval(10,.9)<interval(10,.85),"monotonic"));
 t("initial difficulty clamped",()=>[1,2,3,4].forEach(g=>check(memory(null,g,now).D>=1&&memory(null,g,now).D<=10,"D")));
 t("same day success nondecreasing",()=>[2,3,4].forEach(g=>check(memory({D:5,S:100,last:now},g,now+MIN).S>=100,"S")));
 t("lapse capped and 10 min",()=>{const x=schedule({D:5,S:15,last:now},1,now+DAY);check(x.S<=15&&x.due===now+DAY+10*MIN,"lapse")});
 t("legacy exact ladder",()=>{let x=null;for(const n of [1,2,4,8,16,32,60,60]){x=legacy(x,true,now);check(x.interval===n,"legacy")}x=legacy(x,false,now);check(x.interval===0&&x.due===now+10*MIN,"legacy lapse")});
 t("clock rollback rejected",()=>rejects(()=>memory({D:5,S:1,last:now},3,now-1)));
 t("invalid inputs",()=>{rejects(()=>schedule(null,0,now));rejects(()=>schedule(null,3,now,.99));rejects(()=>schedule(null,3,NaN));rejects(()=>retrievability(0,1))});
 t("elapsed 24h boundary",()=>{const m={D:5,S:2,last:now};check(memory(m,3,now+DAY-1).S!==memory(m,3,now+DAY).S,"boundary")});
 t("known staggered",()=>{check(knownDue(now,0)===now+7*DAY&&knownDue(now,13)===now+20*DAY,"known due")});
 t("review priority and exam cutoff",()=>{check(plan({remaining:100,days:20,budget:30,due:40}).newCards===0,"priority");check(plan({remaining:10,days:7,budget:30,due:0}).newCards===0,"cutoff")});
 t("infeasible surfaced",()=>check(plan({remaining:4000,days:20,budget:30,due:0}).shortfall,"shortfall"));
 const e={eventId:"e1",wordId:"v000001",at:now,grade:3,kind:"recall",prompt:"en-ko",source:"binary"};
 t("idempotency conflict and replay",()=>{const s=eventStore(["v000001"]);s.apply(e);check(s.apply({...e}).duplicate&&s.log().length===1,"duplicate");rejects(()=>s.apply({...e,grade:1}));const q=eventStore(["v000001"]);s.log().forEach(x=>q.apply(x));check(JSON.stringify(q.get(e.wordId))===JSON.stringify(s.get(e.wordId)),"replay")});
 t("invalid event nonmutation",()=>{const s=eventStore(["v000001"]);s.apply(e);for(const bad of [{...e,eventId:"e2",grade:2},{...e,eventId:"e3",at:now-1},{...e,eventId:"e4",wordId:"v000002"},{...e,eventId:"e5",kind:"skim"}])rejects(()=>s.apply(bad));check(s.log().length===1,"mutation")});
 t("4000 event replay and isolation",()=>{const ids=Array.from({length:4000},(_,i)=>"v"+String(i+1).padStart(6,"0"));const s=eventStore(ids),q=eventStore(ids);ids.forEach((wordId,i)=>s.apply({...e,wordId,eventId:"e"+i,at:now+i}));s.log().forEach(x=>q.apply(x));check(s.log().length===4000&&JSON.stringify(s.get(ids[3999]))===JSON.stringify(q.get(ids[3999])),"4000 replay");const x=s.get(ids[0]);x.S=0;check(s.get(ids[0]).S>0,"isolation")});
 t("seeded reproducibility",()=>{const x={count:200,days:30,budget:50};check(JSON.stringify(simulate(x))===JSON.stringify(simulate(x)),"seed")});
 t("4000 budget and known behavior",()=>{const a=simulate(),b=simulate({algorithm:"legacy"});check(a.daily.every(x=>x.used<=a.budget)&&b.daily.every(x=>x.used<=b.budget)&&a.rechecks>0&&b.rechecks===0&&a.introduced<=4000,"budget/known")});
 t("alternate memory model",()=>check(Number.isFinite(simulate({count:50,days:20,truth:"power"}).meanExpectedRecall),"truth"));
 t("retention recommendation rejects incomplete",()=>check(recommend([{algorithm:"fsrs",introduced:1,count:2,examBacklog:0}]).choice===null,"recommend"));
 return results;
}
const start=Date.now();const results=runTests();for(const name of results)console.log('PASS '+name);console.log(results.length+' passed in '+(Date.now()-start)+' ms');
