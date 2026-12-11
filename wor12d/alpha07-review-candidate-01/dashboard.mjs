const DAY=86400000;
const date=new Intl.DateTimeFormat("ko",{month:"short",day:"numeric",weekday:"short",timeZone:"Asia/Seoul"});
const hour=new Intl.DateTimeFormat("ko",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Seoul"});
const get=id=>document.getElementById("dashboard-"+id);
const day=value=>Math.floor((value+9*3600000)/DAY);
const emptyKinds=()=>({new:0,review:0,correction:0});
const describeKinds=kinds=>"새 단어 "+kinds.new+"회 · 정기 복습 "+kinds.review+"회 · 재시도 "+kinds.correction+"회";

function paintHistory(snapshot,now){
  const panel=document.querySelector("#study-history");
  panel.hidden=snapshot.events.length===0;
  if(panel.hidden)return;
  const today=day(now),first=today-6,counts=Array(7).fill(0);
  const kinds=emptyKinds(),attempts=new Map(),sessions=new Set();
  for(const {kind,payload} of snapshot.world.journal){
    if(kind==="reward")attempts.set(payload.eventId,payload.attemptKind);
  }
  let recalled=0;
  for(const [index,event] of snapshot.events.entries()){
    const offset=day(event.occurredAtMs)-first;
    if(offset>=0&&offset<7){
      counts[offset]++;
      sessions.add(snapshot.audits[index].sessionId);
      const kind=attempts.get(event.eventId);
      kinds[kind]++;
      if(kind==="review"&&event.grade==="good")recalled++;
    }
  }
  const max=Math.max(1,...counts);
  const reviewSummary=kinds.review?"정기 복습 자기평가에서 기억함 "+recalled+"/"+kinds.review+"회":"아직 정기 복습 기록이 없습니다.";
  document.querySelector("#history-summary").textContent="학습 "+sessions.size+"회 · "+reviewSummary;
  document.querySelector("#history-breakdown").textContent=describeKinds(kinds);
  document.querySelector("#history-days").replaceChildren(...counts.map((count,index)=>{
    const li=document.createElement("li");
    const label=index===6?"오늘":(6-index)+"일 전";
    li.setAttribute("aria-label",label+" 회상 "+count+"회");
    const bar=document.createElement("span");bar.style.setProperty("--height",100*count/max+"%");
    const caption=document.createElement("small");caption.textContent=index===6?"오늘":"−"+(6-index);
    li.append(bar,caption);return li;
  }));
}

export function paintDashboard(snapshot,plan,now,{total,timed,locked}){
  const ready=plan.reviewCardIds.length,waiting=plan.dueBacklog??0;
  const due=ready+waiting,fresh=plan.newCardIds.length;
  const learned=Object.keys(snapshot.states).length;
  get("due").textContent=locked?"—":due;
  get("new").textContent=locked?"—":fresh;
  get("learned").textContent=learned+" / "+total;
  get("summary").textContent=locked?"저장한 학습 기록을 볼 수 있습니다.":
    snapshot.pending?"이어서 회상할 단어가 있습니다.":
    ready?"복습할 단어부터 학습합니다.":
    waiting?(plan.remainingSession===0?"이번 학습의 회상 한도에 도달했습니다.":"오늘의 복습 한도에 도달했습니다."):
    fresh?"오늘 배울 새 단어가 있습니다.":"지금 예정된 학습을 마쳤습니다.";
  get("start").textContent=locked?"학습 기록 보기":
    snapshot.session?(snapshot.pending||ready||fresh?"학습 이어서 하기":"완료 화면 보기"):"학습 열기";
  const dates=new Map();
  const today=day(now);
  for(const {due} of Object.values(snapshot.states)){
    const index=day(due);
    if(index<today || due<=now)continue;
    const entry=dates.get(index)??{count:0,earliest:due};
    entry.count++;entry.earliest=Math.min(entry.earliest,due);
    dates.set(index,entry);
  }
  const entries=[...dates].sort((a,b)=>a[0]-b[0]);
  function scheduleRow(when,count){
    const li=document.createElement("li");
    const label=document.createElement("span");label.textContent=when;
    const amount=document.createElement("strong");amount.textContent=count+"개";
    li.append(label,amount);
    return li;
  }
  function upcomingRow([index,{count,earliest}]){
    const when=index===today?(timed?"오늘 "+hour.format(earliest)+"부터":"오늘 중"):
      index===today+1?(timed?"내일":"다음 학습일"):
      timed?date.format(index*DAY):(index-today)+"일 뒤";
    return scheduleRow(when,count);
  }
  const rows=entries.slice(0,3).map(upcomingRow);
  const later=locked?[]:entries.slice(3);
  const disclosure=get("later");
  disclosure.hidden=later.length===0;
  if(disclosure.hidden)disclosure.open=false;
  get("later-title").textContent="이후 복습 일정 · "+later.reduce((total,[,{count}])=>total+count,0)+"개";
  get("later-schedule").replaceChildren(...later.map(upcomingRow));
  if(due)rows.unshift(scheduleRow("복습 대기",due));
  if(locked||!rows.length){
    const li=document.createElement("li");
    li.textContent=locked?"읽기 전용 기록의 복습 일정은 표시하지 않습니다.":"예정된 복습이 없습니다.";
    rows.splice(0,rows.length,li);
  }
  get("schedule").replaceChildren(...rows);
  get("show-due").hidden=locked||Boolean(snapshot.pending)||due===0;
  const previousSession=snapshot.audits.at(-1)?.sessionId;
  const lastSession=document.querySelector("#last-session");
  lastSession.hidden=!previousSession||previousSession===snapshot.session?.id;
  if(!lastSession.hidden){
    const {count,breakdown,assessment,earned}=sessionResult(snapshot,previousSession);
    document.querySelector("#last-session-assessment").textContent="회상 "+count+"회 · "+assessment;
    document.querySelector("#last-session-breakdown").textContent=breakdown;
    document.querySelector("#last-session-credit").textContent="기지 건설 자원 +"+earned+" Credits";
  }
  paintHistory(snapshot,now);
  get("world").textContent="기지 · 시설 "+snapshot.world.buildings.length+"개 · 건설 자원 "+snapshot.world.credits+" Credits";
}

function sessionResult(snapshot,sessionId){
  const attempts=snapshot.events.filter((event,index)=>snapshot.audits[index].sessionId===sessionId);
  const eventIds=new Set(attempts.map(event=>event.eventId));
  const earned=snapshot.world.ledger.reduce((total,row)=>total+(row.kind==="reward"&&eventIds.has(row.sourceId)?row.delta:0),0);
  const good=attempts.filter(event=>event.grade==="good").length;
  const kinds=emptyKinds();
  for(const {kind,payload} of snapshot.world.journal){
    if(kind==="reward"&&eventIds.has(payload.eventId))kinds[payload.attemptKind]++;
  }
  const breakdown=describeKinds(kinds);
  return {count:attempts.length,breakdown,assessment:"기억함 "+good+"회 · 다시 학습 "+(attempts.length-good)+"회",earned};
}

export function paintCompletion(snapshot){
  const {count,breakdown,assessment,earned}=sessionResult(snapshot,snapshot.session.id);
  document.querySelector("#completion-recall").textContent="회상 "+count+"회";
  document.querySelector("#completion-assessment").textContent=assessment;
  document.querySelector("#completion-breakdown").textContent=breakdown;
  document.querySelector("#completion-credit").textContent="기지 건설 자원 +"+earned+" Credits";
  document.querySelector("#completion").hidden=false;
}
