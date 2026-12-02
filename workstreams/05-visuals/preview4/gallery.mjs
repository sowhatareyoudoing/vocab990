import {VERSION,anchor,indexAssets,resolvePreview,RecallSession} from './core.mjs';
import {AssetManager,hashBytes} from './assets.mjs';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let entries=[],assets=null,idx=0,epoch=0,abort=null,objectUrl=null;
const session=new RecallSession(),manager=new AssetManager({diagnose:(stage,name,message)=>console.debug('VISUAL_QA',stage,name,message)});
async function readJson(path,signal){const response=await fetch(path,{signal,cache:'no-store',redirect:'error'});if(!response.ok)throw Error('load');return response.json()}
async function bounded(controller,operation,ms=8000){
 const signal=controller.signal;if(signal.aborted)throw Error('aborted');
 let stop,timer;
 const aborted=new Promise((_,reject)=>{stop=()=>reject(Error('aborted'));signal.addEventListener('abort',stop,{once:true});timer=setTimeout(()=>controller.abort(),ms)});
 try{return await Promise.race([aborted,Promise.resolve().then(operation)])}
 finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
}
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
 try{const result=await bounded(controller,async()=>{
 if(!assets){const candidate=indexAssets(await readJson('manifest.json',controller.signal));if(controller.signal.aborted)throw Error('aborted');assets=candidate}
 const digest=await hashBytes(new TextEncoder().encode(anchor(w)));if(!live()||controller.signal.aborted)throw Error('aborted');a=resolvePreview(w,assets.get(w.id),digest);if(!a){c.append(el('p',w.alt||'시각 자료를 사용할 수 없습니다.','fallback'));$('status').textContent='정답 공개 · 텍스트 대체';return null;}
 const f=el('figure'),status=el('p','시각 자료 불러오는 중');f.append(status,el('figcaption',a.caption));c.append(f);
 return {data:await manager.load(a,{permitted:true,signal:controller.signal,cache:$('cache').checked}),status};});if(!live()||!result)return;
 const {data,status}=result;
 const img=el('img');img.alt=a.alt;img.width=360;img.height=224;
 objectUrl=URL.createObjectURL(new Blob([data.bytes],{type:'image/svg+xml'}));
 img.addEventListener('error',()=>{if(live()&&img.isConnected){console.debug('VISUAL_QA','decode','Error','image decode failed');img.replaceWith(el('p',a.alt,'fallback'));$('status').textContent='정답 공개 · 텍스트 대체';}},{once:true});
 img.addEventListener('load',()=>{if(live())$('status').textContent='정답 공개 · 시각 자료 '+(data.source==='cache'?'캐시':'로드')},{once:true});
 status.replaceWith(img);img.src=objectUrl;
 }catch(e){if(live()){console.debug('VISUAL_QA','render',e?.name||'Error',String(e?.message||'').slice(0,100));const existing=c.querySelector('figure');if(existing)existing.remove();c.append(el('p',a?.alt||w.alt||'시각 자료를 사용할 수 없습니다.','fallback'));$('status').textContent='정답 공개 · 텍스트 대체';}}
}
function select(i){idx=(i+entries.length)%entries.length;session.select(entries[idx].id);void render();}
async function boot(){
 try{const controller=new AbortController();const m=await bounded(controller,()=>readJson('map.json',controller.signal));
 if(m.version!==VERSION||m.entries.length!==24||new Set(m.entries.map(e=>e.id)).size!==24)throw Error('catalog');entries=m.entries;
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
