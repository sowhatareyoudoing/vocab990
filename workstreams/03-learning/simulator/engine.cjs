// VOCAB 990 independent research prototype 0.1.0; no I/O or production storage.
const DAY=86400000, MIN=60000, VERSION="0.1.0", MODEL="fsrs6-equation-prototype";
const W=Object.freeze([0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]);
function check(ok,msg){if(!ok)throw new Error(msg)}

function clip(x,a,b){return Math.max(a,Math.min(b,x))}

function epoch(x){check(Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000,"invalid epoch");return x}

function grade(g){check([1,2,3,4].includes(g),"invalid grade");return g}

function target(r){check(Number.isFinite(r)&&r>=.8&&r<=.97,"retention range .80-.97");return r}

function retrievability(s,t){check(Number.isFinite(s)&&s>0&&Number.isFinite(t)&&t>=0,"invalid S/t");return (1+(Math.pow(.9,-1/W[20])-1)*t/s)**(-W[20])}

function interval(s,r){target(r);check(Number.isFinite(s)&&s>0,"invalid S");return s*(Math.pow(r,-1/W[20])-1)/(Math.pow(.9,-1/W[20])-1)}

function initialD(g){return W[4]-Math.exp(W[5]*(g-1))+1}

function memory(previous,g,now){
  grade(g);epoch(now);
  if(previous===null)return {D:clip(initialD(g),1,10),S:W[g-1],last:now};
  const {D,S,last}=previous;epoch(last);check(now>=last&&Number.isFinite(D)&&D>=1&&D<=10&&Number.isFinite(S)&&S>=.001&&S<=36500,"invalid memory or clock rollback");
  const t=Math.floor((now-last)/DAY),R=retrievability(S,t);let next;
  if(t===0){const inc=Math.exp(W[17]*(g-3+W[18]))*S**(-W[19]);next=S*(g>=2?Math.max(1,inc):inc)}
  else if(g===1)next=Math.min(S,W[11]*D**(-W[12])*((S+1)**W[13]-1)*Math.exp(W[14]*(1-R)));
  else next=S*(1+Math.exp(W[8])*(11-D)*S**(-W[9])*Math.expm1(W[10]*(1-R))*(g===2?W[15]:1)*(g===4?W[16]:1));
  return {D:clip(W[7]*initialD(4)+(1-W[7])*(D-W[6]*(g-3)*(10-D)/9),1,10),S:clip(next,.001,36500),last:now}
}

function schedule(previous,g,now,r=.9){target(r);const m=memory(previous,g,now),delay=g===1?10*MIN:Math.max(1,Math.min(36500,Math.round(interval(m.S,r))))*DAY;return {...m,due:epoch(now+delay)}}

function legacy(previous,ok,now){epoch(now);check(typeof ok==="boolean","boolean required");const n=ok?Math.min(60,Math.max(1,(previous?.interval||0)*2)):0;return {interval:n,due:epoch(now+(ok?n*DAY:10*MIN))}}

function knownDue(now,index){epoch(now);check(Number.isSafeInteger(index)&&index>=0,"index");return epoch(now+(7+index%14)*DAY)}

function plan({remaining,days,budget,due,newMax=100,reserve=7}){for(const n of [remaining,days,budget,due,newMax,reserve])check(Number.isSafeInteger(n)&&n>=0,"invalid plan");const learningDays=Math.max(0,days-reserve),required=learningDays?Math.ceil(remaining/learningDays):remaining?null:0;const reviews=Math.min(due,budget),available=Math.min(remaining,newMax,Math.max(0,budget-reviews),required??0);return {reviews,newCards:learningDays?available:0,required,backlog:due-reviews,shortfall:remaining>0&&(!learningDays||required>available)}}

function eventStore(ids,retention=.9){
  target(retention);const catalog=new Set(ids);check(catalog.size===ids.length&&ids.every(id=>/^v\d{6}$/.test(id)&&id!=="v000000"),"invalid catalog");
  const seen=new Map(),states=new Map(),events=[];let lastTime=-1;
  return {apply(e){
    check(e&&Object.keys(e).sort().join(",")==="at,eventId,grade,kind,prompt,source,wordId","event fields");
    check(typeof e.eventId==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(e.eventId)&&catalog.has(e.wordId),"event identity");
    epoch(e.at);grade(e.grade);check(e.kind==="recall"&&e.prompt==="en-ko"&&["four-grade","binary"].includes(e.source),"not eligible recall");
    check(e.source!=="binary"||[1,3].includes(e.grade),"binary mapping");
    const normalized=JSON.stringify([e.eventId,e.wordId,e.at,e.grade,e.kind,e.prompt,e.source]);
    if(seen.has(e.eventId)){check(seen.get(e.eventId)===normalized,"duplicate conflict");return {duplicate:true}}
    check(e.at>=lastTime,"out of order event");
    const next=schedule(states.get(e.wordId)??null,e.grade,e.at,retention);
    const frozen=Object.freeze({...e});states.set(e.wordId,Object.freeze(next));seen.set(e.eventId,normalized);events.push(frozen);lastTime=e.at;
    return {duplicate:false,state:{...next}}
  },get(id){const s=states.get(id);return s?{...s}:null},log(){return events.map(e=>({...e}))}}
}

