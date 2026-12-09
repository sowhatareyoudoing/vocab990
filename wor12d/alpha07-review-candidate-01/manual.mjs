import raw from "./pilot-package.json?raw";
import {openPr80Simulation} from "../arch-01/src/core-loop/transaction.mjs";
import {aggregateCommand, payload, checkNew} from "../alpha-world/adapter.mjs";

const status = document.querySelector("#status");
const card = document.querySelector("#card");
const actions = document.querySelector("#actions");
const key = "reviewer-v1";
const epoch = Date.UTC(2026, 0, 1, 3);
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function start() {
  if (location.origin !== "http://127.0.0.1:18771") throw Error("시험 주소 확인 필요");
  const {core, trial} = await openPr80Simulation(new TextEncoder().encode(raw));
  const open = indexedDB.open("wor12d-transition-01-manual-qa", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("profiles");
  const db = await requestResult(open);
  db.onversionchange = () => { db.close(); hold(Error("다시 열어 주세요")); };
  const read = () => requestResult(db.transaction("profiles").objectStore("profiles").get(key));
  let snapshot = await read();
  const id = () => "cmd_" + crypto.randomUUID().replaceAll("-", "").slice(0,16);
  async function save(next) {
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
    paint();
  }
  function button(label, action) {
    const b = document.createElement("button"); b.textContent = label;
    b.onclick = async () => {
      for (const item of actions.children) item.disabled = true;
      try { await action(); } catch (error) { hold(error); }
    };
    actions.append(b);
  }
  function paint() {
    card.replaceChildren(); actions.replaceChildren();
    if (snapshot === undefined) {
      status.textContent = "새 시험 슬롯";
      button("시험 슬롯 만들기", () => save(core.initial()));
      return;
    }
    core.validate(snapshot);
    const s = snapshot;
    const base = s.lastCommandAtMs ?? epoch;
    const now = s.pending ? base : base + 3000;
    const stage = (state, command, time=now) => core.stage(state, command, state.revision, time).snapshot;
    status.textContent = "학습 어휘 " + Object.keys(s.states).length + "/24 · 회상 " + s.events.length + "회 · 건물 " + s.world.buildings.length + "개 · " + s.world.credits + " Credits";
    if (!s.session) {
      button("시험 학습 시작", () => save(stage(s,{id:id(),kind:"start"})));
      return;
    }
    const cardId = s.pending?.cardId ?? core.plan(s,now).next;
    if (cardId) {
      const lesson = trial.begin(cardId);
      const {cue,instructionKo} = lesson.view();
      const heading = document.createElement("h2"); heading.textContent = cue.headword;
      const context = document.createElement("p"); context.textContent = cue.contextEn;
      card.append(heading,context,document.createTextNode(instructionKo));
      if (!s.pending) {
        button("회상 시도", () => {
          let next = s;
          if (!s.exposed.includes(cardId)) next = stage(next,{id:id(),kind:"expose",cardId});
          return save(stage(next,{id:id(),kind:"prepare",cardId,unaided:true}));
        });
      } else {
        button("정답 공개", () => {
          const {reveal} = lesson.reveal();
          const gloss = document.createElement("p"); gloss.textContent = reveal.displayGlossKo + " · " + reveal.exampleKo;
          card.append(gloss); actions.replaceChildren();
          for (const [grade,label] of [["again","다시 학습"],["good","기억함"]]) {
            button(label, () => {
              const response = lesson.selfReport(grade);
              const cmd = id();
              return save(stage(s,{id:cmd,kind:"recall",attemptId:s.pending.id,event:{
                eventId:"evt_"+cmd.slice(4),cardId:response.cardId,contentRevision:response.contentRevision,
                occurredAtMs:now,grade:response.grade
              }}));
            });
          }
        });
      }
    } else {
      button("다음 시험일", () => {
        const ended = stage(s,{id:id(),kind:"end"});
        return save(stage(ended,{id:id(),kind:"start"},now+86400000));
      });
    }
    if (!s.pending && s.world.credits >= 10 && s.world.buildings.length === 6) {
      button("연구소 건설 · 10 Credits", () => {
        const cmd = id();
        const build = payload({kind:"build",instanceId:"bld_"+cmd.slice(4),typeId:"research",x:0,z:0,turn:0},cmd);
        checkNew(s.world,build);
        return save(stage(s,aggregateCommand(build,s.world.revision)));
      });
    }
  }
  paint();
}
function hold(error) { actions.replaceChildren(); status.textContent = "시험 보류 · " + error.message; }
start().catch(hold);
