'use strict';
// VOCAB 990 independent FSRS-6 numerical model v0.2.0.
const DAY=86400000,MIN=60000,VERSION='0.2.0';
const W=Object.freeze([0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]);
const assert=(p,m)=>{if(!p)throw Error(m)};
const clip=(x,l,h)=>Math.min(Math.max(x,l),h);
const round=x=>Math.round(x*1e8)/1e8;
const F=round(Math.exp(-Math.log(.9)/W[20])-1);
const epoch=t=>{assert(Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000,'invalid time');return t};
const stability=s=>{assert(Number.isFinite(s)&&s>=.001&&s<=36500,'invalid stability');return s};
const rate=g=>{assert(Number.isInteger(g)&&g>=1&&g<=4,'invalid grade');return g};
const retention=r=>{assert(Number.isFinite(r)&&r>0&&r<=1,'invalid retention');return r};
const d0=g=>round(W[4]-Math.exp((g-1)*W[5])+1);
function R(s,t){stability(s);assert(Number.isFinite(t)&&t>=0,'invalid elapsed days');return round(Math.pow(1+F*t/s,-W[20]))}
function interval(s,r){stability(s);retention(r);return Math.max(1,Math.round(s/F*(Math.pow(r,-1/W[20])-1)))}
function step(prev,g,t){
  rate(g);assert(Number.isFinite(t)&&t>=0,'invalid elapsed days');
  if(prev===null)return {D:clip(d0(g),1,10),S:W[g-1]};
  const {D,S}=prev;stability(S);assert(Number.isFinite(D)&&D>=1&&D<=10,'invalid difficulty');
  const r=R(S,t),d=clip(round(W[7]*d0(4)+(1-W[7])*(D+round(-W[6]*(g-3)*(10-D)/9))),1,10);
  let s;
  if(t===0){let mult=S**(-W[19])*Math.exp(W[17]*(g-3+W[18]));if(g>=2)mult=Math.max(mult,1);s=round(clip(S*mult,.001,36500))}
  else if(g===1){const raw=round(clip(W[11]*D**(-W[12])*((S+1)**W[13]-1)*Math.exp((1-r)*W[14]),.001,36500));s=clip(round(S/Math.exp(W[17]*W[18])),.001,raw)}
  else{s=round(clip(S*(1+Math.exp(W[8])*(11-D)*S**(-W[9])*(Math.exp((1-r)*W[10])-1)*(g===2?W[15]:1)*(g===4?W[16]:1)),.001,36500))}
  return {D:d,S:s};
}
function schedule(prev,g,now,target=.9){
  epoch(now);retention(target);assert(target>=.8&&target<=.97,'app retention .80-.97');
  if(prev!==null){epoch(prev.last);assert(now>=prev.last,'clock rollback')}
  const m=step(prev,g,prev===null?0:Math.floor((now-prev.last)/DAY));
  // Independent app policy, not upstream learning-step middleware.
  const delay=g===1?10*MIN:Math.min(36500,interval(m.S,target))*DAY;
  return {...m,last:now,due:epoch(now+delay)};
}
module.exports={DAY,MIN,VERSION,W,R,interval,step,schedule,assert};
