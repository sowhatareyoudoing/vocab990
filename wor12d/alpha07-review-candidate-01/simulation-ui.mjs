import raw from "./pilot-package.json?raw";
import {simulate} from "./simulation.mjs";
import {openPr80Simulation} from "../arch-01/src/core-loop/transaction.mjs";

const bytes = new TextEncoder().encode(raw);
const button = document.querySelector("#run");
const status = document.querySelector("#status");
const key = "completed-v1";
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function start() {
  if (location.origin !== "http://127.0.0.1:18771") throw Error("내부 시험 주소 확인 필요");
  const {core} = await openPr80Simulation(bytes);
  const open = indexedDB.open("wor12d-transition-01-qa", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("simulation");
  const db = await requestResult(open);
  db.onversionchange = () => { db.close(); button.disabled = true; };
  async function read() {
    const record = await requestResult(db.transaction("simulation").objectStore("simulation").get(key));
    if (record === undefined) return false;
    core.validate(record);
    if (Object.keys(record.states).length !== 24 || record.commands.at(-1)?.command.payload?.kind !== "build") throw Error("불완전한 시험 기록");
    status.textContent = "저장 확인 · 어휘 24개 · 회상 " + record.events.length + "회 · 건물 " + record.world.buildings.length + "개 · 잔액 " + record.world.credits + " Credits";
    return true;
  }
  if (await read()) return;
  button.disabled = false;
  status.textContent = "실행 준비";
  button.onclick = async () => {
    button.disabled = true;
    try {
      const snapshot = await simulate(bytes);
      const tx = db.transaction("simulation", "readwrite");
      const done = new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || Error("저장 중단"));
      });
      tx.objectStore("simulation").add(snapshot, key);
      await done;
      if (!await read()) throw Error("저장 확인 실패");
    } catch (error) { status.textContent = "시험 보류 · " + error.message; }
  };
}
start().catch(error => { status.textContent = "시험 보류 · " + error.message; });
