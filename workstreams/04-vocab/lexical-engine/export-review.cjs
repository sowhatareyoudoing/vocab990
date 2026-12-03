'use strict';
// B6 internal inspection only. No release exporter or production destinations.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {build}=require('./build-risk-queue.cjs');
const {read}=require('./synthetic-ledger.cjs');
const {digest}=require('./validate-review-delta.cjs');
const wire=v=>Buffer.from(canonical(v)+'\n');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const schemaVersion=1;
// Universal text prefix makes every data cell non-formula, including leading whitespace,
// tabs, CR, +/- and fullwidth characters. Canonical JSON is reversible, null distinct from "".
function csv(headers,rows){
 check(Array.isArray(headers)&&headers.length>0&&new Set(headers).size===headers.length&&headers.every(k=>/^[A-Za-z][A-Za-z0-9_]*$/.test(k)),'CSV headers');
 const quote=s=>'"'+s.replace(/"/g,'""')+'"';
 const cell=v=>{check(v!==undefined,'CSV missing field');return quote('j:'+canonical(v));};
 const lines=[headers.map(quote).join(',')];
 for(const r of rows){
  check(r&&Object.keys(r).length===headers.length&&headers.every(k=>Object.hasOwn(r,k)),'CSV field mismatch');
  lines.push(headers.map(k=>cell(r[k])).join(','));
 }
 return Buffer.from(lines.join('\r\n')+'\r\n','utf8');
}
const schemas={
 'words.csv':['wordId','headword','riskTier','riskReasons','status','originalPayload'],
 'slots.csv':['slotId','wordId','priorGrade','riskTier','riskReasons','status','originalPayload'],
 'proposals.csv':['proposalId','wordId','status','originalPayload'],
 'sources.csv':['name','blob','sha256','snapshotPayloadSha256','status'],
 'synthetic-events.csv':['sequence','eventId','action','batchId','status','syntheticEvent'],
 'synthetic-overlay.csv':['key','batchId','status','syntheticChange']
};
function make(genesis,trialDir){
 const {state,checkpoint}=replay(genesis),risk=build(genesis),trial=read(genesis,trialDir);
 a.equal(trial.originalStateSha256,digest(state));a.equal(trial.checkpoint.baseCheckpointSha256,digest(checkpoint));a.equal(risk.parentCheckpointSha256,digest(checkpoint));
 a.deepEqual(trial.originalCounts,{words:500,slots:616,proposals:25});
 const words=new Map(risk.words.map(w=>[w.wordId,w])),slots=new Map(risk.queue.map(s=>[s.slotId,s])),proposals=new Map(risk.proposals.map(p=>[p.proposalId,p])),sources=new Map(state.sources.map(s=>[s.key,s.payload]));
 const wordRows=state.words.map(({key,payload})=>{const r=words.get(key);a.equal(r.originalPayloadSha256,digest(payload));a.equal(payload.disposition.disposition,'HOLD');return {wordId:key,headword:payload.original.headword,riskTier:r.riskTier,riskReasons:r.reasons,status:'HOLD',originalPayload:payload};});
 const slotRows=state.slots.map(({key,payload})=>{const r=slots.get(key);a.equal(r.originalPayloadSha256,digest(payload));a.equal(payload.queue.disposition,'HOLD');return {slotId:key,wordId:payload.wordId,priorGrade:payload.queue.priorGrade,riskTier:r.riskTier,riskReasons:r.reasons,status:'HOLD',originalPayload:payload};});
 const proposalRows=state.proposals.map(({key,payload})=>{const r=proposals.get(key);a.equal(r.originalPayloadSha256,digest(payload));return {proposalId:key,wordId:r.wordId,status:'HOLD',originalPayload:payload};});
 const sourceRows=state.manifest.sourcePins.map(p=>({name:p.name,blob:p.blob,sha256:p.sha256,snapshotPayloadSha256:sources.has(p.name)?digest(sources.get(p.name)):null,status:'PINNED_NOT_RECERTIFIED'})).sort((a,b)=>cmp(a.name,b.name));
 const eventRows=trial.events.map(e=>({sequence:e.sequence,eventId:e.eventId,action:e.request.action,batchId:e.batchId,status:'HOLD',syntheticEvent:e}));
 const overlayRows=trial.overlay.map(o=>({key:o.key,batchId:o.batchId,status:'HOLD',syntheticChange:o.change}));
 const active=new Map();for(const e of trial.events)active.set(e.batchId,e.request.action!=='CANCEL');
 const stats={words:wordRows.length,slots:slotRows.length,proposals:proposalRows.length,sourcePins:sourceRows.length,sourceSnapshots:state.sources.length,wordTiers:risk.metrics.wordTiers,slotTiers:risk.metrics.slotTiers,wordFlags:risk.metrics.wordFlags,slotFlags:risk.metrics.slotFlags,originalPriority:risk.metrics.originalPriority,priorGrades:Object.fromEntries([...new Set(slotRows.map(s=>s.priorGrade))].sort(cmp).map(g=>[g,slotRows.filter(s=>s.priorGrade===g).length])),holdWords:wordRows.length,holdSlots:slotRows.length,aiQCPassProposed:0,humanReviewed:0,releaseReady:0,permanentIdAllocated:0,actualExamFrequency:null,actualExamRank:null,actualExamCoverage:null,syntheticEvents:eventRows.length,syntheticApply:eventRows.filter(e=>e.action==='APPLY').length,syntheticCancel:eventRows.filter(e=>e.action==='CANCEL').length,syntheticRestore:eventRows.filter(e=>e.action==='RESTORE').length,syntheticActiveBatches:[...active.values()].filter(Boolean).length,syntheticActiveFields:overlayRows.length};
 for(const [rows,key,n] of [[wordRows,'wordId',500],[slotRows,'slotId',616],[proposalRows,'proposalId',25],[sourceRows,'name',6]]){a.equal(rows.length,n);a.equal(new Set(rows.map(x=>x[key])).size,n);}
 const originalState={schemaVersion,mode:'INTERNAL_TEST_ONLY',status:'HOLD',linguisticCertification:false,releaseReady:false,baselineCheckpoint:checkpoint,baselineState:state};
 const reviewState={schemaVersion,mode:'INTERNAL_TEST_ONLY',status:'HOLD',linguisticCertification:false,releaseReady:false,baselineCheckpointSha256:digest(checkpoint),riskQueueSha256:hash(wire(risk)),riskRulesVersion:risk.rulesVersion,words:wordRows.map(({originalPayload,...r})=>({...r,originalPayloadSha256:digest(originalPayload)})),slots:slotRows.map(({originalPayload,...r})=>({...r,originalPayloadSha256:digest(originalPayload)})),proposals:proposalRows.map(({originalPayload,...r})=>({...r,originalPayloadSha256:digest(originalPayload)})),sourcePins:sourceRows,stats};
 const syntheticState={schemaVersion,mode:'SYNTHETIC_ONLY',status:'HOLD',linguisticCertification:false,releaseReady:false,trial};
 const rows={'words.csv':wordRows,'slots.csv':slotRows,'proposals.csv':proposalRows,'sources.csv':sourceRows,'synthetic-events.csv':eventRows,'synthetic-overlay.csv':overlayRows};
 const files={'original-state.json':wire(originalState),'review-state.json':wire(reviewState),'synthetic-state.json':wire(syntheticState)};
 for(const [name,h] of Object.entries(schemas))files[name]=csv(h,rows[name]);
 const report=['# ADR-028 B6 — internal review status (NOT FOR RELEASE)','',
  'Schema: 1 | Status: HOLD | Linguistic certification: false | Release ready: 0','',
  'Baseline checkpoint SHA256: '+digest(checkpoint),'Risk queue SHA256: '+reviewState.riskQueueSha256,'Synthetic checkpoint SHA256: '+digest(trial.checkpoint),'',
  '## Original baseline and review queue','',
  '| Metric | Count |','|---|---:|',
  ...[['Words',stats.words],['Slots',stats.slots],['Historical proposals',stats.proposals],['Source pins',stats.sourcePins],['Source snapshots',stats.sourceSnapshots],['HOLD words',stats.holdWords],['HOLD slots',stats.holdSlots],['AI QC pass proposed',stats.aiQCPassProposed],['Human reviewed',stats.humanReviewed],['Release ready',stats.releaseReady],['New permanent IDs',stats.permanentIdAllocated]].map(([k,v])=>'| '+k+' | '+v+' |'),
  '', 'Original slot grades: '+canonical(stats.priorGrades),'Word risk tiers: '+canonical(stats.wordTiers),'Slot risk tiers: '+canonical(stats.slotTiers),'Original queue priorities: '+canonical(stats.originalPriority),'Slot risk flags (overlapping): '+canonical(stats.slotFlags),'',
  'Actual exam frequency/rank/coverage: null. Risk flags are triage, not lexical certification. Rights and independent review remain pending; ADR-027 unchanged.','',
  '## Separate synthetic trial history','',
  '| Applied events | Cancel events | Restore events | Active batches | Active fields |','|---:|---:|---:|---:|---:|',
  '| '+[stats.syntheticApply,stats.syntheticCancel,stats.syntheticRestore,stats.syntheticActiveBatches,stats.syntheticActiveFields].join(' | ')+' |','',
  '| Sequence | Action | Event ID | Batch ID |','|---:|---|---|---|',...eventRows.map(e=>'| '+[e.sequence,e.action,e.eventId,e.batchId].join(' | ')+' |'),
  '', 'Synthetic proposals and findings are not original lexical fields or real changes. Cancellation and restoration are historical events; original data remain unchanged.','',
  'B7 pending: multi-field SIGKILL, synchronized publication race, trusted checkpoint tail deletion detection, full regression and synthetic scale.',''].join('\n');
 files['review-report.md']=Buffer.from(report);
 const manifest={schemaVersion,format:'b6-internal-review-v1',mode:'INTERNAL_TEST_ONLY',status:'HOLD',releaseReady:false,baselineCheckpoint:checkpoint,baselineCheckpointSha256:digest(checkpoint),riskQueueSha256:reviewState.riskQueueSha256,syntheticCheckpoint:trial.checkpoint,syntheticCheckpointSha256:digest(trial.checkpoint),stats,files:Object.keys(files).sort(cmp).map(name=>({name,schemaVersion,bytes:files[name].length,sha256:hash(files[name]),encoding:'UTF-8',...(schemas[name]?{csvCellEncoding:'j:canonical-json',columns:schemas[name],rows:rows[name].length}:{})}))};
 files['manifest.json']=wire(manifest);
 return {files,manifest};
}
function outputDir(dir){
 const p=path.resolve(dir),root=fs.realpathSync(os.tmpdir());
 check(path.dirname(p)===root&&/^lexical-b6-[A-Za-z0-9]+$/.test(path.basename(p)),'temporary output directory required');
 check(fs.lstatSync(p).isDirectory()&&fs.realpathSync(p)===p,'unsafe output directory');return p;
}
function exportFiles(genesis,trialDir,outDir){
 outDir=outputDir(outDir);check(fs.readdirSync(outDir).length===0,'output directory not empty');
 const {files,manifest}=make(genesis,trialDir);
 // Manifest last: interrupted bundle is invalid; no production atomic bundle promise.
 for(const name of Object.keys(files).filter(n=>n!=='manifest.json').sort(cmp).concat('manifest.json'))fs.writeFileSync(path.join(outDir,name),files[name],{flag:'wx',mode:0o600});
 return manifest;
}
function verifyFiles(genesis,trialDir,outDir){
 outDir=outputDir(outDir);const {files,manifest}=make(genesis,trialDir);
 a.deepEqual(fs.readdirSync(outDir).sort(cmp),Object.keys(files).sort(cmp),'output file set mismatch');
 for(const [name,bytes] of Object.entries(files)){const p=path.join(outDir,name);check(fs.lstatSync(p).isFile(),'unsafe output file');check(fs.readFileSync(p).equals(bytes),'output mismatch: '+name);}
 return manifest;
}
module.exports={make,csv,exportFiles,verifyFiles,schemas};
if(require.main===module){
 try{
  const args=process.argv.slice(2);check(args.length===4&&['export','verify'].includes(args[2])&&!args.some(x=>x.startsWith('--')),'internal export/verify only; release blocked');
  const [genesis,trial,mode,out]=args,g=fs.readFileSync(genesis);
  const result=mode==='export'?exportFiles(g,trial,out):verifyFiles(g,trial,out);
  process.stdout.write(wire(result));
 }catch(e){console.error('B6 rejected: '+e.message);process.exitCode=1;}
}
