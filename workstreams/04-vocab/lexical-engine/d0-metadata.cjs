'use strict';
// D0 Request C: metadata-only read interface; no actual evidence admission or delta.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {canonical,hash,replay}=require('./replay-genesis.cjs'),{digest}=require('./validate-review-delta.cjs'),{build}=require('./build-risk-queue.cjs');
const ROOT=path.resolve(__dirname,'..'),MODE='D0_SYNTHETIC_METADATA_ONLY',ASOF='2026-12-03T00:00:00Z';
const PINS=Object.freeze({'lexical-engine/source-rights-registry-v1.json':'b540b72f6d2be0f181eb35bc025020c69e8550c9','lexical-engine/c3-evidence-link-map-v1.json':'df34d351ff0e8043439926adf1cadecba0f8ecd7','lexical-engine/c4-pilot-preregistration-v1.json':'b2f96f420a3a7f4c8f303a69249b93a79de35934'});
const names=Object.keys(PINS),ops=['acquisition','internalReview','derivativeData','appDistribution'],permissions=['ALLOW','RESTRICTED','DENY','UNKNOWN'],fields=['pos','meaningKo','ipaUS','ipaVariants','grammar','collocations','examples','translation','context'];
const check=(ok,msg)=>{if(!ok)throw Error(msg);},eq=(a,b)=>canonical(a)===canonical(b),wire=v=>Buffer.from(canonical(v)+'\n'),cmp=(a,b)=>a<b?-1:a>b?1:0;
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pin=(bytes,expected)=>{check(Buffer.isBuffer(bytes)&&blob(bytes)===expected,'STALE_PIN');return bytes;};
const parse=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
const readPin=(p,b)=>{check(typeof p==='string'&&!path.isAbsolute(p)&&!p.split('/').includes('..'),'UNSAFE_PIN_PATH');const f=path.join(ROOT,p);check(fs.realpathSync(f)===f&&fs.lstatSync(f).isFile(),'UNSAFE_PIN_PATH');return pin(fs.readFileSync(f),b);};
const keys=(v,k)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&eq(Object.keys(v).sort(),k.slice().sort()),'SCHEMA_FIELDS');
function index(rows,k){const m=new Map();for(const r of rows){const id=k(r);check(typeof id==='string'&&id.length&&!m.has(id),'DUPLICATE_ID');m.set(id,r);}return m;}
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
function load(g){
 const {state,checkpoint}=replay(g),risk=build(g),[registry,map,sample]=names.map(n=>parse(readPin(n,PINS[n])));
 check(registry.schemaVersion==='1.0.0'&&registry.registryType==='ADR028_SOURCE_RIGHTS_METADATA_ONLY'&&map.type==='ADR028_C3_READ_ONLY_EVIDENCE_LINK_PROJECTION'&&sample.type==='ADR028_C4_PREREGISTERED_SAMPLE','METADATA_SCHEMA');
 check(sample.registryBlob===PINS[names[0]]&&sample.genesisSha256===checkpoint.genesisSha256&&sample.evaluationStatus==='NOT_RUN','STALE_SAMPLE');
 for(const i of [...map.inputs,...sample.inputs])readPin(i.path,i.blob);
 const sources=index(registry.records,r=>r.sourceKey),slots=index(map.slots,r=>r.slotId),words=index(state.words,r=>r.key),originalSlots=index(state.slots,r=>r.key),riskSlots=index(risk.queue,r=>r.slotId),sampleWords=index(sample.sample,r=>r.wordId),targets=new Map();
 check(sources.size===163&&slots.size===616&&words.size===500&&sampleWords.size===30,'COUNT_MISMATCH');
 for(const r of sources.values()){
  check(r.effectiveStatus==='HOLD'&&ops.every(k=>permissions.includes(r.legalPermissions[k].status)&&r.projectApproval[k]==='NOT_APPROVED')&&['aiInput','thirdPartyTransfer'].every(k=>r.projectApproval[k]==='NOT_APPROVED'),'RIGHTS_REGISTRY_GATE');
  check(r.lineage&&r.lineage.upstream.every(k=>sources.has(k)),'LINEAGE_REFERENCE');
 }
 const classes={SYNTHETIC_ONLY:0,HISTORICAL_LINK_NOT_ADMITTED:0,NO_DIRECT_LINK:0};
 for(const s of slots.values()){
  const o=originalSlots.get(s.slotId);
  check(o&&words.has(s.wordId)&&o.payload.wordId===s.wordId&&o.payload.disposition.pos===s.pos&&o.payload.disposition.priorGrade===s.priorGrade,'SLOT_POS_MISMATCH');
  check(s.rightsStatus==='HOLD'&&!s.actualUseApproved&&!s.independentEvidenceVerified&&Object.hasOwn(classes,s.b2Class),'SLOT_GATE');
  classes[s.b2Class]++;
  for(const k of [...s.originalSourceCandidates,...(s.b2Snapshot?.refs??[])].flatMap(r=>r.candidateKeys))check(sources.has(k),'UNKNOWN_SOURCE');
 }
 check(eq(classes,{SYNTHETIC_ONLY:6,HISTORICAL_LINK_NOT_ADMITTED:167,NO_DIRECT_LINK:443}),'CLASS_COUNT');
 for(const w of sample.sample){
  const original=words.get(w.wordId);check(original&&original.payload.original.headword===w.headword&&w.status==='HOLD','WORD_ID_MISMATCH');
  const all=[...slots.values()].filter(s=>s.wordId===w.wordId).map(s=>s.slotId).sort(cmp);
  check(eq(all,w.slots.map(s=>s.slotId).sort(cmp)),'SIBLING_SLOT_MISMATCH');
  for(const s of w.slots){
   const o=slots.get(s.slotId);check(o&&s.pos===o.pos&&s.priorGrade===o.priorGrade&&s.b2Class===o.b2Class&&s.rightsStatus==='HOLD'&&s.reviewStatus==='NOT_RUN'&&!targets.has(s.slotId),'SAMPLE_SLOT_MISMATCH');
   check(s.sourceCandidateKeys.every(k=>sources.has(k)),'UNKNOWN_SOURCE');
   targets.set(s.slotId,freeze({wordId:w.wordId,slotId:s.slotId,pos:s.pos,priorGrade:s.priorGrade,b2Class:s.b2Class,stratum:w.stratum,cohort:w.cohort,highRisk:w.stratum!=='ORDINARY'||riskSlots.get(s.slotId).riskTier==='HIGH',priorPayloadSha256:digest(originalSlots.get(s.slotId).payload),priorWordSha256:digest(original.payload)}));
  }
 }
 check(targets.size===35,'SAMPLE_COUNT');
 const bindings=freeze({registryBlob:PINS[names[0]],mapBlob:PINS[names[1]],sampleBlob:PINS[names[2]],checkpointSha256:digest(checkpoint)});
 // Do not expose mutable registry Maps to callers.
 const resolve=(q)=>{
  keys(q,['sourceKey','publisher','version','sourceSha256','hashScope','locator']);
  const r=sources.get(q.sourceKey),blockers=[];
  if(!r)return freeze({sourceKey:q.sourceKey,status:'HOLD',actualUseApproved:false,blockers:['UNKNOWN_SOURCE']});
  if(!r.version||q.version!==r.version)blockers.push('VERSION_UNVERIFIED');
  if(q.publisher!==r.publisher)blockers.push('PUBLISHER_MISMATCH');
  if(!r.sourceSha256||q.sourceSha256!==r.sourceSha256||!r.sourceHashScope||q.hashScope!==r.sourceHashScope)blockers.push('SOURCE_DIGEST_MISMATCH');
  if(!r.locator||q.locator!==r.locator)blockers.push('LOCATOR_MISMATCH');
  const legal=r.legalPermissions.internalReview.status;
  if(legal!=='ALLOW')blockers.push(legal==='DENY'?'RIGHTS_DENIED':legal==='UNKNOWN'?'RIGHTS_UNKNOWN':'RIGHTS_RESTRICTED');
  if(r.projectApproval.internalReview!=='APPROVED')blockers.push('APPROVAL_MISSING');
  if(r.projectApproval.aiInput!=='APPROVED'||r.projectApproval.thirdPartyTransfer!=='APPROVED')blockers.push('AI_TRANSFER_BLOCKED');
  if(r.lineage.independence==='UNKNOWN')blockers.push('INDEPENDENCE_UNKNOWN');
  // A registry dataset-level locator/hash is NOT document-level exact-sense evidence.
  blockers.push('EXACT_RECORD_UNVERIFIED','ACTUAL_USE_DISABLED');
  return freeze({sourceKey:r.sourceKey,version:r.version??null,sourceHashScope:r.sourceHashScope??null,lineageGroup:r.lineage.group,legalStatus:legal,status:'HOLD',actualUseApproved:false,blockers});
 };
 const target=id=>targets.get(id);
 const packets=()=>{
  const items=sample.sample.map(w=>{
   const body={schemaVersion:1,mode:'D0_METADATA_ONLY',bindings,wordId:w.wordId,headword:w.headword,stratum:w.stratum,cohort:w.cohort,proposalIds:w.proposalIds,slots:w.slots.map(s=>{
    const o=slots.get(s.slotId);
    const candidateKeys=[...new Set([...s.sourceCandidateKeys,o.wordnet.sourceKey,o.cmudict.sourceKey])].sort(cmp);
    return {...targets.get(s.slotId),fields:[...fields],candidateKeys,wordnetPosCandidateCount:o.wordnet.exactPosCandidateCount,cmuHeadwordVariantCount:o.cmudict.headwordVariantCount,historicalLink:o.historicalLink,status:'HOLD',reviewStatus:'NOT_RUN',actualUseApproved:false,independentEvidenceVerified:false,blockers:['APPROVAL_MISSING','EXACT_RECORD_UNVERIFIED','EVIDENCE_INSUFFICIENT'],b2Unchanged:true};
   }),status:'HOLD',releaseReady:false,linguisticCertification:false};
   return {...body,packetId:'d0-packet-'+digest(body)};
  });
  return freeze({schemaVersion:1,mode:'D0_METADATA_ONLY',bindings,counts:{registry:163,words:500,slots:616,sampleWords:30,sampleSlots:35},status:'HOLD',packets:items});
 };
 return Object.freeze({bindings,resolve,target,packets});
}
// Fixture reference catalog and approval decisions generated internally, never supplied by a request.
// Synthetic metadata markers only, no lexical assertions, recordings, URLs or source passages.
const fixtureDefs=freeze([
 ['lex-a','LEXICAL_DIRECT','a','doc-a','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['lex-b','LEXICAL_DIRECT','b','doc-b','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['lex-mirror','LEXICAL_DIRECT','a','doc-a','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['lex-reprint','LEXICAL_DIRECT','z','doc-a','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['lex-upstream','LEXICAL_DIRECT','u','doc-u','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['context','CONTEXT','c','doc-c','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['pron-a','PRONUNCIATION','p','doc-p','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['pron-b','PRONUNCIATION','q','doc-q','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['unknown','LEXICAL_DIRECT','x','doc-x','UNKNOWN','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['denied','LEXICAL_DIRECT','x','doc-x','DENY','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['restricted','LEXICAL_DIRECT','x','doc-x','RESTRICTED','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['unapproved','LEXICAL_DIRECT','x','doc-x','ALLOW','NOT_APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['expired','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2026-12-03T00:00:00Z','KNOWN'],
 ['unknown-lineage','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','UNKNOWN'],
 ['snippet','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['ai-blocked','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['notice-unmet','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['region-unknown','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN'],
 ['conflicting','LEXICAL_DIRECT','x','doc-x','ALLOW','APPROVED','2027-01-01T00:00:00Z','KNOWN']
]);
function fixtureCatalog(t,field){
 return new Map(fixtureDefs.map(([k,role,group,doc,legal,approval,expires,lineage])=>{
  const sourceKey='fixture-meta-'+k;
  const metadata={sourceKey,publisher:'fixture-publisher-'+k,version:'fixture-version-1',sourceSha256:hash(Buffer.from('fixture metadata asset '+k)),hashScope:'SYNTHETIC_METADATA_MARKER',locator:'fixture-locator:'+t.slotId+':'+field,wordId:t.wordId,slotId:t.slotId,pos:t.pos,field,role,lineageGroup:'fixture-group-'+group,documentGroup:'fixture-document-'+doc,upstream:k==='lex-upstream'?['fixture-group-a']:[],independence:lineage,access:k==='snippet'?'FIXTURE_SNIPPET_MARKER':'FIXTURE_BODY_MARKER'};
  const decision={legal,approval,approvalRef:'fixture-approval-'+k,expires,operation:'internalReview',purpose:'METADATA_VALIDATION_ONLY',aiInput:k==='ai-blocked'?'NOT_APPROVED':'APPROVED',thirdPartyTransfer:'APPROVED',commercialUse:'NOT_APPLICABLE_FIXTURE',notice:k==='notice-unmet'?'UNMET':'SATISFIED_FIXTURE',region:k==='region-unknown'?'UNKNOWN':'FIXTURE_REGION',conflict:k==='conflicting'};
  const ref={...metadata,approvalRef:decision.approvalRef,recordSha256:digest({metadata,decision})};
  return [sourceKey,freeze({ref,decision})];
 }));
}
function fixtureRequest(ctx,slotId,field,labels){
 const t=ctx.target(slotId);check(t&&fields.includes(field),'UNKNOWN_TARGET_OR_FIELD');
 const catalog=fixtureCatalog(t,field),evidence=labels.map(k=>{const r=catalog.get('fixture-meta-'+k);check(r,'UNKNOWN_FIXTURE');return structuredClone(r.ref);});
 const b={schemaVersion:1,mode:MODE,bindings:ctx.bindings,wordId:t.wordId,slotId:t.slotId,pos:t.pos,field,priorPayloadSha256:t.priorPayloadSha256,priorWordSha256:t.priorWordSha256,status:'HOLD',evidence};
 return {...b,requestId:'d0-fixture-'+digest(b)};
}
function validate(ctx,bytes){
 check(Buffer.isBuffer(bytes)&&bytes.length<=256*1024,'INPUT_SIZE');const r=parse(bytes);check(wire(r).equals(bytes),'NONCANONICAL');
 keys(r,['schemaVersion','mode','bindings','wordId','slotId','pos','field','priorPayloadSha256','priorWordSha256','status','evidence','requestId']);
 const {requestId,...b}=r;check(requestId==='d0-fixture-'+digest(b),'REQUEST_DIGEST');
 check(r.schemaVersion===1&&r.mode===MODE&&r.status==='HOLD','SCOPE');
 check(eq(r.bindings,ctx.bindings),'STALE_CHECKPOINT');
 const t=ctx.target(r.slotId);check(t&&t.wordId===r.wordId&&t.pos===r.pos,'SLOT_POS_MISMATCH');check(fields.includes(r.field),'UNKNOWN_FIELD');
 check(t.priorPayloadSha256===r.priorPayloadSha256&&t.priorWordSha256===r.priorWordSha256,'STALE_PRIOR');
 check(Array.isArray(r.evidence)&&r.evidence.length<=16,'EVIDENCE_SIZE');
 const trusted=fixtureCatalog(t,r.field),seen=new Set(),accepted=[],blockers=new Set();
 for(const ref of r.evidence){
  const known=trusted.get(ref?.sourceKey);check(known,'UNKNOWN_SOURCE');keys(ref,Object.keys(known.ref));
  check(!seen.has(ref.sourceKey),'DUPLICATE_CONFLICT');seen.add(ref.sourceKey);
  check(eq(ref,known.ref),'EVIDENCE_METADATA_MISMATCH');
  const d=known.decision;let ok=true;const block=x=>{blockers.add(x);ok=false;};
  if(d.legal!=='ALLOW')block(d.legal==='UNKNOWN'?'RIGHTS_UNKNOWN':d.legal==='DENY'?'RIGHTS_DENIED':'RIGHTS_RESTRICTED');
  if(d.approval!=='APPROVED')block('APPROVAL_MISSING');
  if(Date.parse(d.expires)<=Date.parse(ASOF))block('APPROVAL_EXPIRED');
  if(d.aiInput!=='APPROVED'||d.thirdPartyTransfer!=='APPROVED')block('AI_TRANSFER_BLOCKED');
  if(d.notice!=='SATISFIED_FIXTURE')block('NOTICE_UNMET');
  if(d.region!=='FIXTURE_REGION')block('REGION_UNCLEARED');
  if(d.conflict)block('RIGHTS_CONFLICT');
  if(ref.independence!=='KNOWN')block('INDEPENDENCE_UNKNOWN');
  if(ref.access!=='FIXTURE_BODY_MARKER')block('BODY_NOT_OBSERVED');
  if(ok)accepted.push(ref);
 }
 // Shared upstream and original document identity block independence even across role labels.
 const groups=new Set(),docs=new Set();
 for(const r of accepted){
  const g=[r.lineageGroup,...r.upstream];
  if(g.some(x=>groups.has(x))||docs.has(r.documentGroup))blockers.add('SAME_LINEAGE');
  g.forEach(x=>groups.add(x));docs.add(r.documentGroup);
 }
 const roles=Object.fromEntries(['LEXICAL_DIRECT','CONTEXT','PRONUNCIATION'].map(role=>[role,accepted.filter(x=>x.role===role).length]));
 if(roles.LEXICAL_DIRECT<2||(t.highRisk&&roles.CONTEXT<1)||(['ipaUS','ipaVariants'].includes(r.field)&&roles.PRONUNCIATION<2)||(r.field==='context'&&roles.CONTEXT<1))blockers.add('EVIDENCE_INSUFFICIENT');
 return freeze({schemaVersion:1,mode:MODE,requestId,slotId:t.slotId,field:r.field,highRisk:t.highRisk,fixtureGate:!blockers.size?'FIXTURE_STRUCTURE_PASS':'BLOCKED',blockers:[...blockers].sort(cmp),status:'HOLD',actualUseApproved:false,independentEvidenceVerified:false,linguisticCertification:false,releaseReady:false,permanentIdAllocated:false,applied:false});
}
module.exports={load,validate,fixtureRequest,wire,pin,PINS};
if(require.main===module){try{
 const [g,mode,file]=process.argv.slice(2);check(['packets','resolve','validate-fixture'].includes(mode)&&process.argv.length===(mode==='packets'?4:5),'INTERNAL_METADATA_ONLY');
 const ctx=load(fs.readFileSync(g));let result;
 if(mode==='packets')result=ctx.packets();
 else {const bytes=fs.readFileSync(file);check(bytes.length<=256*1024,'INPUT_SIZE');result=mode==='resolve'?ctx.resolve(parse(bytes)):validate(ctx,bytes);}
 process.stdout.write(wire(result));
}catch(e){console.error('D0 rejected: '+e.message);process.exitCode=1;}}
