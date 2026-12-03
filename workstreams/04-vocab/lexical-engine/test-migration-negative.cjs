'use strict';
// ADR-028 5-E: adversarial migration tests; all mutations are disposable copies.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const a=require('node:assert/strict'), {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const src=path.resolve(__dirname,'..');
const names=['catalog500.json','catalog500.csv','release-adr027/catalog500-disposition-v0521.json','release-adr027/catalog500-disposition-v0521.csv','release-adr027/remaining-qc-v0521.json','release-adr027/qc-direct-v0521.json'];
const baseline=fs.readFileSync(process.argv[2]);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'adr028-negative-'));
const copy=path.join(temp,'workstreams/04-vocab'),engine=path.join(copy,'lexical-engine');
const result=[];
const hash=s=>createHash('sha256').update(s).digest('hex');
const run=(script,arg)=>{const r=spawnSync(process.execPath,[script,...(arg?[arg]:[])],{maxBuffer:32*1024*1024,timeout:30000});a.ifError(r.error);a.equal(r.signal,null);return r;};
function reject(name,r,pattern,empty=true){
 a.equal(r.status,1,name+' expected exit 1: '+String(r.stderr).slice(0,300));
 if(empty)a.equal(r.stdout.length,0,name+' emitted output');
 a.match(r.stderr.toString(),pattern,name+' expected diagnostic');
 result.push(name);console.log('PASS negative: '+name);
}
function restore(){for(const n of names){const p=path.join(copy,n);fs.rmSync(p,{force:true});fs.copyFileSync(path.join(src,n),p);}}
function edit(n,fn){const p=path.join(copy,n),j=JSON.parse(fs.readFileSync(p,'utf8'));fn(j);fs.writeFileSync(p,JSON.stringify(j));}
function input(name,mutate,pattern){restore();mutate();reject(name,run(path.join(engine,'migrate-baseline.mjs')),pattern);}
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
function rechain(events){let parent=null;for(const e of events){e.parent=parent;delete e.eventId;e.eventId=hash(canonical(e));parent=e.eventId;}return events;}
const parsed=()=>baseline.toString('utf8').trimEnd().split('\n').map(JSON.parse);
const word=rows=>rows.find(e=>e.type==='word-import');
const slot=rows=>rows.find(e=>e.type==='slot-import');
const snapshot=(rows,key)=>rows.find(e=>e.type==='source-snapshot'&&e.key===key);
const manifest=rows=>rows.find(e=>e.type==='import-manifest');
function output(name,mutate,pattern,script='audit-migration.cjs',rehash=false){
 const rows=parsed();mutate(rows);if(rehash)rechain(rows);
 const p=path.join(temp,'negative.ndjson');fs.writeFileSync(p,rows.map(e=>JSON.stringify(e)).join('\n')+'\n');
 reject(name,run(path.join(__dirname,script),p),pattern);
}
function raw(name,bytes,pattern){const p=path.join(temp,'negative.ndjson');fs.writeFileSync(p,bytes);reject(name,run(path.join(__dirname,'audit-migration.cjs'),p),pattern);}
try{
 fs.mkdirSync(engine,{recursive:true});fs.mkdirSync(path.join(copy,'release-adr027'),{recursive:true});
 for(const n of ['migrate-baseline.mjs','verify-baseline.cjs'])fs.copyFileSync(path.join(__dirname,n),path.join(engine,n));
 restore();const control=run(path.join(engine,'migrate-baseline.mjs'));a.equal(control.status,0,control.stderr.toString());a.deepEqual(control.stdout,baseline);console.log('PASS control: isolated importer identical bytes');
 input('missing source',()=>fs.unlinkSync(path.join(copy,names[0])),/Baseline verification failed.*catalog500\.json/);
 input('CSV byte tamper',()=>fs.appendFileSync(path.join(copy,names[1]),'\n'),/Baseline verification failed.*SHA-256 mismatch/);
 input('duplicate word ID',()=>edit(names[0],j=>{j.existingEntries[1].id=j.existingEntries[0].id;}),/Baseline verification failed.*duplicate ID/);
 input('broken sense parent',()=>edit(names[0],j=>{j.existingEntries[0].senses[0].id='v999999:s01';}),/Baseline verification failed.*invalid sense parent/);
 input('unauthorized permanent ID',()=>edit(names[0],j=>{j.newEntries[0].assignedWordId='v999999';}),/Baseline verification failed.*staging permanent ID/);
 input('queue parent changed',()=>edit(names[4],j=>{j.slots[0].wordId='v999999';}),/Baseline verification failed.*Git blob mismatch/);
 input('evidence source changed',()=>fs.appendFileSync(path.join(copy,names[5]),'\n'),/Baseline verification failed.*Git blob mismatch/);
 input('source outside isolated root',()=>{const p=path.join(copy,names[0]);fs.unlinkSync(p);fs.symlinkSync(path.join(src,names[0]),p);},/Source outside baseline/);
 raw('truncated output',baseline.subarray(0,baseline.length-1),/Missing final newline/);
 raw('invalid UTF-8',Buffer.concat([Buffer.from([0xff]),baseline]),/encoded data|UTF-8/i);
 raw('invalid JSON',Buffer.from('not json\n'),/JSON|Unexpected token/i);
 output('payload tamper without rehash',r=>{word(r).payload.original.headword='tampered';},/event digest/);
 output('broken parent chain',r=>{r[1].parent=null;},/broken event chain/);
 output('duplicate event key with valid hashes',r=>{const e=r.find(x=>x.type==='word-import');r.splice(r.indexOf(e)+1,0,structuredClone(e));},/duplicate or invalid event key/,'audit-migration.cjs',true);
 output('missing slot with valid hashes',r=>r.splice(r.indexOf(slot(r)),1),/Mismatch: event type counts/,'audit-migration.cjs',true);
 output('word field lost with valid hashes',r=>{delete word(r).payload.original.ipa;},/Mismatch: word /,'audit-migration.cjs',true);
 output('slot source reference changed with valid hashes',r=>{slot(r).payload.source.queue='missing.json';},/Mismatch: slot /,'audit-migration.cjs',true);
 output('release promotion with valid hashes',r=>{r.at(-1).payload.releaseStatus='READY';},/Mismatch: checkpoint/,'audit-migration.cjs',true);
 output('manifest pin changed with valid hashes',r=>{manifest(r).payload.sourcePins[0].blob='0'.repeat(40);},/Mismatch: manifest/,'audit-migration.cjs',true);
 output('CSV projected field changed',r=>{snapshot(r,names[0]).payload.original.existingEntries[0].headword='tampered';},/catalog500\.csv row 1/,'audit-csv.cjs');
 output('historical path traversal',r=>{manifest(r).payload.sourcePins[0].name='../catalog500.json';},/unsafe path/,'audit-history.cjs');
 output('historical blob mismatch',r=>{manifest(r).payload.sourcePins[0].blob='0'.repeat(40);},/frozen path pin/,'audit-history.cjs');
 output('historical link slot changed',r=>{const d=snapshot(r,names[2]).payload.original;d.rows.find(x=>x.link).link.senses=['missing:s01'];},/link slot set/,'audit-history.cjs');
 restore();const final=run(path.join(engine,'migrate-baseline.mjs'));a.equal(final.status,0);a.deepEqual(final.stdout,baseline);
 console.log(JSON.stringify({status:'PASS',negativeCases:result.length,controls:2,inputOutputHash:hash(baseline),scope:'Pinned-source input rejection and independent output/CSV/history audit rejection; rehashed semantic mutations; no writes to originals or production; no transaction interruption or rights/lexical certification'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
