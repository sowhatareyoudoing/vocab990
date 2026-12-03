'use strict';
// B4: local, read-only packet projection and synthetic response shape validation.
const fs=require('node:fs'),a=require('node:assert/strict');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const {build}=require('./build-risk-queue.cjs');
const {validate,priorValue,digest,DIRECT}=require('./validate-review-delta.cjs');
const wire=v=>Buffer.from(canonical(v)+'\n');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const select=(o,keys)=>Object.fromEntries(keys.filter(k=>o&&Object.hasOwn(o,k)).map(k=>[k,o[k]]));
const metaKeys=['name','publisher','url','sourceVersion','version','locator','scope','kind','level','status','access','accessStatus','accessed','rights','role','documentGroup','visualCheck','localPackageVersion'];
const meta=o=>({...select(o,metaKeys),rights:o?.rights??null,recordSha256:digest(o)});
const metadata=(o,keys)=>Object.fromEntries(keys.filter(k=>Array.isArray(o?.[k])).map(k=>[k,o[k].map(meta)]));
const fieldRules={
 pos:'Exact sense/POS, countability/transitivity and syntactic function; no inference from headword alone.',
 meaningKo:'Original Korean gloss; exact sense boundary, general versus workplace sense, overlap or conflict HOLD.',
 ipaUS:'US notation, stress, POS-specific forms; distinguish written versus audio verification.',
 ipaVariants:'Verify variants and lineage; CMU-derived duplicates not independent sources; no fabricated IPA.',
 collocations:'Natural sense-specific usage, grammar and exact context; original en/ko pair.',
 examples:'Original en/ko learning example, natural usage and no copied source sentences.',
 translation:'Check accuracy/natural Korean correspondence; finding-only in B2.',
 grammar:'Countability, transitivity, complements and patterns; finding-only in B2.'
};
const requirements={fieldRules,high:'Two direct lexical references, independent lineage assessed and exact actual context; verify POS/stress and specialist sense.',
 other:'At least direct primary dictionary plus independent lexical cross-check; exact sense/context and all original learning fields.',
 all:'Separate editorial and reviewer passes, rights per use scope, independent human and release approval remain pending. Missing/conflicting evidence stays HOLD. No invented sources, grades, exam metrics or copied source passages.'};
const responseContract={format:'B4 wrapper v1',keys:['schemaVersion','packetId','holds','delta'],holds:'Exactly one per packet slot: {slotId,status:"HOLD",code:"NOT_RUN"|"EVIDENCE_PENDING"|"CONFLICT_PENDING"|"RIGHTS_PENDING"|"REVIEW_PENDING"}. No unsupported factual assertion.',
 delta:'null or exact B2 v1 envelope (no extra packet keys); SYNTHETIC_ONLY/HOLD, fixture actors, canonical review- hash, 1–100 changes. Use supplied priorSha256 and B2 evidenceRefs only. No evidence => no delta for that slot. No actual review or application.',
 b2EnvelopeKeys:['schemaVersion','batchId','parentCheckpointSha256','mode','status','actor','reviewer','changes'],
 b2ChangeKeys:['wordId','slotId','field','kind','priorSha256','value','evidence','rights','status'],
 replaceFields:['pos','meaningKo','ipaUS','ipaVariants','collocations','examples'],findingOnlyFields:['grammar','translation'],
 actor:{role:'AI_EDITOR',id:'fixture-editor'},reviewer:{role:'AI_REVIEWER',id:'fixture-reviewer'},rights:'ORIGINAL_FIXTURE_ONLY_PENDING'};
