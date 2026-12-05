// Synthetic workload research only, not fitted human memory.
import {DAY,R,schedule} from './fsrs6.mjs';
export const SIM_VERSION='learn02-workload-v1';
const start=Date.UTC(2026,0,1), CARD_COUNT=6000;
const round=n=>Math.round(n*10000)/10000;
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function simulate({days,retention,newLimit,pauseDays,seed=42,proxy='stress'}){
  if(![30,90,365].includes(days)||![.85,.90,.95].includes(retention)||![5,10,20].includes(newLimit)||![0,7].includes(pauseDays)||!Number.isSafeInteger(seed)||!['stress','feedback-support'].includes(proxy))throw Error('invalid-scenario');
  const rnd=random(seed),states=[],truth=[];let attempts=0,newCards=0,reviewAttempts=0,reviewGood=0,peak=0,peakBacklog=0,peakEndBacklog=0,daysAtCap=0,activeDays=0,blockedNewDays=0,pauseReturnBacklog=null;
  const pauseStart=Math.floor(days/3),pauseEnd=pauseStart+pauseDays;
  const due=at=>states.map((s,i)=>({i,due:s.due})).filter(x=>x.due<=at).sort((a,b)=>a.due-b.due||a.i-b.i);
  const recall=(i,at,fresh)=>{
    const h=truth[i],p=fresh ? (proxy==='stress'?.35:.70) : Math.exp(-Math.LN2*(at-h.last)/DAY/h.halfLife);
    const good=rnd()<p;
    const oldHalf=fresh ? (proxy==='stress'?.4+(i%17)/20:2+(i%17)/4) : h.halfLife;
    const halfLife=proxy==='stress'?(good?Math.min(3650,oldHalf*(1.25+1.1*(1-p))):Math.max(.15,oldHalf*.45)):(good?Math.min(3650,oldHalf*(1.4+1.3*(1-p))):Math.max(1,oldHalf*.8+.5));
    truth[i]={last:at,halfLife};
    states[i]=schedule(fresh?null:states[i],good?3:1,at,retention);
    attempts++;if(fresh)newCards++;else{reviewAttempts++;reviewGood+=Number(good);}
  };
  for(let d=0;d<days;d++){
    const at=start+d*DAY,paused=pauseDays>0&&d>=pauseStart&&d<pauseEnd;
    const morning=due(at).length;peakBacklog=Math.max(peakBacklog,morning);
    if(pauseDays>0&&d===pauseEnd)pauseReturnBacklog=morning;
    let used=0,added=0;
    if(!paused){
      activeDays++;
      for(const offset of [0,20*60000,6*3600000,12*3600000]){
        const now=at+offset;let left=Math.min(30,100-used);
        const ready=due(now);peakBacklog=Math.max(peakBacklog,ready.length);
        for(const x of ready.slice(0,left)){recall(x.i,now,false);left--;used++;}
        while(left>0&&added<newLimit&&states.length<CARD_COUNT){recall(states.length,now,true);left--;used++;added++;}
      }
      if(used===100)daysAtCap++;
      if(added<newLimit&&states.length<CARD_COUNT)blockedNewDays++;
    }
    peak=Math.max(peak,used);
    peakEndBacklog=Math.max(peakEndBacklog,due(at+DAY-1).length);
  }
  const end=start+days*DAY;
  const estimate=states.length?states.reduce((n,s)=>n+R(s.S,Math.floor((end-s.last)/DAY)),0)/states.length:null;
  const latent=truth.length?truth.reduce((n,s)=>n+Math.exp(-Math.LN2*(end-s.last)/DAY/s.halfLife),0)/truth.length:null;
  return {version:proxy==='stress'?SIM_VERSION:'learn02-workload-v2-feedback-support',...(proxy==='stress'?{}:{proxy}),policy:'research-r'+Math.round(retention*100)+'-new'+newLimit,seed,days,retention,newLimit,pauseDays,cardCount:CARD_COUNT,activeDays,newCards,attempts,reviewAttempts,simulatedReviewAccuracy:reviewAttempts?round(reviewGood/reviewAttempts):null,meanAttemptsPerActiveDay:round(attempts/activeDays),peakAttempts:peak,daysAtCap,blockedNewDays,peakBacklog,peakEndBacklog,pauseReturnBacklog,endBacklog:due(end).length,meanEstimatedRetention:estimate===null?null:round(estimate),latentProxyRecall:latent===null?null:round(latent)};
}
export function matrix(){
  const results=[];
  for(const days of [30,90,365])for(const retention of [.85,.90,.95])for(const newLimit of [5,10,20])for(const pauseDays of [0,7])results.push(simulate({days,retention,newLimit,pauseDays}));
  return results;
}
