import "../style.css";
import {initial,validate,place,resize,MODELS} from "./domain.mjs";
import {openWeb} from "../storage.mjs";
import {mount} from "./render.mjs";
const $=id=>document.getElementById(id);
let db,view,state,selected=null,draft=null,moving=false,busy=false,failed=false;
const status=s=>{$("status").textContent=s;};
function candidate(){if(!draft)return null;return place(state,draft.id,draft.x,draft.z,draft.turn);}
function refresh(){
  const valid=(()=>{try{return !!candidate();}catch{return false;}})();
  for(const id of ["move","rotate","save","cancel","resize"])$(id).disabled=failed||busy||!state||(id!=="resize"&&!selected)||(id==="save"&&!valid)||(id==="cancel"&&!draft&&!moving);
  $("profile").disabled=failed||busy||!view;
  $("info").textContent="선택: "+(selected||"—")+" / "+(draft?draft.x+","+draft.z+" / "+draft.turn*90+"°":"—")+" / rev: "+(state?.revision??"—");
  $("positions").textContent=state?.buildings.map(b=>b.id+":"+b.x+","+b.z+","+b.turn).join(" | ")||"";
  if(state)view?.update(state,selected,draft,valid);
}
function hint(){try{if(draft)candidate();$("hint").textContent=draft?"배치 가능":moving?"격자 선택":"건물 선택";}catch(e){$("hint").textContent=e.message;}}
function pick(id,cell){
  if(busy||failed||!state)return;
  if(moving&&selected){const b=state.buildings.find(b=>b.id===selected);const hit=state.buildings.find(b=>b.id===id);const anchor=hit?{x:hit.x,z:hit.z}:cell;draft=anchor?{...(draft||b),...anchor}:null;if(!anchor){$("hint").textContent="out-of-bounds";refresh();return;}}
  else{selected=id;draft=null;}
  hint();refresh();
}
async function commit(next){
  busy=true;refresh();
  try{await db.commit(state.revision,next);state=next;draft=null;moving=false;status("저장 완료");hint();}
  catch(e){status("저장 실패: "+e.message);}
  finally{busy=false;refresh();}
}
$("move").onclick=()=>{moving=true;draft=null;hint();refresh();};
$("rotate").onclick=()=>{const b=draft||state.buildings.find(b=>b.id===selected);draft={...b,turn:(b.turn+1)%4};hint();refresh();};
$("cancel").onclick=()=>{draft=null;moving=false;hint();refresh();};
$("save").onclick=()=>{try{const next=candidate();if(next&&!busy&&!failed)commit(next);}catch(e){status(e.message);}};
$("resize").onclick=()=>{try{const next=resize(state,Number($("width").value),Number($("depth").value));if(!busy&&!failed)commit(next);}catch(e){status(e.message);}};
$("profile").onclick=async()=>{if(busy||failed||!view)return;busy=true;refresh();$("result").textContent="측정 중";try{$("result").textContent=JSON.stringify(await view.profile(),null,2);}catch(e){$("result").textContent=e.message;}finally{busy=false;refresh();}};
try{
  db=await openWeb("wor12d-arch-design-synthetic-v1",validate);
  state=await db.load();if(state===null){state=initial();await db.commit(null,state);}
  $("width").value=state.width;$("depth").value=state.depth;
  view=await mount($("scene"),pick,e=>{failed=true;status(e);refresh();});
  status("GLB 6/6 준비 완료");refresh();
}catch(e){failed=true;status("초기화 실패: "+e.message);refresh();}
