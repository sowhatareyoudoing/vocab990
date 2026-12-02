'use strict';
const safety=require('./reference/safety-v341.cjs');
const {prepare,validateRecord,memoryBackend,controller}=require('./migration-proof.cjs');
const {DAY,assert}=require('../simulator/model-v2.cjs');
const {createHash}=require('node:crypto');
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
const time=Date.UTC(2026,0,1),word=i=>'v'+String(i+1).padStart(6,'0'),sid=i=>'fixture-'+String(i+1).padStart(6,'0')+'-s01';
const mapping=(n=24)=>Array.from({length:n},(_,i)=>({wordId:word(i),headword:safety.WORDS[i]??'synthetic-'+i,senseIds:[sid(i)],retired:false}));
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'not equal');
function fixture({session=false,legacy=true,previous=true}={}){
 const data=safety.defaults();data.settings={goal:30,target:990,exam:'2026-12-30',introDone:true,visuals:false,examPeriod:12,examUnset:false};
 for(let i=0;i<24;i++)if(i%4!==3)data.r[word(i)]=i%4===0?{state:'known',due:null,star:true}:i%4===1?{state:'learn',due:time+i*DAY,seen:true,interval:4,correct:i,miss:1}: {star:true};
 data.days={'2025-12-31':5,'2026-01-01':10};
 if(session)data.session={mode:'review',ids:[word(1),word(5)],i:1,picked:[],goal:30};
 const old=legacy?JSON.stringify({goal:10,exam:'',r:{},days:{},session:null}):null;
 const envelope=(rev,d)=>JSON.stringify({format:'VOCAB990_STATE',schemaVersion:2,datasetVersion:'legacy24-v1',appVersion:'3.4.1',revision:rev,updatedAt:new Date(time).toISOString(),migration:{sourceKey:safety.LEGACY,sourceDigest:old===null?null:digest(old)},data:d});
 return {fixture:true,raw:envelope(7,data),legacy:old,prev:previous?envelope(6,data):null};
}
const e=(i=0,over={})=>({eventId:'evt-'+i,kind:'observation',at:time+DAY+i,sessionId:'s1',senseId:sid(i),modality:'orthographic_semantic',task:'free_recall',assessment:'objective',correct:true,attempted:true,hintUsed:false,revealedBeforeResponse:false,feedbackShown:true,responseMode:'typed',latencyMs:1200,activeMs:2000,confidence:null,errorType:null,reason:'review',plannedDue:null,...over});
function setup(source=fixture(),m=mapping()){
 let current=clone(source);const backend=memoryBackend(),open=()=>controller({backend,readSource:()=>clone(current),digest});
 const c=open(),stage=c.stage(m);
 return {backend,open,c,stage,source:()=>clone(current),change:x=>{current=clone(x)}};
}
function activate(s){s.c.activate(0,{backupConfirmed:true,oldWritersStopped:true,at:time});return s.c.start(1,{id:'s1',senseIds:[sid(0),sid(1)],modality:'orthographic_semantic'})}
function run(){
 const names=[],t=(name,fn)=>{fn();names.push(name)},reject=f=>{let failed=false;try{f()}catch{failed=true}assert(failed,'expected failure')};
 t('preserve all original data and raw bytes',()=>{const f=fixture({session:true}),p=prepare(f,mapping(),digest);eq(p.source,f);eq(p.legacyData,safety.state(f.raw).data);eq(safety.imported(p.backup),p.legacyData);assert(p.legacyRows.length===18&&p.unfinishedSession,'rows');assert(p.legacyRows[0].classification==='unverified_word_claim'&&p.legacyRows[1].record.due===time+DAY,'legacy')});
 t('reordering and expanded catalog stable',()=>{const f=fixture(),a=prepare(f,mapping(4000),digest),b=prepare(f,mapping(4000).reverse(),digest);eq(a,b);assert(a.catalog.length===4000&&a.legacyRows.length===18,'catalog scale')});
 t('ambiguous and retired remain word-level',()=>{const m=mapping();m[0].senseIds.push('fixture-000001-s02');m[1].retired=true;const s=setup(fixture(),m);assert(s.stage.prepared.legacyRows[0].mapping==='ambiguous-word-only'&&s.stage.prepared.legacyRows[1].retired,'mapping');eq(s.stage.journal.events,[]);eq(s.stage.projection.memory,{});s.c.activate(0,{backupConfirmed:true,oldWritersStopped:true,at:time});reject(()=>s.c.start(1,{id:'s1',senseIds:[sid(0),sid(1)],modality:'orthographic_semantic'}));assert(s.backend.inspect().session===null,'blocked')});
 t('wrong ID, duplicate word/sense, changed headword rejected',()=>{for(const mutate of [m=>m[0].wordId='v000000',m=>m[1].wordId=m[0].wordId,m=>m[1].senseIds=m[0].senseIds,m=>m[0].headword='wrong',m=>m[0].senseIds=['v000001'],m=>m.pop()]){const m=mapping();mutate(m);reject(()=>prepare(fixture(),m,digest))}});
 t('invalid source shape and future version rejected',()=>{const f=fixture();reject(()=>prepare({...f,fixture:false},mapping(),digest));reject(()=>prepare({...f,raw:null},mapping(),digest));for(const change of [x=>x.schemaVersion=3,x=>x.appVersion='3.5.0',x=>x.data.r.v999999={star:true},x=>x.data.days['2026-02-30']=1,x=>x.data.settings.goal=0]){const x=JSON.parse(f.raw);change(x);reject(()=>prepare({...f,raw:JSON.stringify(x)},mapping(),digest))}});
 t('malformed duplicate and dangerous JSON rejected',()=>{const f=fixture();for(const raw of ['{',f.raw.replace('"revision":7','"revision":7,"revision":8'),f.raw.replace('"revision":7','"revision":7,"__proto__":{}')])reject(()=>prepare({...f,raw},mapping(),digest))});
 t('legacy digest and prev revision mismatch rejected',()=>{const f=fixture();reject(()=>prepare({...f,legacy:f.legacy+' '},mapping(),digest));reject(()=>prepare({...f,prev:f.raw},mapping(),digest));reject(()=>prepare({...f,prev:'{'},mapping(),digest));assert(prepare(fixture({legacy:false,previous:false}),mapping(),digest).digests.legacy===null,'absent optional')});
 t('stage creates no recalled history, idempotent',()=>{const s=setup();eq(s.c.stage(mapping().reverse()),s.stage);assert(s.stage.revision===0&&s.stage.journal.events.length===0&&Object.keys(s.stage.projection.memory).length===0,'cold');eq(s.source(),s.stage.prepared.source)});
 t('unfinished session remains blocked and unchanged',()=>{const s=setup(fixture({session:true}));reject(()=>s.c.activate(0,{backupConfirmed:true,oldWritersStopped:true,at:time}));eq(s.backend.inspect(),s.stage);assert(s.c.blocked(),'blocked')});
 t('activation needs both attestations and current revision',()=>{for(const [rev,a] of [[1,{backupConfirmed:true,oldWritersStopped:true,at:time}],[0,{backupConfirmed:false,oldWritersStopped:true,at:time}],[0,{backupConfirmed:true,oldWritersStopped:false,at:time}]]){const s=setup();reject(()=>s.c.activate(rev,a));eq(s.backend.inspect(),s.stage)}});
 t('source drift blocks read and activation',()=>{const s=setup(),f=s.source();f.raw+=' ';s.change(f);reject(()=>s.c.activate(0,{backupConfirmed:true,oldWritersStopped:true,at:time}));eq(s.backend.inspect(),s.stage)});
 t('atomic event cursor count and memory, original data unchanged',()=>{const s=setup();activate(s);const r=s.c.append(2,e()).record;assert(r.revision===3&&r.session.cursor===1&&r.counts['2026-01-02']===1&&r.journal.events.length===1&&r.projection.memory[sid(0)+'|orthographic_semantic'].S>0,'commit');eq(r.prepared,s.stage.prepared);eq(s.source(),s.stage.prepared.source);eq(s.open().read(),r)});
 t('duplicate retry idempotent, conflicting ID blocked',()=>{const s=setup();activate(s);const r=s.c.append(2,e()).record;assert(s.c.append(2,e()).duplicate,'duplicate');eq(s.backend.inspect(),r);reject(()=>s.c.append(3,e(0,{confidence:1})));eq(s.backend.inspect(),r)});
 t('two controllers stale revision, no overwrite',()=>{const s=setup();activate(s);const b=s.open();eq(b.read(),s.backend.inspect());const r=s.c.append(2,e()).record;reject(()=>b.append(2,e(1)));eq(s.backend.inspect(),r);assert(b.blocked(),'stale')});
 t('invalid recall, wrong card, clock rollback, test and undo rejected atomically',()=>{for(const event of [e(1),e(0,{at:time-1}),e(0,{hintUsed:true}),e(0,{reason:'delayed_test'}),{eventId:'u',kind:'undo',sessionId:'s1',at:time+DAY,targetId:'evt-0'}]){const s=setup();activate(s);const before=s.backend.inspect();reject(()=>s.c.append(2,event));eq(s.backend.inspect(),before)}});
 t('precommit abort, no partial write',()=>{const s=setup();activate(s);const before=s.backend.inspect();s.backend.failNext('before');reject(()=>s.c.append(2,e()));eq(s.backend.inspect(),before);assert(s.c.blocked(),'blocked');reject(()=>s.c.append(2,e()));eq(s.open().read(),before)});
 t('lost acknowledgement and readback failure preserve committed event',()=>{for(const fault of ['after','readback']){const s=setup();activate(s);s.backend.failNext(fault);reject(()=>s.c.append(2,e()));assert(s.c.blocked(),'uncertain');const committed=s.backend.inspect();assert(committed.revision===3&&committed.session.cursor===1&&committed.journal.events.length===1,'atomic');reject(()=>s.c.append(2,e()));const reopened=s.open();eq(reopened.read(),committed);assert(reopened.append(2,e()).duplicate,'explicit reopen retry');eq(s.backend.inspect(),committed)}});
 t('read failure not mistaken for empty',()=>{const s=setup();s.backend.failNext('read');reject(()=>s.c.read());assert(s.c.blocked(),'blocked');eq(s.backend.inspect(),s.stage)});
 t('corrupt projection/counter/cursor or archived data detected',()=>{for(const mutate of [r=>r.projection.memory={},r=>r.counts={},r=>r.session.cursor=0,r=>r.prepared.legacyData.settings.goal=99,r=>r.prepared.digests.raw='0'.repeat(64)]){const s=setup();activate(s);s.c.append(2,e());s.backend.corruptForTest(r=>{mutate(r);return r});reject(()=>s.open().read())}});
 t('second observation and completion, no destructive rollback',()=>{const s=setup();activate(s);s.c.append(2,e());const r=s.c.append(3,e(1,{correct:false,errorType:'meaning'})).record;assert(r.session.cursor===2&&r.counts['2026-01-02']===2&&r.journal.events.length===2&&typeof s.c.rollback==='undefined','complete');eq(s.open().read(),r);eq(r.prepared.source,s.source());reject(()=>s.c.append(4,e(2)))});
 t('large catalog plus 24 original ID mapping, no fabricated sense evidence',()=>{const s=setup(fixture(),mapping(4000));assert(s.stage.journal.config.catalog.length===4000&&s.stage.journal.revision===0,'4000');s.c.activate(0,{backupConfirmed:true,oldWritersStopped:true,at:time});s.c.start(1,{id:'s1',senseIds:[sid(3999)],modality:'auditory_semantic'});const r=s.c.append(2,e(3999,{modality:'auditory_semantic'})).record;assert(Object.keys(r.projection.memory).length===1,'isolated');eq(s.open().read(),r)});
 return names;
}
if(require.main===module)console.log(JSON.stringify({groups:run(),runtime:process.version},null,2));
module.exports={run};
