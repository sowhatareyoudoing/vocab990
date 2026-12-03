'use strict';
// ADR-028 B1: replay ONLY the approved genesis ledger. No new writes or deltas.
// The state is a disposable materialized view, not a second authority.
const fs=require('node:fs'), a=require('node:assert/strict');
const {createHash}=require('node:crypto');
const GENESIS='5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a';
const BASE='31ef6c6563be2b7298d4454601081d5c1897c554';
const hash=x=>createHash('sha256').update(x).digest('hex');
function canonical(v){
 if(v===null||typeof v!=='object')return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
}
function replay(bytes){
 a.ok(Buffer.isBuffer(bytes),'expected ledger bytes');
 a.equal(hash(bytes),GENESIS,'unapproved genesis bytes');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 a.ok(text.endsWith('\n'),'missing newline');
 const events=text.slice(0,-1).split('\n').map(JSON.parse);
 const kinds=new Map([['import-manifest',1],['source-snapshot',4],['word-import',500],['slot-import',616],['proposal-import',25],['import-checkpoint',1]]);
 const maps=new Map([...kinds.keys()].map(k=>[k,new Map()]));
 let parent=null;
 for(const event of events){
  const {eventId,...body}=event;
  a.deepEqual(Object.keys(event).sort(),['batchId','eventId','key','parent','payload','schemaVersion','type']);
  a.equal(body.schemaVersion,1);a.equal(body.batchId,'adr028-baseline-'+BASE);
  a.equal(body.parent,parent);a.equal(eventId,hash(canonical(body)));
  a.ok(maps.has(body.type),'unsupported event type');
  const m=maps.get(body.type);a.ok(typeof body.key==='string'&&body.key.length&&!m.has(body.key),'invalid or duplicate key');
  m.set(body.key,body.payload);parent=eventId;
 }
 for(const [kind,n] of kinds)a.equal(maps.get(kind).size,n,kind);
 a.equal(events.length,1147);a.equal(events[0].type,'import-manifest');a.equal(events.at(-1).type,'import-checkpoint');
 const manifest=maps.get('import-manifest').get(BASE),checkpoint=maps.get('import-checkpoint').get('adr028-baseline-'+BASE);
 a.equal(manifest.sourceCommit,BASE);
 a.deepEqual(checkpoint,{words:500,slots:616,proposals:25,priorEventCount:1146,releaseStatus:'HOLD',linguisticCertification:false});
 const words=maps.get('word-import'),slots=maps.get('slot-import');
 for(const [key,p] of words){
  a.equal(key,p.kind==='existing'?p.original.id:p.original.temporaryId);
  a.ok(p.kind==='existing'||p.kind==='staging');
  a.equal(p.disposition.releaseReady,false);
  a.equal(p.disposition.permanentIdAllocated,false);
  if(p.kind==='staging'){a.equal(p.original.assignedWordId,null);a.equal(p.original.assignedSenseId,null);}
 }
 for(const [key,p] of slots){
  a.ok(words.has(p.wordId),'orphan slot');a.equal(p.disposition.id,key);a.equal(p.queue.senseId,key);a.equal(p.queue.wordId,p.wordId);
 }
 const sorted=kind=>[...maps.get(kind)].sort(([x],[y])=>x<y?-1:x>y?1:0).map(([key,payload])=>({key,payload}));
 const state={schemaVersion:1,sourceCommit:BASE,genesisSha256:GENESIS,manifest,sources:sorted('source-snapshot'),words:sorted('word-import'),slots:sorted('slot-import'),proposals:sorted('proposal-import'),checkpoint};
 const stateSha256=hash(canonical(state));
 return {state,checkpoint:{schemaVersion:1,genesisSha256:GENESIS,headEventId:parent,eventCount:events.length,stateSha256,releaseStatus:'HOLD'}};
}
module.exports={replay,canonical,hash,GENESIS};
if(require.main===module){
 try{const r=replay(fs.readFileSync(process.argv[2]));process.stdout.write(canonical(r)+'\n');}
 catch(e){console.error(e.message);process.exitCode=1;}
}
