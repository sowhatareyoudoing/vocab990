'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{test}=require('node:test');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {build}=require('./build-risk-queue.cjs');
const {priorValue,digest,DIRECT}=require('./validate-review-delta.cjs');
const {read,submit,wire}=require('./synthetic-ledger.cjs');
const {make,csv,exportFiles,verifyFiles,schemas}=require('./export-review.cjs');
const g=fs.readFileSync(process.env.LEXICAL_GENESIS),{state,checkpoint}=replay(g),risk=build(g),root=fs.realpathSync(os.tmpdir());
const snap=state.sources.find(x=>x.key===DIRECT).payload,ri=snap.original.evidence.findIndex(x=>x.id==='v000031'),r=snap.original.evidence[ri],wordId=r.id,slotId=r.senses[0].senseId;
const w=state.words.find(x=>x.key===wordId).payload,s=state.slots.find(x=>x.key===slotId).payload,x=r.sources[0];
const evidence=[{snapshot:DIRECT,blob:snap.blob,version:snap.original.version,rowIndex:ri,sourceIndex:0,locator:x.locator,recordSha256:digest(x),rights:'REFERENCE_ONLY_PENDING'}];
const change=(field,value,kind='REVIEW_FINDING')=>({wordId,slotId,field,kind,priorSha256:digest(priorValue(w,s,field)),value,evidence,rights:'ORIGINAL_FIXTURE_ONLY_PENDING',status:'HOLD'});
const body={schemaVersion:1,parentCheckpointSha256:digest(checkpoint),mode:'SYNTHETIC_ONLY',status:'HOLD',actor:{id:'fixture-editor',role:'AI_EDITOR'},reviewer:{id:'fixture-reviewer',role:'AI_REVIEWER'},changes:[change('meaningKo','합성 시험, "인용"','REPLACE_PROPOSAL'),change('grammar','=1+1')]};
const delta={...body,batchId:'review-'+digest(body)};
const request=(cp,action,d,target)=>{const b={schemaVersion:1,mode:'SYNTHETIC_ONLY',parentCheckpointSha256:digest(cp),action,delta:d,targetBatchId:target};return {...b,requestId:'request-'+digest(b)};};
function step(dir,action){return submit(g,dir,wire(request(read(g,dir).checkpoint,action,action==='APPLY'?delta:null,action==='APPLY'?null:delta.batchId)));}
const mk=prefix=>fs.mkdtempSync(path.join(root,prefix));
const cleanup=dir=>fs.rmSync(dir,{recursive:true,force:true});
const withDirs=fn=>()=>{const trial=mk('lexical-b5-'),out=mk('lexical-b6-');try{return fn(trial,out);}finally{cleanup(trial);cleanup(out);}};
const cli=(trial,mode,out,...extra)=>spawnSync(process.execPath,[path.join(__dirname,'export-review.cjs'),process.env.LEXICAL_GENESIS,trial,mode,out,...extra],{maxBuffer:16*1024*1024,timeout:60000});
// Independent CSV parser: strict quoted cells, doubled quotes, CRLF row endings.
function parseCSV(bytes){
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes),rows=[];let row=[],i=0;
 while(i<text.length){
  a.equal(text[i++],'"');let cell='',closed=false;
  while(i<text.length){const c=text[i++];if(c!=='"'){cell+=c;continue;}if(text[i]==='"'){cell+='"';i++;continue;}closed=true;break;}
  a.ok(closed);row.push(cell);
  if(text[i]===','){i++;continue;}a.equal(text.slice(i,i+2),'\r\n');i+=2;rows.push(row);row=[];
 }
 a.equal(row.length,0);const h=rows.shift();return {headers:h,raw:rows,rows:rows.map(r=>{a.equal(r.length,h.length);return Object.fromEntries(r.map((v,i)=>{a.ok(v.startsWith('j:'));return [h[i],JSON.parse(v.slice(2))];}));})};
}
test('full baseline JSON and CSV ID/payload/risk parity including rights, grades, blockers',withDirs((trial,out)=>{
 const {files,manifest}=make(g,trial),j=JSON.parse(files['original-state.json']),q=JSON.parse(files['review-state.json']);
 a.deepEqual(j.baselineState,state);a.deepEqual(j.baselineCheckpoint,checkpoint);a.equal(j.status,'HOLD');a.equal(q.status,'HOLD');a.deepEqual(q.stats,manifest.stats);
 for(const [name,original,key] of [['words.csv',state.words,'wordId'],['slots.csv',state.slots,'slotId'],['proposals.csv',state.proposals,'proposalId']]){
  const p=parseCSV(files[name]);a.deepEqual(p.headers,schemas[name]);a.equal(p.rows.length,original.length);a.equal(new Set(p.rows.map(r=>r[key])).size,original.length);
  const byId=new Map(original.map(o=>[o.key,o.payload]));for(const r of p.rows){a.deepEqual(r.originalPayload,byId.get(r[key]));a.equal(r.status,'HOLD');if(key==='slotId')a.equal(r.priorGrade,byId.get(r[key]).queue.priorGrade);}
 }
 const wr=new Map(risk.words.map(w=>[w.wordId,w])),sr=new Map(risk.queue.map(s=>[s.slotId,s]));
 for(const [name,map,key] of [['words.csv',wr,'wordId'],['slots.csv',sr,'slotId']])for(const row of parseCSV(files[name]).rows){const r=map.get(row[key]);a.equal(row.riskTier,r.riskTier);a.deepEqual(row.riskReasons,r.reasons);}
 const pins=parseCSV(files['sources.csv']).rows;a.equal(pins.length,6);for(const p of pins){const orig=state.manifest.sourcePins.find(x=>x.name===p.name);a.equal(p.blob,orig.blob);a.equal(p.sha256,orig.sha256);const snap=state.sources.find(s=>s.key===p.name);a.equal(p.snapshotPayloadSha256,snap?digest(snap.payload):null);}
 a.deepEqual(manifest.stats.slotTiers,risk.metrics.slotTiers);a.equal(manifest.stats.holdSlots,616);a.equal(manifest.stats.releaseReady,0);a.equal(manifest.stats.actualExamFrequency,null);
}));
test('APPLY CANCEL RESTORE exact separate event and overlay projection; original unchanged',withDirs((trial,out)=>{
 const base=make(g,trial);
 for(const [action,count,active] of [['APPLY',1,2],['CANCEL',2,0],['RESTORE',3,2]]){
  step(trial,action);const {files,manifest}=make(g,trial),v=read(g,trial);
  a.deepEqual(files['original-state.json'],base.files['original-state.json']);
  for(const n of ['words.csv','slots.csv','proposals.csv','sources.csv'])a.deepEqual(files[n],base.files[n]);
  a.deepEqual(JSON.parse(files['synthetic-state.json']).trial,v);a.equal(manifest.stats.syntheticEvents,count);a.equal(manifest.stats.syntheticActiveFields,active);
  a.deepEqual(parseCSV(files['synthetic-events.csv']).rows.map(x=>x.syntheticEvent),v.events);
  a.deepEqual(parseCSV(files['synthetic-overlay.csv']).rows.map(x=>({key:x.key,batchId:x.batchId,change:x.syntheticChange})),v.overlay);
  a.equal(manifest.stats.syntheticApply,1);a.equal(manifest.stats.syntheticCancel,count>=2?1:0);a.equal(manifest.stats.syntheticRestore,count===3?1:0);
  a.ok(files['review-report.md'].toString().includes('| '+[1,count>=2?1:0,count===3?1:0,active?1:0,active].join(' | ')+' |'));
  a.deepEqual(manifest.syntheticCheckpoint,v.checkpoint);
 }
 a.deepEqual(fs.readFileSync(process.env.LEXICAL_GENESIS),g);a.deepEqual(replay(g),{state,checkpoint});
}));
test('CSV formula injection and special characters reversible, all cells text-prefixed',()=>{
 const vals=['=1+1','+SUM(A1)','-42','@SUM(1)',' \t=1','\r=1','\n=1','＝1','＋1','－1','＠1','\ufeff=1','a,b','"quote"','line\r\nbreak','한글 /ˈa/ 😀','',null,false,0,[],{a:'=cmd'}];
 const p=parseCSV(csv(['value'],vals.map(value=>({value}))));
 a.deepEqual(p.rows.map(r=>r.value),vals);for(const [v] of p.raw){a.ok(v.startsWith('j:'));a.ok(!/^[\s]*[=+\-@\t\r\n＝＋－＠]/u.test(v));}
});
test('CSV missing/undefined/extra fields and unsafe header rejected',()=>{
 for(const rows of [[{}],[{a:undefined}],[{a:1,b:2}]])a.throws(()=>csv(['a'],rows),/CSV/);
 a.throws(()=>csv(['=x'],[]),/CSV headers/);a.throws(()=>csv(['a','a'],[]),/CSV headers/);
});
test('manifest file hashes, byte sizes, schema, exact set and UTF-8',withDirs((trial,out)=>{
 step(trial,'APPLY');const m=exportFiles(g,trial,out);a.deepEqual(verifyFiles(g,trial,out),m);
 a.equal(m.files.length,10);a.equal(m.schemaVersion,1);a.equal(m.baselineCheckpointSha256,digest(checkpoint));a.equal(m.syntheticCheckpointSha256,digest(read(g,trial).checkpoint));
 for(const f of m.files){const b=fs.readFileSync(path.join(out,f.name));a.equal(f.bytes,b.length);a.equal(f.sha256,hash(b));a.equal(f.schemaVersion,1);a.equal(f.encoding,'UTF-8');a.doesNotThrow(()=>new TextDecoder('utf-8',{fatal:true}).decode(b));if(f.rows!==undefined){const p=parseCSV(b);a.equal(p.rows.length,f.rows);a.deepEqual(p.headers,f.columns);}}
 a.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'manifest.json'))),m);
}));
test('independent processes replay and export identical bytes',withDirs((trial,out)=>{
 for(const action of ['APPLY','CANCEL','RESTORE'])step(trial,action);
 const other=mk('lexical-b6-'),otherTrial=mk('lexical-b5-');
 try{
  for(const action of ['APPLY','CANCEL','RESTORE'])step(otherTrial,action);
  const x=cli(trial,'export',out),y=cli(otherTrial,'export',other);a.ifError(x.error);a.ifError(y.error);a.equal(x.status,0,x.stderr.toString());a.equal(y.status,0,y.stderr.toString());a.deepEqual(x.stdout,y.stdout);
  for(const n of fs.readdirSync(out))a.deepEqual(fs.readFileSync(path.join(out,n)),fs.readFileSync(path.join(other,n)),n);
  const v=cli(trial,'verify',out);a.equal(v.status,0,v.stderr.toString());a.deepEqual(v.stdout,x.stdout);
  const m=JSON.parse(x.stdout);console.log('B6_RESULT '+JSON.stringify({files:m.files.length+1,totalBytes:m.files.reduce((n,f)=>n+f.bytes,0)+x.stdout.length,manifestSha256:hash(x.stdout),stats:m.stats,syntheticCheckpoint:m.syntheticCheckpoint,filesInfo:m.files.map(f=>({name:f.name,bytes:f.bytes,sha256:f.sha256}))}));
 }finally{cleanup(other);cleanup(otherTrial);}
}));
test('reject tampered CSV with rehashed manifest, invalid UTF-8, omitted file and extra file',withDirs((trial,out)=>{
 exportFiles(g,trial,out);const p=path.join(out,'slots.csv'),mp=path.join(out,'manifest.json'),orig=fs.readFileSync(p),manifest=fs.readFileSync(mp);
 const changed=Buffer.concat([orig,Buffer.from([0xff])]);fs.writeFileSync(p,changed);const m=JSON.parse(manifest);const f=m.files.find(f=>f.name==='slots.csv');f.bytes=changed.length;f.sha256=hash(changed);fs.writeFileSync(mp,wire(m));a.throws(()=>verifyFiles(g,trial,out),/output mismatch/);
 fs.writeFileSync(p,orig);fs.writeFileSync(mp,manifest);fs.unlinkSync(p);a.throws(()=>verifyFiles(g,trial,out),/file set mismatch/);fs.writeFileSync(p,orig);
 fs.writeFileSync(path.join(out,'extra'),'x');a.throws(()=>verifyFiles(g,trial,out),/file set mismatch/);
}));
test('reject stale export after ledger changes and corrupt event',withDirs((trial,out)=>{
 exportFiles(g,trial,out);step(trial,'APPLY');a.throws(()=>verifyFiles(g,trial,out),/output mismatch/);
 const f=path.join(trial,'00000001.json');fs.writeFileSync(f,'{}');a.throws(()=>make(g,trial));
}));
test('release modes, unsafe path, symlink, overwrite denied',withDirs((trial,out)=>{
 for(const args of [['--release',out],['release',out],['export',out,'--release']]){const x=cli(trial,...args);a.equal(x.status,1);a.equal(x.stdout.length,0);}
 a.equal(fs.readdirSync(out).length,0);a.throws(()=>exportFiles(g,trial,root),/temporary output directory/);
 const sym=out+'x';fs.symlinkSync(out,sym);try{a.throws(()=>exportFiles(g,trial,sym),/unsafe output/);}finally{fs.unlinkSync(sym);}
 exportFiles(g,trial,out);a.throws(()=>exportFiles(g,trial,out),/not empty/);
}));