function directFor(snapshot,wordId,slotId){
 const records=[],refs=[];
 snapshot.original.evidence.forEach((r,rowIndex)=>{
  if(r.id!==wordId)return;
  const s=r.senses.find(x=>x.senseId===slotId);if(!s)return;
  const sources=r.sources.map((x,sourceIndex)=>{
   const m=meta(x);
   if(x.access==='body'&&['publisher','url','locator','accessed'].every(k=>typeof x[k]==='string'&&x[k].trim()===x[k]&&x[k].length>0&&x[k].length<=1000&&!/[\u0000-\u001f\u007f]/u.test(x[k]))&&x.rights==='reference only; no source sentences or audio reproduced'){
    refs.push({snapshot:DIRECT,blob:snapshot.blob,version:snapshot.original.version,rowIndex,sourceIndex,locator:x.locator,recordSha256:digest(x),rights:'REFERENCE_ONLY_PENDING'});
   }
   return m;
  });
  records.push({snapshot:DIRECT,blob:snapshot.blob,version:snapshot.original.version,rowIndex,sources,context:s.context?meta(s.context):null,ipa:r.ipa??null,ipaStatus:r.ipaStatus??null,rightsCleared:r.rightsCleared??null,review:select(s,['editorNote','reviewerNote','patchProposal','applied','disposition','humanReviewed','releaseReady','aiQCPassProposed'])});
 });
 return {records,refs};
}
function prepare(genesis,size=8){
 check(Number.isSafeInteger(size)&&size>=5&&size<=10,'packet size must be integer 5–10');
 const {state,checkpoint}=replay(genesis),risk=build(genesis);
 const parentCheckpointSha256=digest(checkpoint),riskQueueSha256=hash(wire(risk));
 a.equal(risk.parentCheckpointSha256,parentCheckpointSha256);
 const wm=new Map(state.words.map(x=>[x.key,x.payload])),sm=new Map(state.slots.map(x=>[x.key,x.payload])),pm=new Map(state.proposals.map(x=>[x.key,x.payload]));
 const wr=new Map(risk.words.map(x=>[x.wordId,x])),sr=new Map(risk.queue.map(x=>[x.slotId,x]));
 const snapshot=state.sources.find(x=>x.key===DIRECT).payload;
 const order=[...new Set(risk.queue.map(x=>x.wordId))];
 const groups=Math.ceil(order.length/size),base=Math.floor(order.length/groups),extra=order.length%groups;
 const packets=[];let offset=0;
 for(let i=0;i<groups;i++){
  const n=base+(i<extra?1:0),ids=order.slice(offset,offset+n);offset+=n;
  check(n>=5&&n<=size,'packet partition');
  const words=ids.map(wordId=>{
   const w=wm.get(wordId),o=w.original,r=wr.get(wordId);
   const {senses,...wordDisposition}=w.disposition;
   const slots=r.slotIds.map(slotId=>{
    const s=sm.get(slotId),q=sr.get(slotId),t=s.original,d=directFor(snapshot,wordId,slotId);
    const fields=Object.fromEntries(Object.keys(fieldRules).map(f=>{const value=priorValue(w,s,f);return [f,{value,priorSha256:digest(value),missing:value===null||(Array.isArray(value)&&value.length===0)}]}));
    return {slotId,fields,riskTier:q.riskTier,riskReasons:q.reasons,originalQueue:q.originalQueue,originalDisposition:q.originalDisposition,originalPayloadSha256:q.originalPayloadSha256,originalRights:t.rights??null,originalEvidence:{...metadata(t,['sources','previousSources','evidence','evidenceHistory']),toeic:metadata(t.toeic,['currentEvidence']),toeicGrade:t.toeic?.grade??null},directHistoricalRecords:d.records,b2EvidenceRefs:d.refs,deltaEligibility:d.refs.length?'SYNTHETIC_ONLY':'HOLD_NO_B2_EVIDENCE',status:'HOLD'};
   });
   const proposals=r.proposalIds.map(id=>{
    const p=pm.get(id),t=p.original;
    return {proposalId:id,originalPayloadSha256:digest(p),originalDisposition:p.disposition,originalFields:select(t,['headword','existingWordId','existingSenseIds','action','assignedSenseId','pos','meaningKo','ipaUS','ipaStatus','collocation','example','pattern','grade','qc','priority','trueToeicFrequency','ngslRank','tslRank']),originalEvidence:metadata(t,['evidence','evidenceHistory']),originalRights:t.rights??null,status:'HOLD'};
   });
   return {wordId,headword:o.headword,kind:w.kind,riskTier:r.riskTier,riskReasons:r.reasons,originalPayloadSha256:r.originalPayloadSha256,originalDisposition:wordDisposition,originalRights:o.rights??null,originalWordReview:select(o,['qc','sourceStatus','pronunciationStatus','usageRelation','grade','assignedWordId','assignedSenseId','humanReviewed']),ipaMetadata:select(o.ipa,['notation','variantReview','previous']),cmuMetadata:o.ipa?.cmu?meta(o.ipa.cmu):null,historicalLink:wordDisposition.link??null,slots,proposals,status:'HOLD'};
  });
  const body={schemaVersion:1,packetVersion:'b4-review-packet-v1',parentCheckpointSha256,riskQueueSha256,requestedSize:size,index:i,totalPackets:groups,status:'HOLD',rightsScope:'INTERNAL_REFERENCE_ONLY_PENDING',linguisticCertification:false,sourcePins:state.manifest.sourcePins,requirements,responseContract,words};
  packets.push({packetId:'packet-'+digest(body),...body});
 }
 a.equal(offset,order.length);
 const entries=packets.map(p=>({packetId:p.packetId,index:p.index,wordIds:p.words.map(w=>w.wordId),slotIds:p.words.flatMap(w=>w.slots.map(s=>s.slotId)),proposalIds:p.words.flatMap(w=>w.proposals.map(x=>x.proposalId)),bytes:wire(p).length,sha256:hash(wire(p))}));
 for(const [k,count] of [['wordIds',500],['slotIds',616],['proposalIds',25]]){
  const ids=entries.flatMap(x=>x[k]);a.equal(ids.length,count);a.equal(new Set(ids).size,count);
 }
 const sizes=entries.map(x=>x.bytes),eligible=packets.flatMap(p=>p.words.flatMap(w=>w.slots)).filter(s=>s.b2EvidenceRefs.length).length;
 const metrics={packetCount:packets.length,words:500,slots:616,proposals:25,minWords:Math.min(...entries.map(x=>x.wordIds.length)),maxWords:Math.max(...entries.map(x=>x.wordIds.length)),minPacketBytes:Math.min(...sizes),maxPacketBytes:Math.max(...sizes),totalPacketBytes:sizes.reduce((a,b)=>a+b,0),b2EligibleSlots:eligible,b2NoEvidenceSlots:616-eligible};
 const manifest={schemaVersion:1,packetVersion:'b4-review-packet-v1',parentCheckpointSha256,riskQueueSha256,requestedSize:size,status:'HOLD',entries,metrics};
 return {manifest,packets};
}
function parseWire(bytes,label,max){
 check(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=max,label+' size');
 let v;try{v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw Error(label+' invalid JSON or UTF-8');}
 check(wire(v).equals(bytes),label+' noncanonical');
 return v;
}
function verifyPacket(genesis,bytes){
 const p=parseWire(bytes,'packet',1024*1024);
 const expected=prepare(genesis,p.requestedSize);
 check(p.parentCheckpointSha256===expected.manifest.parentCheckpointSha256,'stale checkpoint');
 check(p.riskQueueSha256===expected.manifest.riskQueueSha256,'stale risk queue');
 check(Number.isSafeInteger(p.index)&&p.index>=0&&p.index<expected.packets.length,'packet index');
 check(wire(expected.packets[p.index]).equals(bytes),'packet mismatch/tamper');
 return p;
}
function verifySet(genesis,bytes){
 const v=parseWire(bytes,'packet set',32*1024*1024);
 const expected=prepare(genesis,v.manifest?.requestedSize);
 check(v.manifest?.parentCheckpointSha256===expected.manifest.parentCheckpointSha256,'stale checkpoint');
 check(v.manifest?.riskQueueSha256===expected.manifest.riskQueueSha256,'stale risk queue');
 check(wire(expected).equals(bytes),'packet set mismatch/duplicate/omission/tamper');
 return expected.manifest.metrics;
}
function template(p){
 return {schemaVersion:1,packetId:p.packetId,holds:p.words.flatMap(w=>w.slots.map(s=>({slotId:s.slotId,status:'HOLD',code:'NOT_RUN'}))),delta:null};
}
function verifyResponse(genesis,packetBytes,responseBytes){
 const p=verifyPacket(genesis,packetBytes),r=parseWire(responseBytes,'response',1024*1024);
 const keys=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort(cmp).join('|')===ks.slice().sort(cmp).join('|');
 check(keys(r,['schemaVersion','packetId','holds','delta'])&&r.schemaVersion===1&&r.packetId===p.packetId,'response envelope');
 const slots=new Map(p.words.flatMap(w=>w.slots.map(s=>[s.slotId,{wordId:w.wordId,slot:s}])));
 check(Array.isArray(r.holds)&&r.holds.length===slots.size,'response slot coverage');
 const seen=new Set(),codes=new Set(['NOT_RUN','EVIDENCE_PENDING','CONFLICT_PENDING','RIGHTS_PENDING','REVIEW_PENDING']);
 for(const h of r.holds){check(keys(h,['slotId','status','code'])&&slots.has(h.slotId)&&!seen.has(h.slotId)&&h.status==='HOLD'&&codes.has(h.code),'response HOLD row');seen.add(h.slotId);}
 let result=null;
 if(r.delta!==null){
  result=validate(genesis,wire(r.delta));
  for(const c of r.delta.changes){
   const t=slots.get(c.slotId);check(t&&t.wordId===c.wordId,'out-of-packet delta');
   check(c.evidence.every(ref=>t.slot.b2EvidenceRefs.some(x=>canonical(x)===canonical(ref))),'non-packet evidence');
  }
 }
 return {status:'VALID_HOLD_ONLY',packetId:p.packetId,holds:seen.size,syntheticDelta:result,applied:false,linguisticCertification:false};
}
module.exports={prepare,verifyPacket,verifySet,template,verifyResponse,wire};
if(require.main===module){
 try{
  const [file,mode='manifest',size='8',index='0']=process.argv.slice(2),g=fs.readFileSync(file);let out;
  if(mode==='verify-packet')out={packetId:verifyPacket(g,fs.readFileSync(size)).packetId,status:'VALID_HOLD_ONLY'};
  else if(mode==='verify-set')out=verifySet(g,fs.readFileSync(size));
  else if(mode==='verify-response')out=verifyResponse(g,fs.readFileSync(size),fs.readFileSync(index));
  else{const p=prepare(g,Number(size));if(mode==='manifest')out=p.manifest;else if(mode==='all')out=p;else{check(['packet','template'].includes(mode),'unknown mode');const i=Number(index);check(Number.isSafeInteger(i)&&i>=0&&i<p.packets.length,'packet index');out=mode==='packet'?p.packets[i]:template(p.packets[i]);}}
  process.stdout.write(wire(out));
 }catch{console.error('B4 rejected input');process.exitCode=1;}
}
