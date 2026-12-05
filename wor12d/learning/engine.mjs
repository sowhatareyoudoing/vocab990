// LEARN-01 pure domain. No I/O, wall clock, randomness, storage or economy.
import {validateRecall} from '../core/domain.mjs';
import {DAY,R,schedule} from './fsrs6.mjs';
export const POLICY=Object.freeze({id:'binary-due-first-v1',model:'FSRS6-core-v0.2.0',retention:.9,newLimit:10,reviewLimit:100,correctionDelayMs:600000});
const MAX_TIME=8640000000000000;
const ok=(p,m)=>{if(!p)throw new Error(m)};
const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=MAX_TIME;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const nonneg=n=>Number.isSafeInteger(n)&&n>=0;
const cardId=x=>typeof x==='string'&&/^crd_[0-9a-f]{16}$/.test(x)&&x.length===20;
const eventId=x=>typeof x==='string'&&/^evt_[0-9a-f]{16}$/.test(x)&&x.length===20;
const keys=['eventId','cardId','contentRevision','occurredAtMs','grade'];
function same(a,b){return keys.every(k=>a[k]===b[k])}
function checkedState(s){
  ok(s!==null&&typeof s==='object'&&cardId(s.cardId)&&positive(s.contentRevision)&&s.model===POLICY.model&&s.policy===POLICY.id,'state-identity');
  ok(Number.isFinite(s.D)&&s.D>=1&&s.D<=10&&Number.isFinite(s.S)&&s.S>=.001&&s.S<=36500,'state-memory');
  ok(time(s.last)&&time(s.due)&&s.due>s.last&&positive(s.reps)&&nonneg(s.agains)&&s.agains<=s.reps&&eventId(s.lastEventId),'state-history');
  ok(['again','good'].includes(s.lastGrade)&&(s.lastGrade!=='again'||s.agains>0),'state-grade');
  return s;
}
// Scheduler<S> port: previous must be the transaction's verified projection.
// Full catalog, duplicate and ordering checks belong to stageRecall, below.
export function review(previous,event){
  ok(event&&cardId(event.cardId)&&eventId(event.eventId)&&positive(event.contentRevision)&&time(event.occurredAtMs)&&['again','good'].includes(event.grade),'event-invalid');
  if(previous!==null){
    checkedState(previous);
    ok(previous.cardId===event.cardId,'state-card-mismatch');
    ok(previous.contentRevision===event.contentRevision,'state-revision-mismatch');
    ok(event.eventId!==previous.lastEventId,'duplicate-last-event');
    ok(event.occurredAtMs>previous.last,'card-time-order');
    ok(event.occurredAtMs>=previous.due,'not-due');
  }
  const m=schedule(previous,event.grade==='again'?1:3,event.occurredAtMs,POLICY.retention);
  const reps=(previous?.reps??0)+1, agains=(previous?.agains??0)+Number(event.grade==='again');
  ok(positive(reps)&&nonneg(agains),'counter-overflow');
  return Object.freeze({...m,cardId:event.cardId,contentRevision:event.contentRevision,model:POLICY.model,policy:POLICY.id,reps,agains,lastEventId:event.eventId,lastGrade:event.grade});
}
export const scheduler=Object.freeze({review});
// Inputs are supplied by 01's atomic transaction, not by an untrusted UI.
// existingEvent is lookup by global eventId, lastCommittedAtMs is journal high-water mark.
// Exact retry is recognized even after catalog revision changes, with no new reward signal.
export function stageRecall({catalog,event,previous,existingEvent=null,lastCommittedAtMs=null,nowMs}){
  ok(time(nowMs),'invalid-now');
  ok(lastCommittedAtMs===null||time(lastCommittedAtMs),'invalid-high-water');
  if(existingEvent!==null){
    const e=validateRecall(event,new Map([[existingEvent.cardId,{contentRevision:existingEvent.contentRevision}]]));
    ok(same(existingEvent,e),'event-id-conflict');
    return Object.freeze({status:'duplicate',event:null,state:null,rewardEvent:null});
  }
  const e=validateRecall(event,catalog);
  ok(e.occurredAtMs<=nowMs,'future-event');
  ok(lastCommittedAtMs===null||e.occurredAtMs>=lastCommittedAtMs,'global-time-order');
  ok(previous===null||(lastCommittedAtMs!==null&&previous.last<=lastCommittedAtMs),'state-ahead-of-journal');
  const state=review(previous,e), card=catalog.get(e.cardId);
  const rewardEvent=Object.freeze({kind:'recall-accepted',version:1,eventId:e.eventId,cardId:e.cardId,lexemeId:card.lexemeId,senseId:card.senseId,promptKind:card.promptKind,contentRevision:e.contentRevision,occurredAtMs:e.occurredAtMs,grade:e.grade,attemptKind:previous===null?'new':previous.lastGrade==='again'?'correction':'review'});
  return Object.freeze({status:'staged',event:e,state,rewardEvent});
}
// Estimate only. No estimate for a card without a real recall.
export function estimatedRetention(state,nowMs){
  ok(time(nowMs),'invalid-now');
  if(state===null)return null;
  checkedState(state);ok(nowMs>=state.last,'clock-rollback');
  return R(state.S,Math.floor((nowMs-state.last)/DAY));
}
// Daily limits count attempts and newly introduced cards (not words).
// Caller determines local-day boundaries and provides committed counters.
// No early reviews. Due cards ordered by due time then card ID.
// Revision mismatch blocks the plan rather than silently resetting memory.
export function planSession({catalog,states,nowMs,attemptsToday=0,newToday=0,attemptLimit=POLICY.reviewLimit,newLimit=POLICY.newLimit,sessionLimit=30}){
  ok(time(nowMs),'invalid-now');
  for(const n of [attemptsToday,newToday,attemptLimit,newLimit,sessionLimit])ok(nonneg(n),'invalid-budget');
  ok(newToday<=attemptsToday,'invalid-counts');
  const due=[],fresh=[];
  for(const [id,state] of states){
    checkedState(state);
    const card=catalog.get(id);
    ok(card&&state.cardId===id&&card.contentRevision===state.contentRevision,'state-catalog-mismatch');
    ok(nowMs>=state.last,'clock-rollback');
  }
  for(const [id,card] of catalog){
    if(!states.has(id))fresh.push(id);
    else {const s=states.get(id);if(s.due<=nowMs)due.push({id,due:s.due});}
  }
  const cmp=(a,b)=>a<b?-1:a>b?1:0;
  due.sort((a,b)=>a.due-b.due||cmp(a.id,b.id));fresh.sort(cmp);
  const budget=Math.min(sessionLimit,Math.max(0,attemptLimit-attemptsToday));
  const reviews=due.slice(0,budget).map(d=>d.id);
  const news=due.length>reviews.length?[]:fresh.slice(0,Math.min(budget-reviews.length,Math.max(0,newLimit-newToday)));
  return Object.freeze({reviewCardIds:Object.freeze(reviews),newCardIds:Object.freeze(news),dueBacklog:due.length-reviews.length,remainingAttemptBudget:Math.max(0,attemptLimit-attemptsToday-reviews.length-news.length)});
}
