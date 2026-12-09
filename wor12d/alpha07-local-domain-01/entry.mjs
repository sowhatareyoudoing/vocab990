import {connect,allowedOrigin} from "./store.mjs";import {connectHost} from "./host.mjs";
if(!allowedOrigin())throw Error("isolated");
window.domainTest=Object.freeze({connect,connectHost});
document.getElementById("status").textContent="내부 합성 기록 시험 · UTC 미검증 · 실제 사용자 기록 없음";
