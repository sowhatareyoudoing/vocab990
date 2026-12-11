import "./mobile.css";
import "./device-review/device.css";
import raw from "./pilot-package.json?raw";
import {paintDashboard,paintCompletion} from "./dashboard.mjs";
import {attachCandidatePreview,attachWordJournal,markedExample,whenDue} from "./word-journal.mjs";
import {createPronunciation} from "./pronunciation.mjs";
import {openPr80Simulation,openLocalSupplement,ATTEMPT_TTL,OFFSET} from "../arch-01/src/core-loop/transaction.mjs";
import {aggregateCommand, payload, checkNew} from "../alpha-world/adapter.mjs";

const status = document.querySelector("#status");
const card = document.querySelector("#card");
const actions = document.querySelector("#actions");
const reopen = document.querySelector("#reopen");
reopen.onclick=()=>location.reload();
let lockWorld=()=>{};
let stopReviewRefresh=()=>{};
import {encode,decode,maxBytes} from "./manual-backup.mjs";
import {attachWorld} from "./manual-world.mjs";
const restored = new URLSearchParams(location.search).get("slot") === "restored";
import {deviceStore,validateDevice,packDevice,unpackDevice,committedReservation} from "./device-review/clock-store.mjs";
const timed=import.meta.env.MODE==="device-review" && new URLSearchParams(location.search).get("clock")==="device";
const localSupplement=import.meta.env.MODE==="device-review" && !import.meta.env.VITE_DEVICE_REVIEW_ORIGIN;
const requestedDeck=new URLSearchParams(location.search).get("deck");
const reviewDecks=[
  [null,"기본 24"],["supplement","일상 8"],["daily","생활 16"],
  ["candidates","신규 어휘 검토 24"],["topic-candidates","이동·요리 어휘 검토 24"],
  ["work-candidates","의사소통·업무 어휘 검토 24"]
];
const deck=localSupplement&&
  (requestedDeck==="beta"||!timed&&reviewDecks.some(([name])=>name===requestedDeck))?requestedDeck:null;
