'use strict';
// B2: validate canonical synthetic HOLD proposals against pinned B1 genesis; never apply.
const fs=require('node:fs');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const DIRECT='release-adr027/qc-direct-v0521.json';
const digest=v=>hash(canonical(v));
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
const object=(v,keys,label)=>check(v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|'),label+' keys');
const str=(v,max=1000)=>typeof v==='string'&&v.length>0&&v.length<=max&&v.trim()===v&&!/[\u0000-\u001f\u007f]/u.test(v);
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const fields=new Set(['ipaUS','ipaVariants','pos','meaningKo','collocations','examples','grammar','translation']);
const wordFields=new Set(['ipaUS','ipaVariants']);
const pos=new Set(['noun','verb','adjective','adverb','preposition','pronoun','conjunction','interjection','determiner']);
function priorValue(w,s,f){
 const o=w.original,t=s.original;
 switch(f){
 case 'ipaUS':return o.ipa?.us??o.ipaUS??null;
 case 'ipaVariants':return o.ipa?.variants??null;
 case 'pos':case 'meaningKo':return t[f]??null;
 case 'collocations':return t.collocations??(t.collocation?[t.collocation]:null);
 case 'examples':return t.examples??(t.example?[t.example]:null);
 case 'grammar':return t.grammar??null;
 case 'translation':return (t.examples??(t.example?[t.example]:[])).map(x=>x.ko??null);
 default:throw new Error('field forbidden');
 }
}
function validateValue(f,v){
 if(f==='pos')check(pos.has(v),'POS value');
 else if(f==='ipaUS')check(str(v,200)&&/^\/[^/]+\/$/u.test(v),'IPA notation');
 else if(f==='ipaVariants'){
  check(Array.isArray(v)&&v.length<=10&&new Set(v).size===v.length,'variants value');
  for(const x of v)validateValue('ipaUS',x);
 }else if(f==='meaningKo')check(str(v,500)&&/[가-힣]/u.test(v),'Korean meaning');
 else if(f==='collocations'||f==='examples'){
  check(Array.isArray(v)&&v.length>=1&&v.length<=10,'pair list');
  for(const x of v){object(x,['en','ko'],'pair');check(str(x.en)&&str(x.ko)&&/[가-힣]/u.test(x.ko),'pair text');}
  check(new Set(v.map(canonical)).size===v.length,'duplicate pair');
 }else throw new Error('finding-only field');
}
function evidenceRecord(snapshot,wordId,slotId,ref){
 object(ref,['snapshot','blob','version','rowIndex','sourceIndex','locator','recordSha256','rights'],'evidence');
 check(ref.snapshot===DIRECT&&ref.blob===snapshot.blob&&ref.version===snapshot.original.version,'source pin');
 check(Number.isSafeInteger(ref.rowIndex)&&ref.rowIndex>=0&&Number.isSafeInteger(ref.sourceIndex)&&ref.sourceIndex>=0,'source index');
 const row=snapshot.original.evidence[ref.rowIndex];
 check(row&&row.id===wordId&&row.senses.some(x=>x.senseId===slotId),'evidence target');
 const source=row.sources[ref.sourceIndex];
 check(source&&source.access==='body'&&str(source.publisher)&&str(source.url)&&str(source.locator)&&str(source.accessed),'direct evidence');
 check(source.rights==='reference only; no source sentences or audio reproduced'&&ref.rights==='REFERENCE_ONLY_PENDING','source rights');
 check(ref.locator===source.locator&&hex(ref.recordSha256)&&ref.recordSha256===digest(source),'source locator or digest');
 return source;
}
function validate(genesisBytes,inputBytes){
 // Only trusted genesis bytes supply target and evidence state.
 const {state,checkpoint}=replay(genesisBytes);
 check(Buffer.isBuffer(inputBytes)&&inputBytes.length>0&&inputBytes.length<=1024*1024,'input size');
 let b;
 try{b=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inputBytes));}catch{throw new Error('invalid UTF-8 or JSON');}
 // Strict canonical wire format also rejects duplicate keys, BOM, alternate numbers and trailing text.
 check(inputBytes.equals(Buffer.from(canonical(b)+'\n')),'noncanonical input');
 object(b,['schemaVersion','batchId','parentCheckpointSha256','mode','status','actor','reviewer','changes'],'batch');
 check(b.schemaVersion===1&&b.mode==='SYNTHETIC_ONLY'&&b.status==='HOLD','batch scope');
 check(hex(b.parentCheckpointSha256)&&b.parentCheckpointSha256===digest(checkpoint),'stale parent');
 for(const [x,role] of [[b.actor,'AI_EDITOR'],[b.reviewer,'AI_REVIEWER']]){
  object(x,['id','role'],'actor');
  check(typeof x.id==='string'&&/^fixture-[a-z0-9-]{1,40}$/.test(x.id)&&x.role===role,'actor role');
 }
 check(b.actor.id!==b.reviewer.id,'same actor identity');
 const {batchId,...body}=b;
 check(batchId==='review-'+digest(body),'batch identity');
 check(Array.isArray(b.changes)&&b.changes.length>=1&&b.changes.length<=100,'change count');
 const words=new Map(state.words.map(x=>[x.key,x.payload])),slots=new Map(state.slots.map(x=>[x.key,x.payload]));
 const snapshot=state.sources.find(x=>x.key===DIRECT)?.payload;
 check(snapshot,'missing source snapshot');
 const seen=new Set();
 for(const c of b.changes){
  object(c,['wordId','slotId','field','kind','priorSha256','value','evidence','rights','status'],'change');
  check(typeof c.wordId==='string'&&typeof c.slotId==='string','target type');
  const w=words.get(c.wordId),s=slots.get(c.slotId);
  check(w&&s&&s.wordId===c.wordId,'unknown or mismatched target');
  check(fields.has(c.field),'field forbidden');
  const key=canonical([wordFields.has(c.field)?'word':'slot',wordFields.has(c.field)?c.wordId:c.slotId,c.field]);
  check(!seen.has(key),'duplicate or conflicting field');seen.add(key);
  check(c.status==='HOLD'&&c.rights==='ORIGINAL_FIXTURE_ONLY_PENDING','change scope or rights');
  check(hex(c.priorSha256)&&c.priorSha256===digest(priorValue(w,s,c.field)),'stale prior field');
  if(c.kind==='REPLACE_PROPOSAL')validateValue(c.field,c.value);
  else check(c.kind==='REVIEW_FINDING'&&str(c.value),'finding value');
  check(Array.isArray(c.evidence)&&c.evidence.length>=1&&c.evidence.length<=10,'evidence count');
  const refs=new Set();
  for(const ref of c.evidence){
   evidenceRecord(snapshot,c.wordId,c.slotId,ref);
   const k=canonical([ref.rowIndex,ref.sourceIndex]);check(!refs.has(k),'duplicate evidence');refs.add(k);
  }
 }
 // Successful syntax/provenance check is not a QC, rights or linguistic decision.
 return {schemaVersion:1,batchId,status:'VALID_HOLD_ONLY',changes:b.changes.length,parentCheckpointSha256:b.parentCheckpointSha256,linguisticCertification:false,applied:false,rightsCleared:false,humanReviewed:false,releaseReady:false,permanentIdAllocated:false};
}
module.exports={validate,priorValue,digest,DIRECT};
if(require.main===module){
 try{const out=validate(fs.readFileSync(process.argv[2]),fs.readFileSync(process.argv[3]));process.stdout.write(canonical(out)+'\n');}
 catch{console.error('B2 rejected input');process.exitCode=1;}
}
