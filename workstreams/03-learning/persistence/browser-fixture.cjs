'use strict';
// Browser fixture APIs, exclusively synthetic localhost origin.
const db=require('./database.cjs'),d=require('./domain.cjs'),s=require('../migration/reference/safety-v341.cjs');
const DAY=86400000,T=Date.UTC(2026,0,1);
const word=i=>'v'+String(i+1).padStart(6,'0'),sense=i=>'fixture-'+String(i+1).padStart(6,'0')+'-s01',card=i=>sense(i)+'-orthographic_semantic';
const words=n=>Array.from({length:n},(_,i)=>({wordId:word(i),headword:s.WORDS[i]??'synthetic-'+i,senseIds:[sense(i)],retired:false}));
async function fixture(appVersion='3.4.1',unfinished=false){
 const data=s.defaults();data.settings={goal:30,target:990,exam:'2026-12-30',introDone:true,visuals:false,examPeriod:12,examUnset:false};
 for(let i=0;i<24;i++)data.r[word(i)]=i%4===0?{state:'known',due:null,star:true}:i%4===1?{state:'learn',due:T+i*DAY,seen:true,interval:4,correct:i,miss:1}:{star:true};
 data.days={'2025-12-31':5,'2026-01-01':10};
 if(unfinished)data.session={mode:'review',ids:[word(1),word(5)],i:1,picked:[],goal:30};
 const legacy=JSON.stringify({goal:10,exam:'',r:{},days:{},session:null}),sourceDigest=await db.sha(legacy);
 const env=(revision)=>JSON.stringify({format:'VOCAB990_STATE',schemaVersion:2,datasetVersion:'legacy24-v1',appVersion,revision,updatedAt:new Date(T).toISOString(),migration:{sourceKey:s.LEGACY,sourceDigest},data});
 return {fixture:true,raw:env(7),legacy,prev:env(6)};
}
const handles=new Map(),key=n=>'adr017-fixture-source-'+n,fence=n=>'adr017-fixture-fence-'+n;
function checkName(n){d.assert(/^[a-z0-9-]{1,50}$/.test(n),'fixture name')}
function read(n){checkName(n);const raw=localStorage.getItem(key(n));d.assert(raw!==null,'source missing');return d.strictParse(raw,12*1024*1024)}
function fenced(n){return localStorage.getItem(fence(n))==='closed-fixture-writers-v1'}
async function seed(n,appVersion='3.4.1',unfinished=false){checkName(n);d.assert(localStorage.getItem(key(n))===null,'seed only empty fixture');const x=await fixture(appVersion,unfinished);localStorage.setItem(key(n),JSON.stringify(x));return x}
function copySource(from,to){checkName(to);d.assert(localStorage.getItem(key(to))===null,'target source exists');localStorage.setItem(key(to),JSON.stringify(read(from)))}
async function installFence(n){checkName(n);d.assert(navigator.locks,'Web Locks unavailable');return navigator.locks.request('adr017-fixture-writer-'+n,{mode:'exclusive'},()=>{read(n);localStorage.setItem(fence(n),'closed-fixture-writers-v1');return true})}
async function oldWrite(n,cooperate){checkName(n);const write=()=>{if(cooperate&&fenced(n))return false;const x=read(n);const v=JSON.parse(x.raw);v.revision++;v.data.settings.goal=42;x.raw=JSON.stringify(v);localStorage.setItem(key(n),JSON.stringify(x));return true};
 return cooperate?navigator.locks.request('adr017-fixture-writer-'+n,{mode:'exclusive'},write):write()
}
async function open(n){checkName(n);handles.get(n)?.close();const c=await db.open('vocab990-adr017-fixture-'+n,{readSource:()=>read(n),isFenced:()=>fenced(n)});handles.set(n,c);return true}
const h=n=>{d.assert(handles.has(n),'handle');return handles.get(n)};
async function create(n,size=24,version='3.4.1'){const original=await seed(n,version);await open(n);await h(n).stage(words(size));await installFence(n);await h(n).intent(0);const m=await h(n).activate(1,T);d.assert(d.eq(read(n),original),'source changed');return m}
const start=(id,sessionId,at,cardIds)=>({eventId:id,type:'start',sessionId,at,cardIds});
const recall=(id,sessionId,at,cardId,correct=true)=>({eventId:id,type:'recall',sessionId,at,cardId,assessment:'objective',responseMode:'typed',correct,attempted:true,hintUsed:false,revealedBeforeResponse:false,reason:'review'});
const close=(id,sessionId,at)=>({eventId:id,type:'close',sessionId,at});
async function stats(n){const m=await h(n).snapshot();await db.validateSnapshot(m);return {revision:m.meta.revision,seq:m.meta.seq,phase:m.meta.phase,events:m.events.length,cards:m.cards.length,memory:m.memory.length,claims:m.claims.length,sessions:m.sessions.length,count:m.daily.reduce((a,b)=>a+b.count,0),sourceRevision:m.source.sourceRevision,sourceHash:m.meta.sourceHash}}
const apply=(n,r,e,opts)=>h(n).apply(r,e,opts);
async function stress(n,cycles=25){
 const started=performance.now(),original=read(n),durations=[],queryDurations=[];let revision=(await h(n).status()).revision,seq=0,heartbeat=0,maxGap=0,lastTick=performance.now();
 const timer=setInterval(()=>{const t=performance.now();maxGap=Math.max(maxGap,t-lastTick);lastTick=t;heartbeat++},50);
 try{
  for(let cycle=0;cycle<cycles;cycle++)for(let group=0;group<40;group++){
   const sessionId='stress-'+cycle+'-'+group,at=T+(cycle+1)*DAY+group*1000,ids=Array.from({length:100},(_,j)=>card(group*100+j));
   revision=(await apply(n,revision,start('start-'+sessionId,sessionId,at,ids))).meta.revision;
   for(let j=0;j<100;j++){const t=performance.now();revision=(await apply(n,revision,recall('rec-'+seq,sessionId,at+j,ids[j],seq%7!==0))).meta.revision;durations.push(performance.now()-t);seq++}
   revision=(await apply(n,revision,close('close-'+sessionId,sessionId,at+100))).meta.revision;
   if(seq%10000===0){const t=performance.now();await h(n).queryDue(at,100);queryDurations.push(performance.now()-t)}
  }
 }finally{clearInterval(timer)}
 const summary=a=>{const b=a.slice().sort((x,y)=>x-y);return {n:b.length,median:b[Math.floor((b.length-1)*.5)],p95:b[Math.ceil(b.length*.95)-1],max:b.at(-1)}};
 const elapsed=performance.now()-started,post=await stats(n);d.assert(post.count===cycles*4000&&post.memory===4000&&post.claims===0&&post.events===cycles*4080&&d.eq(original,read(n)),'stress accounting');
 const t=performance.now();await open(n);await h(n).status();const coldReplayMs=performance.now()-t;
 const q=performance.now(),raw=await h(n).exportBackup(),backupMs=performance.now()-q;
 copySource(n,n+'-restore');await open(n+'-restore');const r=performance.now();await h(n+'-restore').restoreBackup(raw);const restoreMs=performance.now()-r;
 await installFence(n+'-restore');await h(n+'-restore').activate(revision,T);const restored=await stats(n+'-restore');d.assert(d.eq(restored,post),'restore accounting');
 const originalBackupHash=await db.sha(raw),restoredBackupHash=await db.sha(await h(n+'-restore').exportBackup());d.assert(originalBackupHash===restoredBackupHash&&d.eq(original,read(n+'-restore')),'exact backup/source mismatch');
 return {post,restored,recallCommits:seq,totalCommands:post.events,elapsedMs:elapsed,appendMs:summary(durations),queryMs:summary(queryDurations),coldReplayMs,backupMs,restoreMs,backupBytes:new TextEncoder().encode(raw).length,heartbeat,maxObservedTimerGapMs:maxGap,originalBackupHash,restoredBackupHash,durability:h(n+'-restore').durability()};
}
async function storageTelemetry(){return require('./storage-telemetry.cjs').collect(()=>navigator.storage)}
module.exports={storageTelemetry,T,word,sense,card,words,seed,read,copySource,installFence,oldWrite,open,h,create,start,recall,close,stats,apply,stress,sha:db.sha,validateSnapshot:db.validateSnapshot,strictParse:d.strictParse};
