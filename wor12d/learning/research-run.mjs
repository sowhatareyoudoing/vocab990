// Research only: preserve each raw row; report deterministic summary and hash.
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {simulate} from './simulation.mjs';
const rows=[];
for(const proxy of ['stress','feedback-support'])for(const seed of [42,99,2026])for(const days of [30,90,365])for(const retention of [.85,.9,.95])for(const newLimit of [5,10,20])for(const pauseDays of [0,7]){
 const x=simulate({proxy,seed,days,retention,newLimit,pauseDays});
 if(x.attempts!==x.reviewAttempts+x.newCards||x.peakAttempts>100||x.newCards>newLimit*x.activeDays||x.meanEstimatedRetention<0||x.meanEstimatedRetention>1||x.latentProxyRecall<0||x.latentProxyRecall>1)throw Error('simulation-invariant');
 rows.push({...x,proxy});
}
if(rows.length!==324)throw Error('scenario-count');
const raw=JSON.stringify(rows,null,2)+'\n';
writeFileSync('learn02-sensitivity.json',raw);
console.log('LEARN02_SENSITIVITY '+JSON.stringify({rows:rows.length,sha256:createHash('sha256').update(raw).digest('hex')}));
const metrics=['newCards','meanAttemptsPerActiveDay','daysAtCap','endBacklog','pauseReturnBacklog','meanEstimatedRetention','latentProxyRecall','simulatedReviewAccuracy'];
for(const proxy of ['stress','feedback-support'])for(const days of [30,90,365])for(const retention of [.85,.9,.95])for(const newLimit of [5,10,20])for(const pauseDays of [0,7]){
 const group=rows.filter(x=>x.proxy===proxy&&x.days===days&&x.retention===retention&&x.newLimit===newLimit&&x.pauseDays===pauseDays);
 const summary={proxy,days,retention,newLimit,pauseDays};
 for(const m of metrics){const a=group.map(x=>x[m]).filter(x=>x!==null).sort((a,b)=>a-b);summary[m]=a.length?[a[0],a[1],a[2]]:null;}
 console.log('LEARN02_RANGE '+JSON.stringify(summary));
}
