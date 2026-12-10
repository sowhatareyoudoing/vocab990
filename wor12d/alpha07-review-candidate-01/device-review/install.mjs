const message=document.querySelector("#offline-status");
try {
 const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
 const report=()=>{message.textContent=registration.waiting?"새 버전 준비됨 · 모든 앱 창을 닫고 다시 여세요.":location.protocol==="https:"?"파일 저장 완료 · 재실행 시 인증 연결 필요":"오프라인 사용 준비 완료";};
 registration.addEventListener("updatefound",()=>registration.installing?.addEventListener("statechange",()=>{if(registration.waiting)report()}));
 await navigator.serviceWorker.ready; report();
} catch { message.textContent="오프라인 준비 실패 · 연결 상태에서 다시 여세요."; }
