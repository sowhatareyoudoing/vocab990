/* ADR-002: independent validation and storage contract. No DOM or implicit writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VocabSafety=api})(globalThis,function(){
'use strict';
const LEGACY='vocab990-v3',KEY='vocab990-state-v2',PREV='vocab990-state-v2-prev',LOCK=KEY+'-write',VERSION=2,DATASET='legacy24-v1',APP='3.4.0',RELEASE='v3.4.0-data-safety-5',MAX=10*1024*1024;
const WORDS=Object.freeze('confirm attend purchase available receipt deliver eligible complimentary mandatory inventory reimburse renovate allocate waive expedite adhere prospective discrepancy contingent stipulate commensurate rectify mitigate prerequisite'.split(' '));
const IDS=Object.freeze(WORDS.map((_,i)=>'v'+String(i+1).padStart(6,'0'))),known=new Set(IDS);
function buildCatalog(rows){
 const all=rows.map(r=>({id:r[9],w:r[0],ipa:r[1],pos:r[2],ko:r[3],coll:r[4],en:r[5],tr:r[6],art:r[7],pack:r[8],retired:r[10]===true}));
 const byId=new Map(all.map(w=>[w.id,w]));check(byId.size===all.length&&all.every(w=>typeof w.id==='string'&&/^v\d{6}$/.test(w.id)&&w.id!=='v000000'),'catalog ID duplicate/invalid');
 check(IDS.every((id,i)=>byId.get(id)?.w===WORDS[i]),'catalog legacy ID mismatch');return {all,byId,active:all.filter(w=>!w.retired)}
}
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), clone=o=>JSON.parse(JSON.stringify(o));
function check(ok,msg){if(!ok)throw new Error(msg)}
function bytes(s){let n=0;for(const c of s){const cp=c.codePointAt(0);n+=cp<128?1:cp<2048?2:cp<65536?3:4;if(n>MAX)return n}return n}
function parse(raw){
 check(typeof raw==='string'&&raw.length<=MAX&&bytes(raw)<=MAX,'JSON 입력 크기 초과');
 let i=0,tokens=0;const ws=()=>{while(i<raw.length&&/[ \t\r\n]/.test(raw[i]))i++};
 const tok=()=>check(++tokens<=200000,'JSON 구조 크기 초과');
 function string(){const a=i;check(raw[i++]==='"','문자열 오류');while(i<raw.length){let c=raw[i++];if(c==='"')return JSON.parse(raw.slice(a,i));if(c==='\\'){check(i<raw.length,'escape 오류');i++}}throw Error('문자열 미완성')}
 function value(depth){ws();tok();check(depth<=32,'JSON 깊이 초과');let c=raw[i];
  if(c==='"')return string();
  if(c==='{'){i++;let o=Object.create(null);ws();if(raw[i]==='}'){i++;return o}
   while(true){ws();tok();let k=string();check(!['__proto__','constructor','prototype'].includes(k)&&!own(o,k),'중복 또는 위험한 키');ws();check(raw[i++]===':','객체 구문 오류');o[k]=value(depth+1);ws();c=raw[i++];if(c==='}')return o;check(c===',','객체 구문 오류')}
  }
  if(c==='['){i++;let a=[];ws();if(raw[i]===']'){i++;return a}while(true){a.push(value(depth+1));ws();c=raw[i++];if(c===']')return a;check(c===',','배열 구문 오류')}}
  const re=/(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/y;re.lastIndex=i;const m=re.exec(raw);check(m,'JSON 값 오류');i=re.lastIndex;return JSON.parse(m[0])
 }
 const out=value(0);ws();check(i===raw.length,'JSON 뒤에 추가 입력');return out
}
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===null||Object.getPrototypeOf(o)===Object.prototype);
function fields(o,required,optional=[]){check(object(o),'객체 필요');for(const k of required)check(own(o,k),'필수 필드: '+k);for(const k of Object.keys(o))check(required.includes(k)||optional.includes(k),'미지원 필드: '+k)}
const integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const bool=v=>typeof v==='boolean';
function day(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v}
function utc(v){if(typeof v!=='string')return false;const d=new Date(v);return Number.isFinite(d.getTime())&&d.toISOString()===v}
const defaults=()=>({r:{},days:{},session:null,settings:{goal:10,target:990,exam:'',introDone:false,visuals:true}});
const SET=['goal','target','exam','introDone','visuals'],OPT=['examPeriod','examUnset'],REC=['state','due','seen','star','interval','miss','correct'];
function settings(s){fields(s,SET,OPT);check(integer(s.goal,1,100),'goal 범위');check(integer(s.target,10,990)&&s.target%10===0,'target 범위');check(s.exam===''||day(s.exam),'exam 날짜');check(bool(s.introDone)&&bool(s.visuals),'설정 유형');if(own(s,'examPeriod'))check([null,1,3,6,12].includes(s.examPeriod),'examPeriod');if(own(s,'examUnset'))check(bool(s.examUnset),'examUnset')}
function session(s,catalog){if(s===null)return;fields(s,['mode','ids','i','picked','goal']);check(['skim','learn','review'].includes(s.mode),'세션 mode');check(Array.isArray(s.ids)&&s.ids.length>0&&s.ids.length<=catalog.size&&new Set(s.ids).size===s.ids.length&&s.ids.every(id=>catalog.has(id)),'세션 ID');check(integer(s.i,0,s.ids.length-1)&&integer(s.goal,1,100),'세션 cursor/goal');check(Array.isArray(s.picked)&&new Set(s.picked).size===s.picked.length,'세션 picked');let previous=-1;for(const id of s.picked){const at=s.ids.indexOf(id);check(at>previous&&at<s.i,'세션 picked 순서');previous=at}check(s.mode==='skim'?s.picked.length<s.goal:s.picked.length===0,'세션 picked 범위')}
function validate(data,catalog=known){
 fields(data,['r','days','session','settings']);settings(data.settings);check(object(data.r)&&object(data.days),'기록 객체');
 for(const [id,r] of Object.entries(data.r)){check(/^v\d{6}$/.test(id)&&id!=='v000000'&&catalog.has(id),'알 수 없는 ID: '+id);fields(r,[],REC);if(own(r,'state'))check(['known','learn'].includes(r.state),'state');
  if(own(r,'due'))check(r.due===null||integer(r.due,0,8640000000000000),'due');
  if(r.state==='known')check(r.due===null,'known due');if(r.state==='learn')check(integer(r.due,0,8640000000000000),'learn due');
  for(const k of ['seen','star'])if(own(r,k))check(bool(r[k]),k);
  if(own(r,'interval'))check(integer(r.interval,0,60),'interval');
  for(const k of ['miss','correct'])if(own(r,k))check(integer(r[k]),k);
 }
 let total=0;for(const [k,v] of Object.entries(data.days)){check(day(k)&&integer(v),'days');total+=v;check(integer(total),'days 합계')}
 session(data.session,catalog);const s=data.session;if(s){if(s.mode==='skim'){for(const id of s.ids.slice(0,s.i)){const r=data.r[id];check(r&&(s.picked.includes(id)?r.state==='learn':r.state==='known'),'선별 완료 기록 불일치')}}else for(const id of s.ids)check(data.r[id]?.state==='learn','학습/복습 세션 기록 불일치')}return data
}
function migration(raw,{repairGoal=false,closeSession=false}={}){
 const x=parse(raw);fields(x,['goal','exam','r','days','session'],['target','introDone','visuals',...OPT]);check(object(x.r),'legacy r');
 const d=defaults();for(const k of [...SET,...OPT])if(own(x,k))d.settings[k]=x[k];
 if(repairGoal&&typeof x.goal==='number'&&Number.isFinite(x.goal)&&!integer(x.goal,1,100))d.settings.goal=Math.max(1,Math.min(100,Math.round(x.goal)));
 const id=n=>{check(integer(n,0,23),'legacy ID');return IDS[n]};
 for(const [k,r] of Object.entries(x.r)){check(/^(?:0|[1-9]\d*)$/.test(k),'legacy ID');d.r[id(Number(k))]=r}
 d.days=x.days;
 if(x.session!==null){fields(x.session,['mode','ids','i','picked','goal']);check(Array.isArray(x.session.ids)&&Array.isArray(x.session.picked),'legacy 세션 배열');const mapped={...x.session,ids:x.session.ids.map(id),picked:x.session.picked.map(id)};if(!closeSession)d.session=mapped;else check(['skim','learn','review'].includes(mapped.mode),'legacy 세션 mode')}
 return clone(validate(d))
}
function envelope(data,revision,digest,now){validate(data);check(integer(revision),'revision');const v={format:'VOCAB990_STATE',schemaVersion:VERSION,datasetVersion:DATASET,appVersion:APP,revision,updatedAt:now,migration:{sourceKey:LEGACY,sourceDigest:digest},data:clone(data)};return state(JSON.stringify(v))}
// Schema 2 / legacy24-v1: accept only stable 3.4.x patches up to the current writer. Future or other-minor versions remain fail-closed.
function compatibleAppVersion(v){const m=typeof v==='string'&&/^3\.4\.(0|[1-9]\d*)$/.exec(v),current=/^3\.4\.(0|[1-9]\d*)$/.exec(APP);return !!(m&&current&&Number.isSafeInteger(Number(m[1]))&&Number(m[1])<=Number(current[1]))}
function version(x,fmt){check(x.format===fmt&&x.schemaVersion===VERSION&&x.datasetVersion===DATASET&&compatibleAppVersion(x.appVersion),'미지원 형식/버전')}
function state(raw){const x=parse(raw);fields(x,['format','schemaVersion','datasetVersion','appVersion','revision','updatedAt','migration','data']);version(x,'VOCAB990_STATE');check(integer(x.revision)&&utc(x.updatedAt),'revision/updatedAt');fields(x.migration,['sourceKey','sourceDigest']);check(x.migration.sourceKey===LEGACY&&(x.migration.sourceDigest===null||typeof x.migration.sourceDigest==='string'&&/^[a-f0-9]{64}$/.test(x.migration.sourceDigest)),'migration digest');validate(x.data);return clone(x)}
function backup(data,now){validate(data);check(utc(now),'exportedAt');return JSON.stringify({format:'VOCAB990_BACKUP',schemaVersion:VERSION,datasetVersion:DATASET,appVersion:APP,exportedAt:now,data},null,2)}
function imported(raw,legacyConfirmed=false,repairs={}){const x=parse(raw);if(!own(x,'format')&&!own(x,'schemaVersion')){check(legacyConfirmed,'공식 V3 출처 및 ID 매핑 확인 필요');return migration(raw,repairs)}fields(x,['format','schemaVersion','datasetVersion','appVersion','exportedAt','data']);version(x,'VOCAB990_BACKUP');check(utc(x.exportedAt),'exportedAt');return clone(validate(x.data))}
function flat(data){return clone({...data.settings,r:data.r,days:data.days,session:data.session})}
function nested(s){const {r,days,session,...settings}=s;return clone(validate({r,days,session,settings}))}
function answer(data,ok,revealed,now,date){
 const d=clone(validate(data)),s=d.session;if(!s||s.mode==='review'&&!revealed)return null;const id=s.ids[s.i],r=d.r[id]||{};let changed={};
 if(s.mode==='skim'){changed={state:ok?'known':'learn',due:ok?null:now};if(!ok)s.picked.push(id)}
 else if(s.mode==='learn'){changed={seen:true,due:now};d.days[date]=(d.days[date]||0)+1}
 else{const n=ok?Math.min(60,Math.max(1,(r.interval||0)*2)):0;changed={state:'learn',seen:true,interval:n,due:now+(ok?n*86400000:600000),miss:(r.miss||0)+(ok?0:1),correct:(r.correct||0)+(ok?1:0)};d.days[date]=(d.days[date]||0)+1}
 d.r[id]={...r,...changed};s.i++;let ended=s.i>=s.ids.length||s.mode==='skim'&&s.picked.length>=s.goal;
 if(ended)d.session=s.mode==='skim'&&s.picked.length?{mode:'learn',ids:s.picked,i:0,picked:[],goal:s.goal}:s.mode==='learn'?{mode:'review',ids:s.ids,i:0,picked:[],goal:s.goal}:null;
 return {data:validate(d),ended}
}
function store({storage,locks,digest,now=()=>new Date().toISOString()}){
 let current=null,raw=null,legacy=null,loaded=false,blocked=true,candidate=null;
 const read=()=>({raw:storage.getItem(KEY),legacy:storage.getItem(LEGACY),prev:storage.getItem(PREV)});
 const hash=async v=>v===null?null:await digest(v);
 const lock=async fn=>{check(locks&&typeof locks.request==='function','Web Locks 미지원: 읽기 전용');return locks.request(LOCK,{mode:'exclusive',ifAvailable:true},async l=>{check(l,'다른 실행 환경에서 저장 중');return fn()})};
 const verify=(r,l)=>{const x=read();check(x.raw===r&&x.legacy===l,'다른 실행 환경 또는 구버전 기록 변경');return x};
 async function write(data,revision,d,expected,expectedLegacy,snapshot){
  const v=envelope(data,revision,d,now());candidate=JSON.stringify(v);
  verify(expected,expectedLegacy);
  if(snapshot!==null){storage.setItem(PREV,snapshot);check(storage.getItem(PREV)===snapshot,'복구 스냅샷 확인 실패')}
  verify(expected,expectedLegacy);
  storage.setItem(KEY,candidate);
  verify(candidate,expectedLegacy);
  current=v;raw=candidate;legacy=expectedLegacy;loaded=true;blocked=false;candidate=null;return clone(v)
 }
 async function open(repairs={}){
  blocked=true;loaded=false;current=null;
  const x=read();if(own(repairs,'expectedRaw'))check(x.raw===repairs.expectedRaw&&x.legacy===repairs.expectedLegacy&&x.prev===repairs.expectedPrev,'확인 이후 저장소 변경');raw=x.raw;legacy=x.legacy;
  if(raw!==null){current=state(raw);check(current.migration.sourceDigest===await hash(legacy),'legacy 원본 변경');verify(raw,legacy);loaded=true;if(!locks||typeof locks.request!=='function')return clone(current);blocked=false;return clone(current)}
  check(x.prev===null,'신규 상태가 없지만 직전 스냅샷이 존재합니다. 명시적 복구 필요');
  check(locks&&typeof locks.request==='function','Web Locks 미지원: 읽기 전용');
  return lock(async()=>{check(verify(raw,legacy).prev===null,'복구 스냅샷 변경');const data=legacy===null?defaults():migration(legacy,repairs);const d=await hash(legacy);verify(raw,legacy);return write(data,0,d,raw,legacy,null)})
 }
 async function commit(data){
  check(loaded&&!blocked&&current,'저장 불가: 재조회 필요');const expected=raw,expectedLegacy=legacy,rev=current.revision,d=current.migration.sourceDigest;
  blocked=true;
  try{return await lock(async()=>{verify(expected,expectedLegacy);check(state(expected).revision===rev,'revision 충돌');check(d===await hash(expectedLegacy),'legacy digest 불일치');return write(data,rev+1,d,expected,expectedLegacy,expected)})}catch(e){blocked=true;throw e}
 }
 function recoverableRaw(raw){
  if(raw===null)return null;
  check(typeof raw==='string'&&raw.length<=MAX&&bytes(raw)<=MAX,'복구 원본 입력 크기 초과');
  let parsed;try{parsed=parse(raw)}catch(e){ // only syntactically broken JSON is eligible; a parse-policy failure may conceal an unsupported version
   try{JSON.parse(raw)}catch(_){return null}
   throw e
  }
  version(parsed,'VOCAB990_STATE'); // never replace a valid JSON envelope of unknown version
  try{return state(raw)}catch(_){return null}
 }
 async function recover(expected,expectedLegacy,expectedPrev){
  blocked=true;
  return lock(async()=>{const x=verify(expected,expectedLegacy);check(x.prev!==null&&x.prev===expectedPrev,'복구본 변경');const p=state(x.prev),d=await hash(x.legacy);check(p.migration.sourceDigest===d,'legacy 원본 변경');let rev=p.revision;let snap=null;const v=recoverableRaw(x.raw);if(v){check(v.migration.sourceDigest===d,'legacy 원본 변경');rev=Math.max(rev,v.revision);snap=x.raw}
   return write(p.data,rev+1,d,expected,expectedLegacy,snap)})
 }
 async function recoverBackup(data,expected,expectedLegacy,expectedPrev){
  validate(data);blocked=true;
  return lock(async()=>{const x=verify(expected,expectedLegacy);check(x.prev===expectedPrev,'복구 스냅샷 변경');check(!recoverableRaw(x.raw),'정상 상태는 재조회 후 일반 복원을 사용하세요');
   const d=await hash(x.legacy);let rev=0;if(x.prev!==null){const p=state(x.prev);check(p.migration.sourceDigest===d,'legacy 원본 변경');rev=p.revision+1}
   return write(data,rev,d,expected,expectedLegacy,null)})
 }
 async function verifyCurrent(){try{check(loaded&&current,'상태 미확인');verify(raw,legacy);check(current.migration.sourceDigest===await hash(legacy),'legacy digest 변경');verify(raw,legacy);return true}catch(e){blocked=true;throw e}}
 return {open,commit,recover,recoverBackup,verifyCurrent,read,original:()=>({raw,legacy}),blocked:()=>blocked,candidate:()=>candidate,current:()=>current&&clone(current),stop:()=>{blocked=true}}
}
return Object.freeze({LEGACY,KEY,PREV,LOCK,VERSION,DATASET,APP,RELEASE,MAX,WORDS,IDS,buildCatalog,parse,validate,migration,state,backup,imported,defaults,flat,nested,answer,store,clone});
});
