import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {VERSION,CORE,anchor,classify,agreement,sensitivity,indexAssets,resolvePreview,RecallSession,syntheticScale,indexSynthetic} from './core.mjs';
import {design,simulate,summarize,schedule} from './experiment.mjs';
const read=(name)=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url),'utf8'));
const digest=x=>createHash('sha256').update(x).digest('hex');
let count=0;const check=(name,value)=>{assert.ok(value,name);console.log('PASS',name);count++};
const old=read('../visual-map.json'),m=read('./map.json'),manifest=read('./manifest.json'),idx=indexAssets(manifest);
check('candidate version and 24 unique existing IDs',m.version===VERSION&&m.entries.length===24&&new Set(m.entries.map(e=>e.id)).size===24);
check('eight candidate assets only',idx.size===8&&m.entries.filter(e=>e.asset).length===8);
check('all launch gates closed',m.entries.every(e=>e.research.releaseEligible===false)&&manifest.assets.every(e=>e.releaseEligible===false));
for(const [i,e] of m.entries.entries()){
 check(e.id+' original core fields',CORE.every(k=>e[k]===old.entries[i][k]));
 check(e.id+' rubric deterministic',classify(e.research).tier===e.research.tier);
 check(e.id+' no production mapping',resolvePreview(e,idx.get(e.id),digest(anchor(e)),{mode:'production'})===null);
 check(e.id+' isolated candidate mapping',Boolean(resolvePreview(e,idx.get(e.id),digest(anchor(e))))===Boolean(e.asset));
}
for(const a of manifest.assets){
 const bytes=fs.readFileSync(new URL(a.path,import.meta.url)),e=m.entries.find(e=>e.id===a.wordId);
 check(a.wordId+' size exact',bytes.length===a.bytes&&a.bytes<=8192);
 check(a.wordId+' digest exact',digest(bytes)===a.sha256);
 check(a.wordId+' semantic digest exact',digest(anchor(e))===a.semanticHash);
 check(a.wordId+' no direct visible headword',!Array.from(bytes.toString().matchAll(/<text\b[^>]*>(.*?)<\/text>/g),x=>x[1].toLowerCase()).includes(e.word.toLowerCase()));
 check(a.wordId+' stale semantic and task blocked',resolvePreview(e,a,'0'.repeat(64))===null&&resolvePreview(e,a,digest(anchor(e)),{task:'form-recall'})===null&&resolvePreview(e,a,digest(anchor(e)),{senseId:'fixture-only:other'})===null);
}
check('pilot byte budget',manifest.assets.reduce((s,a)=>s+a.bytes,0)<=65536);
const r=m.entries[4].research;
for(const [name,patch] of [['missing evidence',{evidence:undefined}],['conflict',{conflict:true}],['unknown status',{semanticStatus:'unknown'}],['retired',{semanticStatus:'retired'}],['low safety',{scores:[2,2,2,0,2,2]}],['blocked',{blocker:'ambiguous'}],['bad scores',{scores:[2,2,2,2,2,NaN]}],['missing blocker',{blocker:undefined}],['text format',{format:'text-only'}]])check(name,classify({...r,...patch}).tier==='text-only');
for(const [name,patch] of [['path traversal',{path:'../v000005.svg'}],['wrong version',{revision:3}],['release eligible',{releaseEligible:true}],['wrong ID',{assetId:'preview:v000999'}],['oversize',{bytes:8193}],['missing hash',{sha256:''}],['issued ID forbidden',{senseId:'v000005'}]]){
 const bad={...manifest.assets[0],...patch};check(name,(()=>{try{indexAssets({...manifest,assets:[bad]});return false}catch{return true}})());
}
check('duplicate manifest rejected',(()=>{try{indexAssets({...manifest,assets:[manifest.assets[0],manifest.assets[0]]});return false}catch{return true}})());
check('same reviewer pending',agreement({reviewer:'AI',independent:true},{reviewer:'AI',independent:true}).status==='pending-independent-review');
check('different reviewers disagreement hold',agreement({reviewer:'A',independent:true,tier:'text-only'},{reviewer:'B',independent:true,tier:'priority-candidate'}).status==='disagreement-hold');
const s=new RecallSession();s.select('v000005');check('no feedback before attempt',s.expose()===null);check('fresh self report only',s.attempt('recalled').eligibleUnhinted===true);check('duplicate attempt rejected',s.attempt('recalled')===null);check('feedback exposure recorded',s.expose().type==='exposure');check('no post-reveal grade',s.attempt('recalled')===null);s.hide();check('hidden after exposure still assisted',s.attempt('recalled').assisted===true);s.select('v000005');check('navigation does not reset exposure',s.attempt('recalled').eligibleUnhinted===false);s.select('v000006');check('learning can expose without recall',s.expose('learning').attemptSequence===null);s.hide();check('learning not recall evidence',s.attempt('not-recalled').eligibleUnhinted===false);check('no scheduler changes',s.events.every(e=>e.schedulerUpdate===false&&e.synthetic===true));
const rows=Array.from({length:12},(_,i)=>design(i)).flat();
check('288 counterbalanced synthetic assignments',rows.length===288);
for(let i=0;i<24;i++){const group=rows.filter(r=>r.item==='fixture-only:'+i);check('balanced item '+i,group.length===12&&new Set(group.map(r=>[r.condition,r.assessmentDay,r.task].join(':'))).size===12);}
check('one delayed assessment per item participant',new Set(rows.map(r=>r.participant+':'+r.item)).size===rows.length);
check('identical study time and schedule',rows.every(r=>r.studyMinutes===schedule.studyMinutes&&JSON.stringify(r.exposureDays)===JSON.stringify(schedule.exposureDays)));
const sim=Array.from({length:12},(_,i)=>simulate(i)).flat(),stats=summarize(sim);
check('primary counts include missing',stats.every(r=>r.assigned===r.observed+r.missing&&r.correct<=r.observed&&r.synthetic));
check('fixed seed repeatable',JSON.stringify(design(2))===JSON.stringify(design(2)));
const scale=syntheticScale(4000),json=JSON.stringify(scale),mem0=process.memoryUsage().heapUsed,t0=performance.now(),parsed=JSON.parse(json),t1=performance.now(),indexed=indexSynthetic(parsed),t2=performance.now();let hit=0;for(let r=0;r<25;r++)for(let i=0;i<4000;i++)if(indexed.get('fixture-only:'+i))hit++;const t3=performance.now();
check('4000 synthetic mappings',indexed.size===4000&&hit===100000);
check('duplicate synthetic key rejected',(()=>{try{indexSynthetic([scale[0],scale[0]]);return false}catch{return true}})());
console.log(JSON.stringify({node:process.version,platform:process.platform,architecture:process.arch,scale:4000,bytes:Buffer.byteLength(json),parseMs:t1-t0,indexMs:t2-t1,lookup100kMs:t3-t2,heapDelta:process.memoryUsage().heapUsed-mem0,rubric:sensitivity(m.entries),syntheticPrimary:stats}));
console.log(count+' native checks PASS');
