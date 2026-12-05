import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {FIXTURES} from "../slice/content.mjs";
import {openStore} from "./store.mjs";
import {plan,backup,parseBackup,estimatedRetention,dayLabel,POLICY} from "./transaction.mjs";
import {mount} from "../integration/render.mjs";
import {initial as initialWorld} from "../integration/domain.mjs";
import "../slice/slice.css";
const rand=prefix=>prefix+"_"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
function App(){
 const [s,setS]=useState(null),[tab,setTab]=useState("홈"),[msg,setMsg]=useState("저장소 확인 중"),[busy,setBusy]=useState(false),[pending,setPending]=useState(null),[now,setNow]=useState(Date.now()),[ready,setReady]=useState(false),[report,setReport]=useState("");
 const db=useRef(null),lock=useRef(false),scene=useRef(null),view=useRef(null),loading=useRef(false);
 useEffect(()=>{let alive=true;openStore().then(async d=>{if(!alive){d.close();return;}db.current=d;const n=await d.init();if(alive){setS(n);setNow(Date.now());setMsg("FSRS 저장소 준비");}}).catch(e=>setMsg("저장소 오류: "+e.message));const timer=setInterval(()=>setNow(Date.now()),1000);return()=>{alive=false;clearInterval(timer);db.current?.close();};},[]);
 useEffect(()=>{if(tab!=="세계"||!s||loading.current)return;loading.current=true;mount(scene.current,()=>{},e=>{setReady(false);setMsg(e+" / 새로고침으로 복구");},"design02-assets").then(v=>{view.current=v;v.update(initialWorld());setReady(true);}).catch(e=>setMsg("3D 오류: "+e.message));},[tab,s]);
 let p=null,clockError=null;try{if(s)p=plan(s,now);}catch(e){clockError=e.message;}
 const attempt=s?.session?.pending,card=FIXTURES.find(c=>c.cardId===(attempt?.cardId||p?.next)),disabled=busy||!s||!!pending||!!clockError;
 async function run(op){
  if(lock.current||!db.current||!s)return;lock.current=true;setBusy(true);setPending(op);
  try{const res=await db.current.execute(op.expected,op.command);setS(res.snapshot);setPending(null);setMsg(res.status==="duplicate"?"이미 저장된 요청":"저장 완료");}
  catch(e){try{const r=await db.current.readback(op.command);if(r){setS(r.snapshot);setPending(null);setMsg("저장 확인 완료");}else setMsg("저장되지 않음: "+e.message+" / 동일 요청 재시도 또는 읽기");}catch(err){setMsg("저장 상태 불명: "+err.message+" / 읽기 또는 동일 요청 재시도");}}
  finally{setNow(Date.now());lock.current=false;setBusy(false);}
 }
 const send=c=>{if(!disabled)run({expected:s.revision,command:{id:rand("cmd"),...c}});};
 async function reload(){if(lock.current||!db.current)return;lock.current=true;setBusy(true);try{const n=await db.current.load();if(!n)throw Error("snapshot-missing");setS(n);setPending(null);setMsg("저장된 상태 확인");}catch(e){setMsg("읽기 실패: "+e.message);}finally{setNow(Date.now());lock.current=false;setBusy(false);}}
 async function profile(ms){if(lock.current||!ready)return;lock.current=true;setBusy(true);setReport("측정 중");try{setReport(JSON.stringify(await view.current.profile(ms),null,2));}catch(e){setReport(e.message);}finally{lock.current=false;setBusy(false);}}
 function grade(g){send({kind:"recall",attemptId:attempt.id,event:{eventId:rand("evt"),cardId:card.cardId,contentRevision:card.contentRevision,occurredAtMs:Date.now(),grade:g}});}
 return <main className="slice"><header>WOR12D <small>LEARN-01 FSRS · SYNTHETIC / HOLD</small></header><div className="bar"><span>WORLD 보상 미연동</span><span data-testid="revision">rev {s?.revision??"—"}</span></div><p role="status">{msg}</p>{clockError&&<p role="alert">{clockError}: 시스템 시각 확인 필요</p>}{pending&&<div><button disabled={busy} onClick={()=>run(pending)}>동일 요청 재시도</button><button disabled={busy} onClick={reload}>상태 다시 읽기</button></div>}
 <section hidden={tab!=="홈"}><h1>Words build worlds.</h1><p>검증된 LEARN-01 FSRS 후보 · 합성 어휘만 사용. 기존 시험 저장소와 별도.</p><button disabled={busy} onClick={()=>setTab("학습")}>학습 시작</button><p><a style={{color:"#72d6e7"}} href="./fixture-slice.html">이전 시험용 건설·저장 앱 (별도)</a></p></section>
 <section hidden={tab!=="학습"}><h1>학습</h1><p>목표 유지율 90% (모델 설정) · 10 신규 카드/100 시도/일 · 30 시도/세션</p><p data-testid="budget">{p?"오늘 "+p.day.attempts+"회 · 신규 "+p.day.newCards+"장 · 세션 잔여 "+p.remainingSession:"—"}</p>
 {!s?.session?<button disabled={disabled} onClick={()=>send({kind:"start"})}>세션 시작</button>:<><button disabled={disabled} onClick={()=>send({kind:"end"})}>세션 종료</button>{card?<article className="learn"><small>{card.promptKind}</small><h2>{card.prompt}</h2>{attempt?<><p>{card.answer}</p><button disabled={disabled} onClick={()=>grade("again")}>Again</button><button disabled={disabled||!attempt.unaided} onClick={()=>grade("good")}>Good</button><p>혼자 정확히 회상했을 때만 Good.</p></>:!s.exposed.includes(card.cardId)?<><p>{card.answer}</p><p>최초 학습 · 평가 없음</p><button disabled={disabled} onClick={()=>send({kind:"expose",cardId:card.cardId})}>최초 노출 완료</button></>:<><p>정답 없이 먼저 떠올린 뒤 확인한다.</p><button disabled={disabled} onClick={()=>send({kind:"prepare",cardId:card.cardId,unaided:true})}>회상 시도 후 정답 보기</button><button disabled={disabled} onClick={()=>send({kind:"prepare",cardId:card.cardId,unaided:false})}>모르겠음 · 정답 보기</button></>}</article>:<p data-testid="empty-plan">현재 가능한 학습이 없다. 예정된 복습 시각 이후 다시 학습한다.</p>}</>}
 </section>
 <section hidden={tab!=="단어장"}><h1>단어장</h1><p>시험 데이터 · 학습 시 정답은 학습 화면의 단계에 따라 공개</p>{FIXTURES.map(c=><article key={c.cardId}>{c.prompt} — {c.answer}</article>)}</section>
 <section hidden={tab!=="세계"}><h1>세계</h1><p>3D 에셋 시험 전용 · WORLD 엔진 및 보상은 아직 연결되지 않음</p><div className="stage" ref={scene}></div><p data-testid="model-status">{ready?"GLB 6/6 준비 완료":"3D 준비 중"}</p><details><summary>성능 진단</summary><button disabled={busy||!ready} onClick={()=>profile(60000)}>60초 측정</button><button disabled={busy||!ready} onClick={()=>profile(1800000)}>30분 측정</button><pre>{report}</pre></details></section>
 <section hidden={tab!=="통계"}><h1>통계</h1><p data-testid="recalls">학습 이벤트 {s?.events.length??0}</p><p>학습일: {dayLabel(now)} (UTC+09 고정)</p><p>추정 유지율은 실제 숙련도 측정이 아니다. 경과 시간은 정수 일 단위.</p>{FIXTURES.map(c=>{const st=s?.states[c.cardId];let retention=null;try{if(st)retention=estimatedRetention(st,now);}catch{}return <article key={c.cardId}>{c.prompt} · {retention===null?"미측정":(retention*100).toFixed(1)+"% 추정"}{st&&<p>다음 복습: {new Date(st.due).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})} KST</p>}</article>;})}<button disabled={disabled} onClick={()=>{const u=URL.createObjectURL(new Blob([backup(s)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download="wor12d-fsrs-synthetic.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}}>시험 백업 내보내기</button><label>백업 검증 <input type="file" accept=".json" disabled={busy} onChange={async e=>{try{const n=parseBackup(await e.target.files[0].text());setMsg("백업 검증 성공 / rev "+n.revision+" / 기록 변경 없음");}catch(err){setMsg("백업 거부: "+err.message);}}}/></label></section>
 <nav aria-label="주요 화면">{["홈","학습","단어장","세계","통계"].map(t=><button key={t} disabled={busy} aria-current={tab===t?"page":undefined} onClick={()=>setTab(t)}>{t}</button>)}</nav></main>;
}
createRoot(document.getElementById("root")).render(<App/>);
