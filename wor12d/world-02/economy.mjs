import assert from 'node:assert/strict';
import {stageRecall} from '../../.world-learn-pin/wor12d/learning/engine.mjs';
import {buildCatalog} from '../../.world-learn-pin/wor12d/core/domain.mjs';
import {createIndexed} from './indexed.mjs';
import {reward,hex,DAY} from './fixture.mjs';
const card=n=>({cardId:'crd_'+hex(n),lexemeId:'lex_'+hex(n),senseId:'sen_'+hex(n),promptKind:'recognition',contentRevision:1});
function simulate(grade,days,newPerDay){
 const catalog=buildCatalog(Array.from({length:days*newPerDay},(_,i)=>card(i+1))),states=new Map(),c=createIndexed();
 let id=0,last=null,attempts=0,zero=0,newCount=0,firstBuildDay=null;
 for(let d=0;d<days;d++){
  const start=d*DAY, end=start+DAY;let count=0,newToday=0,clock=start;
  while(count<100){
   const due=[...states.values()].filter(s=>s.due<end).sort((a,b)=>a.due-b.due||a.cardId.localeCompare(b.cardId))[0];
   let current;if(due&&due.due<=clock)current=due.cardId;
   else if(newToday<newPerDay&&newCount<days*newPerDay){current=card(++newCount).cardId;newToday++;}
   else if(due){clock=Math.max(clock,due.due);current=due.cardId;}
   else break;
   const p=states.get(current)??null,e={eventId:'evt_'+hex(++id),cardId:current,contentRevision:1,occurredAtMs:clock,grade};
   const a=stageRecall({catalog,event:e,previous:p,lastCommittedAtMs:last,nowMs:clock});
   states.set(current,a.state);last=clock;
   const out=c.apply('reward',a.rewardEvent,c.projection().revision);attempts++;count++;if(!out.creditDelta)zero++;
   if(firstBuildDay===null&&c.projection().credits>=10)firstBuildDay=d+1;
  }
 }
 return {grade,days,newPerDay,attempts,uniqueCards:newCount,credits:c.projection().credits,zero,firstBuildDay,minBuildEquivalents:Math.floor(c.projection().credits/10)};
}
for(const days of [7,30,90])for(const load of [2,10])for(const grade of ['again','good'])console.log('WORLD02_ECON '+JSON.stringify(simulate(grade,days,load)));
const c=createIndexed();let paid=0;for(let i=1;i<=144;i++)paid+=c.apply('reward',reward(i,1,(i-1)*600000,'again',i),i-1).creditDelta;
assert.equal(paid,1);const revision=c.apply('reward',reward(145,1,DAY,'good',145),144);assert.equal(revision.creditDelta,1);
let newIds=0;for(let i=146;i<156;i++)newIds+=c.apply('reward',reward(i,i,DAY,'again'),i-1).creditDelta;
assert.equal(newIds,10);
console.log('WORLD02_ABUSE '+JSON.stringify({sameCard144AttemptsChangingRevisionPaid:paid,at24h:revision.creditDelta,newCardIdsAtSameTime:newIds,warning:'structural synthetic signals, not legitimate guard acceptance; catalog and identity validation required'}));