function random(seed){check(Number.isSafeInteger(seed),"seed");let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}}

function simulate({algorithm="fsrs",retention=.9,count=4000,days=120,budget=250,newMax=40,seed=42,knownFraction=.2,truth="exponential",reserve=7}={}){
  check(["fsrs","legacy"].includes(algorithm)&&["exponential","power"].includes(truth),"scenario");target(retention);
  for(const n of [count,days,budget,newMax,reserve])check(Number.isSafeInteger(n)&&n>=0,"scenario integer");
  check(count>0&&count<=10000&&days>0&&days<=365&&budget<=10000&&knownFraction>=0&&knownFraction<=1,"scenario limits");
  const rng=random(seed),start=Date.UTC(2026,0,1),end=start+days*DAY,knownCount=Math.floor(count*knownFraction);
  const cards=Array.from({length:count},(_,i)=>({id:i,known:i<knownCount,introduced:i<knownCount,due:i<knownCount&&algorithm==="fsrs"?knownDue(start,i):Infinity,last:i<knownCount?start:null,strength:i<knownCount?15+30*rng():0,ability:.5+rng(),m:null,l:null}));
  const prob=(c,now)=>c.last===null?0:truth==="exponential"?Math.exp(-Math.max(0,now-c.last)/DAY/c.strength):1/(1+Math.max(0,now-c.last)/DAY/c.strength);
  let total=0,correct=0,reviewed=0,peak=0,newCount=0,rechecks=0,first=0,failed=0,backlogPeak=0;const daily=[];
  for(let d=0;d<days;d++){
    let used=0;const now=start+d*DAY, dueCount=cards.filter(c=>c.due<=now).length;
    const p=plan({remaining:count-knownCount-newCount,days:days-d,budget,due:dueCount,newMax,reserve});
    function recall(c,at,isNew){
      const wasKnown=c.known,pr=isNew?0.65:prob(c,at),ok=rng()<pr;
      if(!isNew){reviewed++;correct+=Number(ok)}else{newCount++;first++}
      if(wasKnown){rechecks++;c.known=false}
      if(!ok)failed++;
      c.strength=isNew?(ok?3:1)*c.ability:ok?Math.min(3650,c.strength*(1+(.5+1.5*(1-pr))*c.ability)):Math.max(.5,c.strength*.22);
      c.last=at;c.introduced=true;
      if(algorithm==="fsrs"){c.m=schedule(c.m,ok?3:1,at,retention);c.due=c.m.due}else{c.l=legacy(c.l,ok,at);c.due=c.l.due}
      used++;total++;
    }
    const eligible=cards.filter(c=>c.due<=now).sort((a,b)=>a.due-b.due||a.id-b.id);
    for(const c of eligible){if(used>=budget)break;recall(c,now,false)}
    let added=0;for(const c of cards){if(used>=budget||added>=p.newCards)break;if(!c.introduced){recall(c,now,true);added++}}
    // Second daily session permits 10-minute lapse; a further lapse waits until next session/day.
    const later=now+30*MIN;
    for(const c of cards.filter(c=>c.due<=later).sort((a,b)=>a.due-b.due||a.id-b.id)){if(used>=budget)break;recall(c,later,false)}
    const backlog=cards.filter(c=>c.due<=later).length;backlogPeak=Math.max(backlogPeak,backlog);peak=Math.max(peak,used);daily.push({day:d+1,used,added,backlog});
  }
  const expected=cards.reduce((a,c)=>a+prob(c,end),0),introduced=knownCount+newCount;
  return {algorithm,retention:algorithm==="fsrs"?retention:null,truth,seed,count,days,budget,newMax,knownCount,introduced,newCount,rechecks,total,reviewed,correct,failed,reviewAccuracy:reviewed?correct/reviewed:null,meanExpectedRecall:expected/count,expectedRecallAmongIntroduced:introduced?expected/introduced:null,peak,backlogPeak,examBacklog:cards.filter(c=>c.due<=end).length,daily}
}

function sweep(opts={}){return [.85,.9,.93,.95].map(retention=>simulate({...opts,algorithm:"fsrs",retention})).concat(simulate({...opts,algorithm:"legacy"}))}

function recommend(results){check(results.length>0,"results");const feasible=results.filter(x=>x.algorithm==="fsrs"&&x.introduced===x.count&&x.examBacklog===0);return {status:feasible.length?"feasible-by-proxy":"capacity-shortfall-or-due-backlog",choice:feasible.sort((a,b)=>b.meanExpectedRecall-a.meanExpectedRecall||a.total-b.total)[0]?.retention??null}}

module.exports={DAY,MIN,VERSION,MODEL,W, retrievability,interval,memory,schedule,legacy,knownDue,plan,eventStore,simulate,sweep,recommend,check};
