import {buildCatalog} from '../../.world-learn-pin/wor12d/core/domain.mjs';
import {stageBudgetedRecall,planGuarded,dayIndex} from '../../.world-learn-pin/wor12d/learning/commit-guard.mjs';
import {createIndexed} from '../world-02/indexed.mjs';
import {candidate,POLICIES} from './candidate.mjs';
const DAY=86400000, OFFSET=540, T=DAY-OFFSET*60000;
const hex=n=>n.toString(16).padStart(16,'0');
const card=n=>({cardId:'crd_'+hex(n),lexemeId:'lex_'+hex(n),senseId:'sen_'+hex(n),promptKind:'recognition',contentRevision:1});
export function run({days,slots,mode,cards=900}){
 const catalog=buildCatalog(Array.from({length:cards},(_,i)=>card(i+1))),states=new Map();
 const world=createIndexed(),models=POLICIES.map(p=>candidate(p,OFFSET));
 let day=null,lastCommittedAtMs=null,lastAcceptedAtMs=null,id=0,newCards=0,again=0,good=0,activeDays=0,first=[null,null,null],emptySlots=0;
 const totals=()=>[world.projection().credits,...models.map(m=>m.summary().credits)];
 for(let d=0;d<days;d++){
  const start=T+d*DAY;let session={id:'ses_'+hex(d+1),startedAtMs:start,attempts:0,closed:false};let did=false;
  for(let slot=0;slot<slots;slot++){
   const nowMs=start+slot*600000,ctx={catalog,states,nowMs,offsetMinutes:OFFSET,day:day??{index:dayIndex(nowMs,OFFSET),attempts:0,newCards:0},session,lastCommittedAtMs,lastAcceptedAtMs,existingEvent:null};
   const plan=planGuarded(ctx),cardId=plan.reviewCardIds[0]??plan.newCardIds[0];
   if(!cardId){emptySlots++;continue;}
   const grade=mode==='mixed'?((d*slots+slot)%4===0?'again':'good'):mode;
   const e={eventId:'evt_'+hex(++id),cardId,contentRevision:1,occurredAtMs:nowMs,grade};
   const a=stageBudgetedRecall({...ctx,event:e});
   if(a.status!=='staged'||!a.rewardEvent)throw Error('guard-stage');
   world.apply('reward',a.rewardEvent,world.projection().revision);
   for(const m of models)m.apply(a);
   states.set(cardId,a.state);day=a.day;session=a.session;lastCommittedAtMs=a.lastCommittedAtMs;lastAcceptedAtMs=a.lastAcceptedAtMs;
   newCards+=Number(a.rewardEvent.attemptKind==='new');again+=Number(grade==='again');good+=Number(grade==='good');did=true;
   totals().forEach((v,i)=>{if(first[i]===null&&v>=10)first[i]=d+1;});
  }
  activeDays+=Number(did);
 }
 return {days,slots,mode,cards,opportunities:days*slots,attempts:id,emptySlots,newCards,again,good,activeDays,pilot:totals()[0],flat5:totals()[1],cap3:totals()[2],first10:first};
}
