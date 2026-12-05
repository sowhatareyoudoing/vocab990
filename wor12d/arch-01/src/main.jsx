import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {initial,move} from "./world.mjs";
import {openWeb} from "./storage.mjs";
import {mountBase} from "./renderer.mjs";
import "./style.css";
function App(){
  const host=useRef(null),view=useRef(null),store=useRef(null),busy=useRef(false);
  const [state,setState]=useState(null),[id,setId]=useState(null),[target,setTarget]=useState(null),[message,setMessage]=useState("저장소 확인 중"),[saving,setSaving]=useState(false),[graphics,setGraphics]=useState(null);
  useEffect(()=>{
    let alive=true;
    (async()=>{try{
      const db=await openWeb();if(!alive){db.close();return;}store.current=db;
      let s=await db.load();
      if(s===null){s=initial();await db.commit(null,s);}
      if(alive){setState(s);setMessage("합성 기지 준비 완료");}
    }catch(e){if(alive)setMessage("저장소 오류: "+e.message+" · 새로고침 후 확인");}})();
    return()=>{alive=false;store.current?.close();};
  },[]);
  useEffect(()=>{
    try{view.current=mountBase(host.current,p=>{if(p.id){setId(p.id);setTarget(null);}else setTarget(p);},setGraphics);}
    catch(e){setGraphics("3D 초기화 실패: "+e.message);}
    return()=>view.current?.dispose();
  },[]);
  useEffect(()=>{if(state)view.current?.update(state,id);},[state,id]);
  async function relocate(){
    if(!state||!id||!target||busy.current)return;
    busy.current=true;setSaving(true);
    try{const next=move(state,id,target.x,target.z);await store.current.commit(state.revision,next);setState(next);setTarget(null);setMessage("저장 완료");}
    catch(e){setMessage("저장/이동 거부: "+e.message+" · 충돌 시 새로고침");}
    finally{busy.current=false;setSaving(false);}
  }
  return <main><header><strong>WOR12D</strong><span>ARCH-01 / SYNTHETIC</span></header><h1>Outpost 01</h1><p>Every word builds a world.</p><div className="stage" ref={host}/>{graphics&&<p role="alert">{graphics}</p>}<section><p role="status">{message}</p><p>건물 선택 후 빈 격자를 선택하세요. 드래그/핀치로 카메라를 조작합니다.</p><p>선택: {id||"—"} / 격자: {target?target.x+", "+target.z:"—"} / rev: {state?.revision??"—"}</p><button disabled={!state||!id||!target||saving||!!graphics} onClick={relocate}>선택한 건물 이동 · 저장</button></section></main>;
}
createRoot(document.getElementById("root")).render(<App/>);
