import {VERSION,anchor,indexAssets,resolvePreview,RecallSession} from './core.mjs';
import {AssetManager,hashBytes} from './assets.mjs';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let entries=[],assets=new Map(),idx=0,epoch=0,abort=null,objectUrl=null;
const session=new RecallSession(),manager=new AssetManager();
function invalidate(){epoch++;abort?.abort();abort=null;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}}
async function render(){
 invalidate();const gen=epoch,w=entries[idx],c=$('card'),state=session.current;if(!w||!state)return;
 const live=()=>gen===epoch;
 c.replaceChildren(el('h2',w.word,'word'),el('p',w.ipa+' · '+w.pos));$('pick').value=String(idx);
 $('correct').disabled=state.shown||!!state.attempt;$('wrong').disabled=$('correct').disabled;
 $('reveal').disabled=!state.shown&&!state.attempt;$('reveal').textContent=state.shown?'다시 숨기기':'정답 확인';
 $('learn').disabled=state.shown;
 $('status').textContent=state.shown?'정답 공개 · 학습 노출':state.attempt?'회상 응답 기록됨 · 정답 확인 가능':session.exposed.has(w.id)?'재학습 카드 · 이미 노출됨':'무힌트 회상 · 먼저 응답';
 if(!state.shown){c.append(el('p','뜻을 먼저 떠올려 보세요.'));return}
 c.append(el('h3',w.meaning),el('p',w.collocation),el('p',w.example),el('p',w.translation));
 if(!$('enabled').checked||!w.asset)return;
 const controller=new AbortController();abort=controller;let a;
 try{const digest=await hashBytes(new TextEncoder().encode(anchor(w)));if(!live())return;a=resolvePreview(w,assets.get(w.id),digest);if(!a){c.append(el('p',w.alt||'시각 자료를 사용할 수 없습니다.','fallback'));$('status').textContent='정답 공개 · 텍스트 대체';return;}
 const f=el('figure'),status=el('p','시각 자료 불러오는 중');f.append(status,el('figcaption',a.caption));c.append(f);
 const timer=setTimeout(()=>controller.abort(),8000);let result;try{result=await manager.load(a,{permitted:true,signal:controller.signal,cache:$('cache').checked});}finally{clearTimeout(timer);}if(!live())return;
 const img=el('img');img.alt=a.alt;img.width=360;img.height=224;
 objectUrl=URL.createObjectURL(new Blob([result.bytes],{type:'image/svg+xml'}));
 img.addEventListener('error',()=>{if(live()&&img.isConnected){img.replaceWith(el('p',a.alt,'fallback'));$('status').textContent='정답 공개 · 텍스트 대체';}},{once:true});
 img.addEventListener('load',()=>{if(live())$('status').textContent='정답 공개 · 시각 자료 '+(result.source==='cache'?'캐시':'로드')},{once:true});
 status.replaceWith(img);img.src=objectUrl;
 }catch{if(live()){const existing=c.querySelector('figure');if(existing)existing.remove();c.append(el('p',a?.alt||w.alt||'시각 자료를 사용할 수 없습니다.','fallback'));$('status').textContent='정답 공개 · 텍스트 대체';}}
}
function select(i){idx=(i+entries.length)%entries.length;session.select(entries[idx].id);void render();}
async function boot(){
 try{const read=async path=>{const r=await fetch(path,{cache:'no-store',redirect:'error'});if(!r.ok)throw Error('load');return r.json()};
 const [m,a]=await Promise.all([read('map.json'),read('manifest.json').catch(()=>null)]);
 if(m.version!==VERSION||m.entries.length!==24||new Set(m.entries.map(e=>e.id)).size!==24)throw Error('catalog');entries=m.entries;
 try{assets=indexAssets(a)}catch{assets=new Map()}
 entries.forEach((w,i)=>{const n=el('option',w.word);n.value=String(i);$('pick').append(n)});
 for(const id of ['pick','prev','next','learn'])$(id).disabled=false;
 $('pick').onchange=()=>select(Number($('pick').value));$('prev').onclick=()=>select(idx-1);$('next').onclick=()=>select(idx+1);
 $('correct').onclick=()=>{session.attempt('recalled');void render()};$('wrong').onclick=()=>{session.attempt('not-recalled');void render()};
 $('reveal').onclick=()=>{if(session.current.shown)session.hide();else session.expose('feedback');void render()};
 $('learn').onclick=()=>{session.expose('learning');void render()};
 $('enabled').onchange=$('cache').onchange=()=>void render();
 select(0);
 }catch{$('status').textContent='실험 자료를 불러올 수 없습니다.'}
}
void boot();
