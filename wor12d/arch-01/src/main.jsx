import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {initial,move} from "./world.mjs";
import {openWeb} from "./storage.mjs";
import {mountBase} from "./renderer.mjs";
import "./style.css";
const qa=new URLSearchParams(location.search).get("qa")==="1";
function App(){
  const host=useRef(null),view=useRef(null),store=useRef(null),busy=useRef(false),pick=useRef(null);
  const [state,setState]=useState(null),[id,setId]=useState(null),[target,setTarget]=useState(null),[mode,setMode]=useState(false),[message,setMessage]=useState("저장소 확인 중"),[saving,setSaving]=useState(false),[graphics,setGraphics]=useState(null),[hint,setHint]=useState("건물을 선택하세요"),[profile,setProfile]=useState(null),[profiling,setProfiling]=useState(false);
  const occupied=!!target&&!!state?.buildings.some(b=>b.id!==id&&b.x===target.x&&b.z===target.z);
  pick.current=p=>{
    if(busy.current||!state||graphics||profiling)return;
    if(mode){
      if(!p){setTarget(null);setHint("격자 범위 밖");return;}
      const c=p.id?state.buildings.find(b=>b.id===p.id):p;
      if(!c){setTarget(null);return;}
      setTarget({x:c.x,z:c.z});
      setHint(state.buildings.some(b=>b.id!==id&&b.x===c.x&&b.z===c.z)?"이미 점유된 격자":"이동 위치 선택됨");
    }else{
      setId(p?.id||null);setTarget(null);setHint(p?.id?"건물 선택됨":"건물을 선택하세요");
    }
  };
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
    try{view.current=mountBase(host.current,p=>pick.current(p),setGraphics,{qa});}
    catch(e){setGraphics("3D 초기화 실패: "+e.message);}
    return()=>view.current?.dispose();
  },[]);
  useEffect(()=>{if(state)view.current?.update(state,id);},[state,id]);
  async function relocate(){
    if(!state||!id||!target||!mode||occupied||busy.current||graphics||profiling)return;
    busy.current=true;setSaving(true);
    try{const next=move(state,id,target.x,target.z);await store.current.commit(state.revision,next);setState(next);setTarget(null);setMode(false);setHint("건물 이동 완료");setMessage("저장 완료");}
    catch(e){setMessage("저장/이동 거부: "+e.message+" · 충돌 시 새로고침");}
    finally{busy.current=false;setSaving(false);}
  }
  async function measure(){
    if(!view.current||graphics||profiling||busy.current)return;
    setProfile(null);setProfiling(true);
    try{setProfile(await view.current.profile(60000));}
    catch(e){setProfile({error:e.message});}
    finally{setProfiling(false);}
  }
  return <main><header><strong>WOR12D</strong><span>ARCH-01B / SYNTHETIC</span></header><h1>Outpost 01</h1><p>Every word builds a world.</p><div className="stage" ref={host}/>{graphics&&<p role="alert">{graphics}</p>}<section><p role="status">{message}</p><p>드래그로 회전, 우클릭 드래그로 이동, 휠/핀치로 확대·축소</p><p data-testid="hint">{hint}</p><p>선택: <output data-testid="selected">{id||"—"}</output> / 격자: <output data-testid="target">{target?target.x+", "+target.z:"—"}</output> / rev: <output data-testid="revision">{state?.revision??"—"}</output></p><p data-testid="positions">{state?.buildings.map(b=>b.id+":"+b.x+","+b.z).join(" | ")}</p><button disabled={!state||!id||saving||!!graphics||profiling} onClick={()=>{setMode(!mode);setTarget(null);setHint(mode?"건물 선택됨":"이동할 격자를 선택하세요");}}>{mode?"이동 취소":"이동 위치 선택"}</button>{" "}<button disabled={!state||!id||!mode||!target||occupied||saving||!!graphics||profiling} onClick={relocate}>선택한 건물 이동 · 저장</button></section><details><summary>기술 시험 · 성능 진단</summary><p>60초 자동 카메라 회전. 실제 GPU 시간은 측정하지 않으며, 화면이 숨겨지면 측정을 중단합니다.</p><button disabled={!state||saving||!!graphics||profiling} onClick={measure}>{profiling?"측정 중":"60초 성능 측정"}</button>{profile&&<pre style={{whiteSpace:"pre-wrap"}}>{JSON.stringify(profile,null,2)}</pre>}</details></main>;
}
createRoot(document.getElementById("root")).render(<App/>);