const keyPrefix=deck?(timed?"beta-device":deck):null;
const restoreKey=keyPrefix?keyPrefix+"-restored-v1":timed?"device-restored-1":"restored-v1";
const key=restored?restoreKey:keyPrefix?keyPrefix+"-v1":timed?"device-qa-1":"reviewer-v1";
function slotQuery({clock=timed,restore=false,catalog=deck}={}){
  const params=new URLSearchParams();
  if(catalog)params.set("deck",catalog);
  if(clock)params.set("clock","device");
  if(restore)params.set("slot","restored");
  return "?"+params;
}
const restoredQuery=slotQuery({restore:true});
const epoch = Date.UTC(2026, 0, 1, 3);
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function start() {
  const bundled = location.protocol === "capacitor:" && location.hostname === "review.wor12d.invalid" &&
    window.Capacitor?.getPlatform?.() === "ios" && !!window.webkit?.messageHandlers?.bridge;
  const hosted = import.meta.env.MODE === "device-review" && location.protocol === "https:" &&
    location.origin === import.meta.env.VITE_DEVICE_REVIEW_ORIGIN;
  const deviceReview = import.meta.env.MODE === "device-review" && (location.origin === "http://127.0.0.1:18772" || hosted);
  if (location.origin !== "http://127.0.0.1:18771" && !bundled && !deviceReview) throw Error("시험 주소 확인 필요");
  if (bundled || deviceReview) {
    document.querySelector("#home").hidden = true;
    document.querySelector("#clock-tools").hidden = true;
  }
  const audio=createPronunciation();
  const allowExpansion=deck==="beta";
  const {draw:drawWorld,showPanel,canBuildResearch,explore,lock}=attachWorld(hold,audio.stop,allowExpansion);
  lockWorld=lock;
  const completionWorld=document.querySelector("#completion-world");
  completionWorld.onclick=explore;
  const bytes=new TextEncoder().encode(raw);
  const {core, trial} = deck ? await openLocalSupplement(deck,bytes) : await openPr80Simulation(bytes,hosted);
  const drawWordJournal=attachWordJournal(trial,audio);
  const showCandidatePreview=deck?.endsWith("candidates")?attachCandidatePreview(trial):null;
  const total=trial.bindings().length;
  document.querySelector("#learned").max=total;
  const firstAction=document.querySelector("#dashboard-start");
  let launchStudy;
  firstAction.onclick=async()=>{
    firstAction.disabled=true;
    showPanel("study");
    try{await launchStudy?.();firstAction.disabled=false;}
    catch(error){hold(error);}
  };
  if(localSupplement&&!timed){
    const nav=document.querySelector("#catalog-switch");
    nav.hidden=false;
    for(const [label,items] of [
      ["기존 학습 묶음",[["beta","전체 어휘 72개"],...reviewDecks.slice(0,3)]],
      ["신규 어휘 검토",reviewDecks.slice(3)]
    ]){
      const group=document.createElement("div");
      group.className="catalog-group";
      group.setAttribute("role","group");
      group.setAttribute("aria-label",label);
      const heading=document.createElement("p");
      heading.textContent=label;
      group.append(heading);
      for(const [name,title] of items){
        const current=name===deck;
        const item=document.createElement(current?"span":"a");
        item.textContent=title;
        if(current)item.setAttribute("aria-current","page");
        else item.href=name?"?deck="+name:"?";
        group.append(item);
      }
      nav.append(group);
    }
    if(deck)document.querySelector("header p").textContent=total+"개 어휘 · 가상 시각";
    for(const a of document.querySelectorAll("details a"))a.href=a.href.includes("slot=restored")?restoredQuery:slotQuery();
  }
  const open = indexedDB.open("wor12d-transition-01-manual-qa", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("profiles");
  const db = await requestResult(open);
  db.onversionchange = () => { db.close(); hold(Error("다시 열어 주세요")); };
  const read = () => requestResult(db.transaction("profiles").objectStore("profiles").get(key));
  const device=timed?deviceStore(db,core,key):null;
  let initial=await read();
  if(initial!==undefined){
    if(timed)validateDevice(core,initial);
    else core.validate(initial);
  }
  let snapshot=timed?initial?.snapshot:initial;
  if(deviceReview){
    if(!deck||deck==="beta"){
      const link=document.querySelector("#clock-switch");
      link.href=slotQuery({clock:!timed});
      link.textContent=timed?"가상 시각으로 시험하기":"기기 시각으로 학습하기";
      link.hidden=false;
    }
    if(timed){
      document.querySelector("header p").textContent=deck==="beta"?"72개 어휘 · 기기 시각":"기기 시각 · 시험용";
      for(const a of document.querySelectorAll("details a"))a.href=a.href.includes("slot=restored")?restoredQuery:slotQuery();
    }
  }
  const output = document.querySelector("#backup-message");
  const deckLabel=deck==="beta"?"전체 어휘 72개":reviewDecks.find(([name])=>name===deck)[1];
  document.querySelector("#backup-context").textContent=
    [deckLabel,timed?"기기 시각":"가상 시각",restored?"조회 슬롯":"학습 슬롯"].join(" · ");
  const transfer = document.querySelector("#backup-text");
  const importFile = document.querySelector("#import-file");
  let backupInputRevision=0;
  function backupInputChanged(){backupInputRevision++;output.textContent="";}
  importFile.onchange=()=>{if(importFile.files.length)transfer.value="";backupInputChanged();};
  transfer.oninput=()=>{importFile.value="";backupInputChanged();};
  document.querySelector("#export").onclick = async () => {
    try {
      const raw = timed?await packDevice(core,await read()):await encode(core,trial,await read());
      importFile.value="";
      transfer.value = raw;
      backupInputChanged();
      const url = URL.createObjectURL(new Blob([raw],{type:"application/json"}));
      const a = document.createElement("a");
      const stamp=new Date().toISOString().replace(/\.\d+Z$/,"Z").replaceAll(":","-");
      a.href=url;
      a.download=["wor12d",deck??"basic",timed?"device":"virtual",stamp].join("-")+".json";
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      output.textContent="백업 생성 완료 · 파일 또는 아래 텍스트를 보관하세요.";
    } catch(error) { output.textContent=error.message; }
  };
  async function readBackup(){
    const file=importFile.files[0];
    if(file&&file.size>maxBytes)throw Error("백업 크기 제한");
    const raw=file?await file.text():transfer.value;
    if(!raw.trim())throw Error("백업 파일을 선택하거나 백업 텍스트를 붙여 넣어 주세요.");
    return timed?unpackDevice(core,raw):decode(core,trial,raw);
  }
  const inspectBackup=document.querySelector("#inspect-backup");
  inspectBackup.onclick=async()=>{
    inspectBackup.disabled=true;
    const revision=backupInputRevision;
    try{
      const value=await readBackup();
      if(revision!==backupInputRevision)return;
      const copy=timed?value.snapshot:value;
      const locked=timed&&value.guard!==null;
      output.textContent=(locked?"조회 전용 백업 확인 · ":"백업 확인 · ")+
        "학습 어휘 "+Object.keys(copy.states).length+"개 · 회상 "+copy.events.length+"회 · 시설 "+copy.world.buildings.length+"개";
    }catch(error){if(revision===backupInputRevision)output.textContent=error.message;}
    finally{inspectBackup.disabled=false;}
  };
  async function restoreBackup(asPrimary){
    const restoreButton=document.querySelector(asPrimary?"#restore-empty":"#restore");
    restoreButton.disabled=true;
    const revision=backupInputRevision;
    try {
      if(asPrimary&&(restored||snapshot!==undefined))throw Error("빈 학습 슬롯에서만 이어서 학습할 수 있습니다.");
      const recovered=await readBackup();
      if(revision!==backupInputRevision)throw Error("선택한 백업이 바뀌었습니다. 다시 복원해 주세요.");
      if(asPrimary&&timed&&recovered.guard!==null)throw Error("미확정 기기 시각 백업은 조회 슬롯에서만 열 수 있습니다.");
      const destination=asPrimary?key:restoreKey;
      const tx=db.transaction("profiles","readwrite");
      const done=new Promise((resolve,reject)=>{
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(Error("대상 슬롯에 기록이 있거나 저장에 실패했습니다."));
      });
      tx.objectStore("profiles").add(recovered,destination);
      await done;
      if(asPrimary)location.reload();
      else location.search=restoredQuery;
    } catch(error){
      output.textContent=error.message;
      restoreButton.disabled=asPrimary?(restored||snapshot!==undefined):restored;
    }
  }
  document.querySelector("#restore").onclick=()=>restoreBackup(false);
  document.querySelector("#restore-empty").onclick=()=>restoreBackup(true);
  const id = () => "cmd_" + crypto.randomUUID().replaceAll("-", "").slice(0,16);
  let saving=false;
  async function save(expected,orders=[]) {
    if(restored)throw Error("조회 전용 슬롯");
    if(saving||snapshot!==expected)return false;
    saving=true;
    for(const control of document.querySelectorAll("#actions button,#study-finish,#facility-actions button,#build-confirm button,#expansion-actions button"))control.disabled=true;
    try{
      if(timed){
        // The durable clock samples the accepted time and stages these commands.
        snapshot=await device.commit(expected,orders.map(({command})=>command));
      }else{
        let next=expected??core.initial();
        for(const {command,time} of orders)next=core.stage(next,command,next.revision,time).snapshot;
        await persistVirtual(next);
      }
      paint();
      return true;
    }
    finally{saving=false;}
  }
  async function persistVirtual(next) {
    core.validate(next);
    const tx = db.transaction("profiles", "readwrite");
    const store = tx.objectStore("profiles");
    const done = new Promise((resolve,reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error("기록 충돌 · 다시 열어 주세요"));
    });
    const check = store.get(key);
    check.onsuccess = () => {
      try {
        const current = check.result;
        if (current !== undefined) core.validate(current);
        if (JSON.stringify(current) !== JSON.stringify(snapshot)) throw Error("revision conflict");
        if (current === undefined) store.add(next,key);
        else store.put(next,key);
      } catch { tx.abort(); }
    };
    await done;
    snapshot = await read();
    core.validate(snapshot);
    if (JSON.stringify(snapshot) !== JSON.stringify(next)) throw Error("저장 확인 필요 · 다시 열어 주세요");
  }
  function button(label, action) {
    const b = document.createElement("button"); b.textContent = label;
    b.onclick = async () => {
      for (const item of actions.children) item.disabled = true;
      try { await action(); } catch (error) { hold(error); }
    };
    actions.append(b);
  }
  const planText = document.querySelector("#study-plan");
  const feedback=document.querySelector("#recall-feedback");
  const finishStudy=document.querySelector("#study-finish");
  const deviceNow=s=>Math.max(s.lastCommandAtMs??0,Date.now());
  const dayMs=86400000,zoneOffset=OFFSET*60000;
  let dueTimer,paused=false,reviewHeld=false;
  stopReviewRefresh=()=>{reviewHeld=true;clearTimeout(dueTimer);};
  function scheduleReviewRefresh(s,now){
    clearTimeout(dueTimer);
    if(document.hidden||reviewHeld)return;
    let next=(Math.floor((now+zoneOffset)/dayMs)+1)*dayMs-zoneOffset;
    for(const state of Object.values(s.states))if(state.due>now)next=Math.min(next,state.due);
    if(s.pending&&s.pending.preparedAtMs+ATTEMPT_TTL>now)next=Math.min(next,s.pending.preparedAtMs+ATTEMPT_TTL);
    dueTimer=setTimeout(refreshClock,Math.min(dayMs,Math.max(50,next-Date.now()+20)));
  }
  function refreshClock(){
    if(document.hidden||reviewHeld||!snapshot||initial?.guard)return;
    if(saving||firstAction.disabled){dueTimer=setTimeout(refreshClock,250);return;}
    try{
      const now=deviceNow(snapshot);
      if(!snapshot.pending||core.pendingIssue(snapshot,now))paint();
      else{
        paintDashboard(snapshot,core.previewPlan(snapshot,now),now,{total,timed,locked:false});
        scheduleReviewRefresh(snapshot,now);
      }
    }catch(error){hold(error);}
  }
  if(timed&&!restored){
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){paused=true;clearTimeout(dueTimer);return;}
      if(!paused)return;
      paused=false;
      refreshClock();
    });
    window.addEventListener("pagehide",()=>clearTimeout(dueTimer));
    window.addEventListener("pageshow",event=>{if(event.persisted)refreshClock();});
  }
  function paint() {
    showCandidatePreview?.(snapshot?.pending);
    clearTimeout(dueTimer);
    firstAction.hidden=false;
    finishStudy.hidden=true;
    audio.stop();
    launchStudy=null;
    planText.textContent = "";
    feedback.textContent="";
    document.querySelector("#completion").hidden=true;
    card.replaceChildren(); actions.replaceChildren();
    document.querySelector("#export").disabled = snapshot === undefined;
    document.querySelector("#restore").disabled = restored;
    document.querySelector("#restore-empty").disabled = restored || snapshot!==undefined;
    if (snapshot === undefined) {
      const blank=core.initial();
      const now=timed?Date.now():epoch;
      paintDashboard(blank,core.previewPlan(blank,now),now,{total,timed,locked:restored});
      document.querySelector("#product-nav").hidden=false;
      document.querySelector("#tab-world").disabled=restored;
      if (restored) { status.textContent="복원 슬롯이 비어 있습니다."; return; }
      drawWorld(blank,null);
      status.textContent = "새 시험 슬롯";
      button("시험 슬롯 만들기", () => save(undefined));
      firstAction.textContent="오늘의 학습 시작";
      launchStudy=async()=>{
        if(timed){
          if(await save(undefined))await launchStudy?.();
        }else{
          await save(undefined,[{command:{id:id(),kind:"start"},time:epoch+3000}]);
        }
      };
      return;
    }
    const s = snapshot;
    const base = s.lastCommandAtMs ?? epoch;
    const now = timed ? deviceNow(s) : s.pending ? base : base + 3000;
    const submit = (command,time=now) => save(s,[{command,time}]);
    status.textContent = "학습 어휘 " + Object.keys(s.states).length + " / "+total+" · 회상 " + s.events.length + "회 · 건물 " + s.world.buildings.length + "개 · " + s.world.credits + " Credits";
    document.querySelector("#learned")?.setAttribute("value",String(Object.keys(s.states).length));
    const locked = restored || (timed && initial?.guard);
    const displayedTime=locked?base:now;
    const dashboardPlan=core.previewPlan(s,displayedTime);
    paintDashboard(s,dashboardPlan,displayedTime,{total,timed,locked});
    drawWordJournal(s,displayedTime,timed,locked);
    document.querySelector("#tab-world").disabled=false;
    const place = intent => {
      const cmd = id();
      const order = intent.kind==="build"
        ? {kind:"build",instanceId:"bld_"+cmd.slice(4),typeId:"research",x:intent.x,z:intent.z,turn:intent.turn}
        : intent;
      const command=payload(order,cmd);
      checkNew(s.world,command,allowExpansion);
      return submit(aggregateCommand(command,s.world.revision));
    };
    drawWorld(s,!locked&&!s.pending?place:null);
    if (restored) { status.textContent="복원 슬롯 · 조회 전용 · "+status.textContent; return; }
    if(timed && initial?.guard){
      status.textContent+=" · 미확정 기록 · 조회 전용";
      const committed=committedReservation(initial);
      if(committed||device.canDiscardReservation(initial)){
        planText.textContent=committed?"기록이 저장되었습니다. 확인을 마치면 이어서 학습할 수 있습니다.":
          "저장이 중단됐습니다. 기존 기록을 확인한 뒤 이어서 학습할 수 있습니다.";
        button(committed?"저장 결과 확인":"기존 기록 확인하고 계속",async()=>{
          const resolved=await device.reconcile(initial);
          if(!resolved){
            paint();
            planText.textContent="다른 창에서 아직 저장하고 있습니다. 완료 후 다시 확인해 주세요.";
            return;
          }
          initial=resolved;
          snapshot=resolved.snapshot;
          paint();
        });
      } else {
        planText.textContent="저장 여부를 확인할 수 없습니다. 백업에서 원래 기록을 확인할 수 있습니다.";
      }
      return;
    }
    if(timed)scheduleReviewRefresh(s,now);
    if(timed && s.pending && core.pendingIssue(s,now)){
      button("만료된 시도 취소",()=>submit({id:id(),kind:"cancel"}));return;
    }
    if (!s.session) {
      if(timed&&!dashboardPlan.reviewCardIds.length&&!dashboardPlan.newCardIds.length){
        firstAction.hidden=true;
        planText.textContent=document.querySelector("#dashboard-summary").textContent;
        return;
      }
      launchStudy=()=>submit({id:id(),kind:"start"});
      firstAction.textContent="오늘의 학습 시작";
      button("시험 학습 시작",launchStudy);
      return;
    }
    const plan = core.plan(s,now);
    const cardId = s.pending?.cardId ?? plan.next;
    const completeStudy=async()=>{
      const saved=await submit({id:id(),kind:"end"},deviceNow(s));
      if(saved){
        showPanel("home");
        document.querySelector("#dashboard-title").focus({preventScroll:true});
      }
      return saved;
    };
    if(timed&&!s.pending&&cardId){
      finishStudy.hidden=false;finishStudy.disabled=false;
      finishStudy.onclick=async()=>{
        finishStudy.disabled=true;
        try{
          if(!await completeStudy())finishStudy.disabled=false;
        }catch(error){hold(error);}
      };
    }
    if(cardId) {
      const due=plan.reviewCardIds.length, fresh=plan.newCardIds.length;
      planText.textContent = (s.states[cardId] ? "복습" : "새 단어")+" · 복습 "+due+"개 · 새 단어 "+fresh+"개 · 이번 학습 "+s.session.attempts+"회";
    }
    if (cardId) {
      const lesson = trial.begin(cardId);
      const {cue,instructionKo} = lesson.view();
      const heading = document.createElement("h2"); heading.textContent = cue.headword;
      heading.lang="en";
      const context=markedExample(cue);
      const hint = document.createElement("small"); hint.textContent = instructionKo;
      card.append(heading,context,hint,audio.controls(cue.headword,cue.contextEn));
      if (!s.pending) {
        button("회상 시도", () => {
          const at=timed?deviceNow(s):now;
          if(timed&&core.plan(s,at).next!==cardId){paint();return;}
          const commands=[];
          if (!s.exposed.includes(cardId)) commands.push({id:id(),kind:"expose",cardId});
          commands.push({id:id(),kind:"prepare",cardId,unaided:true});
          return save(s,commands.map(command=>({command,time:at})));
        });
      } else {
        button("정답 공개", () => {
          const {reveal} = lesson.reveal();
          const answer=document.createElement("div");
          answer.className="answer-text";
          answer.tabIndex=-1;
          const gloss=document.createElement("strong");
          gloss.textContent=reveal.displayGlossKo;
          const translation=document.createElement("p");
          translation.textContent=reveal.exampleKo;
          hint.remove();
          answer.append(gloss,translation);
          if(reveal.senseScopeKo){
            const scope=document.createElement("small");
            scope.textContent=reveal.senseScopeKo;answer.append(scope);
          }
          card.append(answer);
          actions.replaceChildren();
          for (const [grade,label] of [["again","다시 학습"],["good","기억함"]]) {
            button(label, async() => {
              const at=timed?deviceNow(s):now;
              if(timed&&core.pendingIssue(s,at)){paint();return;}
              const response = lesson.selfReport(grade);
              const cmd = id();
              const saved=await submit({id:cmd,kind:"recall",attemptId:s.pending.id,event:{
                eventId:"evt_"+cmd.slice(4),cardId:response.cardId,contentRevision:response.contentRevision,
                occurredAtMs:at,grade:response.grade
              }},at);
              if(saved){
                const learned=snapshot.states[response.cardId];
                feedback.textContent=cue.headword+" · 다음 복습 "+whenDue(learned.due,learned.last,timed);
              }
            });
          }
          answer.focus({preventScroll:true});
        });
      }
    } else {
      const upcoming=Object.values(s.states).map(state=>state.due).filter(due=>due>now).sort((a,b)=>a-b)[0];
      paintCompletion(s);
      completionWorld.textContent=canBuildResearch()?"연구소 배치하기":"기지 보기";
      planText.textContent="이번 학습 완료"+(timed&&upcoming?" · 다음 복습 "+new Intl.DateTimeFormat("ko",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"Asia/Seoul"}).format(upcoming):"");
      if(timed) button("학습 마치기",completeStudy);
      else button("다음 시험일", () => save(s,[
        {command:{id:id(),kind:"end"},time:now},
        {command:{id:id(),kind:"start"},time:now+86400000}
      ]));
    }
  }
  paint();
}
function hold(error) {
  actions.replaceChildren();
  document.querySelector("#study-finish").hidden=true;
  document.querySelector("#dashboard-start").disabled=true;
  lockWorld();
  stopReviewRefresh();
  reopen.hidden=false;
  status.textContent = "시험 보류 · " + error.message;
}
start().catch(hold);
