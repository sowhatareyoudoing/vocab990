// Synthetic-only experiment; no participant input, storage, network or FSRS.
export const schedule=Object.freeze({studyMinutes:2,exposureDays:[0,1,3],assessmentDays:[3,10,33]});
export function design(participant,items=24,seed=20261202){
 if(!Number.isInteger(participant)||participant<0||!Number.isInteger(items)||items<12||items%12!==0||!Number.isInteger(seed))throw Error('fixture');
 const rows=Array.from({length:items},(_,i)=>i);let s=seed>>>0;
 for(let i=rows.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=s%(i+1);[rows[i],rows[j]]=[rows[j],rows[i]]}
 return rows.map((item,i)=>{const slot=(i+participant)%12;return {participant:'synthetic:'+participant,item:'fixture-only:'+item,condition:slot%2?'text+visual':'text',assessmentDay:schedule.assessmentDays[Math.floor(slot/2)%3],task:slot<6?'meaning':'form',studyMinutes:schedule.studyMinutes,exposureDays:[...schedule.exposureDays],pretest:'unknown',synthetic:true}});
}
export function simulate(participant,items=24,seed=20261202){
 return design(participant,items,seed).map((r,i)=>({...r,knownAtPretest:i%11===0,observed:i%13!==0,correct:i%3!==0,confidence:(i%5)/4,elapsedMs:2000+i*17,contextTransfer:i%4!==0,misconception:i%7===0,schedulerUpdate:false}));
}
export function summarize(rows){const eligible=rows.filter(r=>r.synthetic&&r.assessmentDay===33&&r.task==='meaning'&&!r.knownAtPretest);return ['text','text+visual'].map(condition=>{const group=eligible.filter(r=>r.condition===condition),observed=group.filter(r=>r.observed),n=observed.length;return {condition,assigned:group.length,observed:n,missing:group.length-n,correct:observed.filter(r=>r.correct).length,proportion:n?observed.filter(r=>r.correct).length/n:null,synthetic:true};});}
