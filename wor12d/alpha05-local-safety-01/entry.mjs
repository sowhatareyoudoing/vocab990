import {connect,allowedOrigin} from "./store.mjs";
if(!allowedOrigin())throw Error("isolated");
window.safetyTest=Object.freeze({connect});
document.getElementById("status").textContent="합성 관측 시험 준비 · 실제 사용자 기록 및 UTC 인증 없음";
