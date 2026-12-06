// Bounded policy comparison, no active economy change. Same scheduled slots and catalog.
import test from 'node:test';import assert from 'node:assert/strict';
import {stageBudgetedRecall,planGuarded,dayIndex} from './commit-guard.mjs';
import {buildCatalog} from '../core/domain.mjs';
import {initial,stageReward} from '../../.learn-world-pin/wor12d/world-01/engine.mjs';
const DAY=86400000,T=Date.UTC(2026,0,1)-9*3600000,id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
const catalog=buildCatalog(Array.from({length:70},(_,i)=>({lexemeId:id('lex',i+1),senseId:id('sen',i+1),cardId:id('crd',i+1),contentRevision:1,promptKind:'recognition'})));
function run(grade,days){
 let world=initial(),states=new Map(),lastCommittedAtMs=null,lastAcceptedAtMs=null,day={index:dayIndex(T,540),attempts:0,newCards:0},seq=0,sessionSeq=0,first=0,daily=0,usedDays=new Set(),usedCards=new Set(),slots=0,idle=0;
 for(let d=0;d<days;d++)for(const hour of [0,6,12,18]){
  const at=T+d*DAY+hour*3600000;
  let session={id:id('ses',++sessionSeq),startedAtMs:at,attempts:0,closed:false};
  // Fixed equal 10-second opportunities, 25 slots/session, 100 slots/day.
  for(let j=0;j<25;j++){
   const now=at+j*10000;slots++;
   const ctx={catalog,states,lastCommittedAtMs,lastAcceptedAtMs,day,session,offsetMinutes:540,nowMs:now};
   const p=planGuarded(ctx),cardId=p.reviewCardIds[0]??p.newCardIds[0];
   if(!cardId){idle++;continue;}
   const event={eventId:id('evt',++seq),cardId,contentRevision:1,occurredAtMs:now,grade};
   const q=stageBudgetedRecall({...ctx,event,existingEvent:null}),w=stageReward(world,q.rewardEvent,world.revision);assert.equal(q.status,'staged');assert.equal(w.status,'staged');
   world=w.next;states.set(cardId,q.state);day=q.day;session=q.session;lastCommittedAtMs=q.lastCommittedAtMs;lastAcceptedAtMs=q.lastAcceptedAtMs;
   // Alternative counters only, no mutation of WORLD or learning plan.
   if(!usedCards.has(cardId)){first++;usedCards.add(cardId);}
   if(!usedDays.has(day.index)){daily++;usedDays.add(day.index);}
  }
 }
 return {days,grade,slots,idle,attempts:seq,uniqueCards:states.size,pilotCredits:world.credits,firstEverCandidate:first,firstDailyCandidate:daily,receipts:world.journal.length};
}
test('equal opportunity 7-day guard+WORLD comparison; candidate counters do not change scheduling',()=>{
 const a=run('again',7),g=run('good',7);
 for(const r of [a,g]){assert.equal(r.slots,700);assert.equal(r.attempts+r.idle,r.slots);assert.equal(r.receipts,r.attempts);assert.equal(r.firstEverCandidate,r.uniqueCards);assert.ok(r.firstDailyCandidate<=7);}
 assert.equal(a.slots,g.slots);console.log('LEARN03_ECON '+JSON.stringify({again:a,good:g,limits:'synthetic fixed grade, 70 cards, equal 700 ten-second slots, not human behavior or active policy'}));
});
