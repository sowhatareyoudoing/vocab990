// LEARN-02 pure guard; call within authoritative storage transaction.
import {stageRecall,planSession,POLICY} from './engine.mjs';
import {DAY} from './fsrs6.mjs';
const ok=(p,m)=>{if(!p)throw Error(m)};
const nonneg=n=>Number.isSafeInteger(n)&&n>=0;
const epoch=n=>nonneg(n)&&n<=8640000000000000;
export const GUARD_VERSION='recall-guard-v1';
export function dayIndex(ms,offsetMinutes){
  ok(epoch(ms)&&Number.isInteger(offsetMinutes)&&Math.abs(offsetMinutes)<=840,'invalid-day-clock');
  return Math.floor((ms+offsetMinutes*60000)/DAY);
}
function context(c){
  const {nowMs,offsetMinutes,day,session,lastCommittedAtMs,lastAcceptedAtMs}=c;
  const today=dayIndex(nowMs,offsetMinutes);
  ok((lastCommittedAtMs===null&&lastAcceptedAtMs===null)||(epoch(lastCommittedAtMs)&&epoch(lastAcceptedAtMs)&&lastCommittedAtMs<=lastAcceptedAtMs),'invalid-clock-projection');
  ok(lastAcceptedAtMs===null||nowMs>=lastAcceptedAtMs,'clock-rollback');
  ok(session&&typeof session.id==='string'&&/^ses_[0-9a-f]{16}$/.test(session.id)&&session.id.length===20&&epoch(session.startedAtMs)&&session.startedAtMs<=nowMs&&session.closed===false&&nonneg(session.attempts)&&session.attempts<=30,'invalid-session');
  ok(day&&Number.isSafeInteger(day.index)&&nonneg(day.attempts)&&nonneg(day.newCards)&&day.newCards<=day.attempts&&day.attempts<=POLICY.reviewLimit&&day.newCards<=POLICY.newLimit,'invalid-day-counters');
  ok(day.index<=today,'day-rollback');
  if(lastCommittedAtMs===null)ok(day.attempts===0&&day.newCards===0&&session.attempts===0,'phantom-counters');
  else ok(day.index===dayIndex(lastCommittedAtMs,offsetMinutes)&&day.attempts>0,'day-journal-mismatch');
  return {today,attempts:day.index===today?day.attempts:0,newCards:day.index===today?day.newCards:0,remainingSession:30-session.attempts};
}
export function planGuarded(c){
  const p=context(c);
  return planSession({catalog:c.catalog,states:c.states,nowMs:c.nowMs,attemptsToday:p.attempts,newToday:p.newCards,sessionLimit:p.remainingSession});
}
export function stageBudgetedRecall(c){
  const {catalog,states,event,existingEvent,lastCommittedAtMs,nowMs,offsetMinutes,session}=c;
  ok(states instanceof Map&&catalog instanceof Map&&Object.hasOwn(c,'existingEvent')&&(existingEvent===null||typeof existingEvent==='object'),'missing-verified-input');
  if(existingEvent!==null)return stageRecall({catalog,event,previous:null,existingEvent,lastCommittedAtMs,nowMs});
  const p=context(c);
  ok(event&&epoch(event.occurredAtMs)&&event.occurredAtMs>=session.startedAtMs&&dayIndex(event.occurredAtMs,offsetMinutes)===p.today,'event-session-day');
  ok(p.attempts<POLICY.reviewLimit,'daily-attempt-limit');
  ok(p.remainingSession>0,'session-attempt-limit');
  const previous=states.has(event.cardId)?states.get(event.cardId):null;
  ok(previous!==undefined&&(previous!==null||!states.has(event.cardId)),'missing-state');
  const staged=stageRecall({catalog,event,previous,existingEvent,lastCommittedAtMs,nowMs});
  if(previous===null)ok(p.newCards<POLICY.newLimit,'daily-new-limit');
  const plan=planSession({catalog,states,nowMs:event.occurredAtMs,attemptsToday:p.attempts,newToday:p.newCards,sessionLimit:p.remainingSession});
  ok((plan.reviewCardIds[0]??plan.newCardIds[0])===event.cardId,'not-next-eligible-card');
  const nextDay=Object.freeze({index:p.today,attempts:p.attempts+1,newCards:p.newCards+Number(previous===null)});
  const nextSession=Object.freeze({...session,attempts:session.attempts+1});
  const audit=Object.freeze({guardVersion:GUARD_VERSION,model:POLICY.model,policy:POLICY.id,acceptedAtMs:nowMs,offsetMinutes,sessionId:session.id,sessionStartedAtMs:session.startedAtMs,dayIndex:p.today});
  return Object.freeze({...staged,day:nextDay,session:nextSession,lastCommittedAtMs:event.occurredAtMs,lastAcceptedAtMs:nowMs,audit});
}
