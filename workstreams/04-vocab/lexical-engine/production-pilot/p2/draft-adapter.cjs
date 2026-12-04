'use strict';
// ADR-028 P2: exact P1 inputs, draft-only stdout, no ledger or external I/O.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{performance}=require('node:perf_hooks');
const {canonical,hash}=require('../../replay-genesis.cjs');
const {wire}=require('../../build-review-packets.cjs');
const ROOT=path.resolve(__dirname,'..');
const PINS={
 draft:{file:path.join(ROOT,'p1-drafts-v1.json'),blob:'a263dc4afea01a52e5cf451258b4f311c8e37bf3'},
 review:{file:path.join(ROOT,'p1-review-comparison-v1.json'),blob:'a547e006fe87da4b30dd87ec494542742bb73a96'},
 c4:{file:path.join(ROOT,'..','c4-pilot-preregistration-v1.json'),blob:'b2f96f420a3a7f4c8f303a69249b93a79de35934'}
};
const F=['pos','meaningKo','ipaUS','ipaVariants','grammar','collocations','examples','translation'];
const SCOPE=['v000031:s01','c500-b02-036:t','c500-b01-009:g','c500-b01-009:t','c500-b01-014:g','c500-b01-014:t','c500-b03-078:t','c500-b03-002:t'];
const ARMS=['OLD','NEW'];
const DKEY='headword wordId slotId pos priorGrade targetMeaningBefore meaningKo ipaUS ipaVariants grammar collocations examples translation draftOrigin ipaOrigin variantCoverage status productionState humanReviewed actualUseApproved releaseReady reference actualExamMetrics';
const RKEY='slotId headword wordId priorGrade fields cmuCandidateResults humanReviewed reviewContext independentReviewer reference reviewStatus status';
const FKEY='field aiFinding rationale mechanicalCheck evidenceStatus formalLexicalQC rights fieldStatus';
const AIF=['NO_ISSUE_IDENTIFIED','PROVISIONAL_MECHANICAL_MATCH','UNCERTAIN','REVISION_SUGGESTED'];
const MECH=['PASS_FROZEN_POS_IDENTITY_ONLY','NOT_RUN','MATCH_HEADWORD_ENCODING','NOT_RUN_NULL_DRAFT','NO_EXACT_MATCH_UNDER_DECLARED_MAPPING'];
const EVID=['HOLD_NO_APPROVED_INDEPENDENT_FIELD_EVIDENCE','HOLD_CMU_ONLY_POS_AND_INDEPENDENCE_UNVERIFIED','HOLD_VARIANT_COVERAGE_AND_POS'];
const cmp=(a,b)=>a<b?-1:a>b?1:0;
function ok(x,code){if(!x)throw Error(code);}
function keys(x,k,code){ok(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort(cmp).join(' ')===k.split(' ').sort(cmp).join(' '),code);}
function text(x){return typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=4000&&!/[\u0000-\u001f\u007f]/u.test(x);}
function list(x,n,p){return Array.isArray(x)&&x.length===n&&x.every(p);}
function pair(x){keys(x,'en ko','PAIR_KEYS');return text(x.en)&&text(x.ko);}
function ipa(x){return text(x)&&/^\/[^/\r\n]+\/$/u.test(x);}
function nullMetrics(x){keys(x,'frequency rank coverage','METRICS_KEYS');ok(Object.values(x).every(v=>v===null),'EXAM_METRIC');}
function gitBlob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
function verifyPin(b,expected){ok(Buffer.isBuffer(b)&&b.length>0&&b.length<=2*1024*1024&&gitBlob(b)===expected,'INPUT_PIN');}
function readInputs(){
 const bytes={},data={};
 for(const [k,p] of Object.entries(PINS)){
  const b=fs.readFileSync(p.file);verifyPin(b,p.blob);bytes[k]=b;
  data[k]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
 }
 return {bytes,data};
}
function uniqueMap(rows,expected,code){
 ok(Array.isArray(rows)&&rows.length===expected.length,code);
 const m=new Map();for(const r of rows){ok(r&&expected.includes(r.slotId)&&!m.has(r.slotId),code);m.set(r.slotId,r);}
 return m;
}
function validate(data){
 const {draft:d,review:r,c4:c}=data;
 keys(d,'schemaVersion type approvalCommit approvalBlob baseCommit branch asOf operator status scope fieldOrder commonEvidenceScope process arms measurements independentHumanReviewed actualComparablePrioritySlots actualComparableFullSampleSlots','DRAFT_ENVELOPE');
 keys(r,'schemaVersion type asOf operator branch baseCommit draftCommit draftBlob decisionCommit status review sourceUse comparison formal proposal','REVIEW_ENVELOPE');
 ok(d.schemaVersion===1&&d.type==='P1_REAL_DRAFT_PROCESS_TRIAL'&&r.schemaVersion===1&&r.type==='P1_FIELD_FINDINGS_AND_PROCESS_COMPARISON','TYPE');
 ok(d.approvalCommit==='8922648db1579d1a5fbfb056435b078051f0128e'&&d.approvalBlob==='148226539f0ac502b1c84e66dde4d3f0e2727710'&&r.decisionCommit===d.approvalCommit&&d.baseCommit==='7e67e71f607f624bbbe502e66cf41e413e05ce8d'&&r.baseCommit===d.baseCommit&&d.branch==='feature/lexical-engine-adr028-production-pilot'&&r.branch===d.branch&&r.draftCommit==='ef8aa2f9718c83909a4145ecb10d4736f68cfe97'&&r.draftBlob===PINS.draft.blob,'LINEAGE');
 ok(d.scope.c4Blob===PINS.c4.blob&&d.scope.catalogBlob==='b1f3f5904f9655f8299f69a2f3e6c3f6f717267e'&&d.scope.headwords===6&&d.scope.slots===8&&d.scope.fullSampleHeadwords===30&&d.scope.fullSampleSlots===35&&d.scope.catalogHeadwords===500&&d.scope.catalogSlots===616&&canonical(d.fieldOrder)===canonical(F),'SCOPE');
 ok(d.status==='INCOMPLETE'&&r.status==='INCOMPLETE'&&d.independentHumanReviewed===false&&d.actualComparablePrioritySlots===0&&d.actualComparableFullSampleSlots===0,'PROMOTION');
 ok(c.type==='ADR028_C4_PREREGISTERED_SAMPLE'&&c.status==='FROZEN_BEFORE_EVALUATION'&&c.sample.length===30&&c.sample.reduce((n,w)=>n+w.slots.length,0)===35,'C4_SCOPE');
 const frozen=uniqueMap(c.sample.flatMap(w=>w.slots.map(s=>({...s,headword:w.headword,wordId:w.wordId}))).filter(s=>SCOPE.includes(s.slotId)),SCOPE,'C4_SLOT');
 ok(new Set([...frozen.values()].map(s=>s.wordId)).size===6&&[...frozen.values()].every(s=>s.rightsStatus==='HOLD'),'C4_HOLD');
 keys(r.sourceUse.otherPermissions,'actualLexicalUse sourceBodyAIInput thirdPartyTransfer derivativeAppDistribution','RIGHTS_KEYS');
 ok(r.sourceUse.otherPermissions.actualLexicalUse==='HOLD'&&Object.entries(r.sourceUse.otherPermissions).filter(([k])=>k!=='actualLexicalUse').every(([,v])=>v==='NOT_APPROVED'),'SOURCE_RIGHTS');
 ok(r.sourceUse.rows.length===6,'SOURCE_HEADS');
 const source=uniqueMap(r.sourceUse.rows.flatMap(w=>w.slots.map(s=>({...s,headword:w.headword,wordId:w.wordId}))),SCOPE,'SOURCE_SLOTS');
 for(const id of SCOPE){const x=source.get(id),f=frozen.get(id);ok(x.wordId===f.wordId&&x.headword===f.headword&&x.pos===f.pos&&x.priorGrade===f.priorGrade&&x.actualUseApproved===false&&x.rightsStatus==='HOLD'&&x.exactSenseLocator===null&&x.independence==='UNKNOWN'&&['STANDARD','ENHANCED'].includes(x.risk),'SOURCE_PROVENANCE');}
 ok(r.review.role==='AI_REVIEWER_SECOND_PASS_SAME_SESSION'&&r.review.independentHuman===false&&r.review.blinded===false&&r.review.independentReference===null,'REVIEW_PROVENANCE');
 const q=r.formal;ok(q.actualComparablePrioritySlots===0&&q.actualComparableFullSampleSlots===0&&q.referenceFrozen===false&&q.releaseReady===0&&q.requestBRemaining==='HOLD'&&q.requestC==='HOLD'&&q.formalD==='NOT_RUN'&&q.formalE==='NOT_RUN'&&q.FtoH==='UNAPPROVED'&&q.adoption==='HOLD','FORMAL_PROMOTION');nullMetrics(q.actualExamMetrics);
 keys(d.arms,'OLD NEW','ARM_KEYS');keys(r.review.findings,'OLD NEW','ARM_KEYS');
 const result={frozen,source,arms:{}};
 for(const arm of ARMS){
  const dm=uniqueMap(d.arms[arm],SCOPE,'DRAFT_SLOT'),rm=uniqueMap(r.review.findings[arm],SCOPE,'REVIEW_SLOT');
  for(const id of SCOPE){
   const f=frozen.get(id),x=dm.get(id),y=rm.get(id);
   keys(x,DKEY,'DRAFT_ROW_KEYS');keys(y,RKEY,'REVIEW_ROW_KEYS');
   ok(x.wordId===f.wordId&&x.headword===f.headword&&y.wordId===f.wordId&&y.headword===f.headword&&x.pos===f.pos&&x.priorGrade===f.priorGrade&&y.priorGrade===f.priorGrade,'IDENTITY_POS_GRADE');
   ok(x.draftOrigin==='AI_ORIGINAL_EDITORIAL_DRAFT'&&x.ipaOrigin==='AI_INDEPENDENTLY_AUTHORED_CANDIDATE_NOT_SOURCE_TRANSCRIPTION','DRAFT_PROVENANCE');
   ok(x.status==='HOLD'&&x.productionState==='DRAFT'&&x.variantCoverage==='HOLD'&&x.humanReviewed===false&&x.actualUseApproved===false&&x.releaseReady===false&&x.reference===null,'DRAFT_PROMOTION');nullMetrics(x.actualExamMetrics);
   ok(text(x.targetMeaningBefore)&&text(x.meaningKo)&&ipa(x.ipaUS)&&(x.ipaVariants===null||Array.isArray(x.ipaVariants)&&x.ipaVariants.length>0&&x.ipaVariants.length<=8&&x.ipaVariants.every(ipa)&&new Set([x.ipaUS,...x.ipaVariants]).size===1+x.ipaVariants.length)&&list(x.grammar,2,text)&&list(x.collocations,2,pair),'DRAFT_FIELDS');
   const n=id==='c500-b02-036:t'||id==='c500-b01-014:t'?2:1;
   ok(list(x.examples,n,pair)&&list(x.translation,n,text)&&x.examples.every((e,i)=>e.ko===x.translation[i]),'EXAMPLE_TRANSLATION');
   ok(y.humanReviewed===false&&y.independentReviewer===false&&y.reference===null&&y.reviewContext==='SAME_AI_SAME_CONVERSATION_SECOND_PASS'&&y.reviewStatus==='AI_FINDINGS_ONLY_HOLD'&&y.status==='HOLD','REVIEW_PROMOTION');
   ok(Array.isArray(y.fields)&&y.fields.length===F.length&&new Set(y.fields.map(z=>z.field)).size===F.length&&y.fields.every(z=>F.includes(z.field)),'FIELD_COVERAGE');
   for(const z of y.fields){keys(z,FKEY,'FINDING_KEYS');ok(AIF.includes(z.aiFinding)&&MECH.includes(z.mechanicalCheck)&&EVID.includes(z.evidenceStatus)&&text(z.rationale),'FINDING_SHAPE');ok(z.formalLexicalQC==='NOT_RUN'&&z.rights==='HOLD_ACTUAL_USE_NOT_ADMITTED'&&z.fieldStatus==='HOLD','FINDING_RIGHTS');}
   ok(list(y.cmuCandidateResults,1+(x.ipaVariants?.length??0),z=>{keys(z,'candidateOrdinal matchLines result','CMU_KEYS');return Number.isSafeInteger(z.candidateOrdinal)&&Array.isArray(z.matchLines)&&z.matchLines.every(i=>Number.isSafeInteger(i)&&i>0)&&z.result===(z.matchLines.length?'MATCH':'NO_EXACT_MATCH');})&&y.cmuCandidateResults.every((z,i)=>z.candidateOrdinal===i+1),'CMU_SHAPE');
  }
  result.arms[arm]={dm,rm};
 }
 for(const id of SCOPE)ok(result.arms.OLD.dm.get(id).targetMeaningBefore===result.arms.NEW.dm.get(id).targetMeaningBefore,'PAIR_SCOPE');
 return result;
}
function packetize(valid,pins){
 const packets=[],queue=[],summary={};
 for(const arm of ARMS){
  const {dm,rm}=valid.arms[arm],tot={slots:0,fields:0,populated:0,hold:0,nullFields:0,revisionSuggestions:0,uncertain:0,examples:0,collocations:0};
  const words=new Map();
  for(const id of SCOPE){
   const d=dm.get(id),r=rm.get(id),s=valid.source.get(id),fields=[];
   tot.slots++;tot.examples+=d.examples.length;tot.collocations+=d.collocations.length;
   for(const name of F){
    const f=r.fields.find(z=>z.field===name),value=d[name],priorSha256=hash(canonical(value)),reason=value===null?'NULL_DRAFT':f.aiFinding==='REVISION_SUGGESTED'?'REVISION_SUGGESTED':f.aiFinding==='UNCERTAIN'?'UNCERTAIN':'EVIDENCE_PENDING';
    fields.push({field:name,value,priorSha256,aiFinding:f.aiFinding,mechanicalCheck:f.mechanicalCheck,evidenceStatus:f.evidenceStatus,rights:f.rights,status:'HOLD'});
    tot.fields++;tot.hold++;tot.populated+=Number(value!==null);tot.nullFields+=Number(value===null);tot.revisionSuggestions+=Number(f.aiFinding==='REVISION_SUGGESTED');tot.uncertain+=Number(f.aiFinding==='UNCERTAIN');
    queue.push({arm,slotId:id,field:name,risk:s.risk,reason,priorSha256,status:'HOLD'});
   }
   if(!words.has(d.wordId))words.set(d.wordId,{headword:d.headword,wordId:d.wordId,slots:[]});
   words.get(d.wordId).slots.push({slotId:id,pos:d.pos,priorGrade:d.priorGrade,risk:s.risk,fields,status:'HOLD',actualUseApproved:false});
  }
  const body={type:'P2_DRAFT_ONLY_PACKET',schemaVersion:1,arm,inputs:pins,words:[...words.values()],status:'HOLD',actualUseApproved:false,humanReviewed:false,releaseReady:false};
  packets.push({packetId:'p2-'+hash(wire(body)),...body});summary[arm]=tot;
 }
 const reasonOrder={REVISION_SUGGESTED:0,NULL_DRAFT:1,UNCERTAIN:2,EVIDENCE_PENDING:3};
 queue.sort((a,b)=>reasonOrder[a.reason]-reasonOrder[b.reason]||Number(a.risk==='STANDARD')-Number(b.risk==='STANDARD')||cmp(a.arm,b.arm)||cmp(a.slotId,b.slotId)||cmp(a.field,b.field));
 const body={schemaVersion:1,type:'P2_ACTUAL_DRAFT_PROJECTION',inputs:pins,packets,summary,queue,status:'HOLD',formalLexicalQC:'NOT_RUN',actualUseApproved:false,releaseReady:false,authoritativeWrites:0};
 return {...body,checkpointSha256:hash(wire(body))};
}
function run(){
 const start=performance.now(),{bytes,data}=readInputs(),loaded=performance.now();
 const valid=validate(data),validated=performance.now();
 const pins=Object.fromEntries(Object.entries(bytes).map(([k,b])=>[k,{blob:gitBlob(b),sha256:hash(b),bytes:b.length}]));
 const out=packetize(valid,pins),serialized=wire(out),projected=performance.now();
 for(const [k,p] of Object.entries(PINS)){const b=fs.readFileSync(p.file);ok(b.equals(bytes[k]),'INPUT_CHANGED');}
 const end=performance.now(),inputBytes=Object.values(bytes).reduce((n,b)=>n+b.length,0);
 return {serialized,metrics:{node:process.version,readCalls:6,initialReadCalls:3,preservationReadCalls:3,inputBytes,localBytesRead:inputBytes*2,outputBytes:serialized.length,outputSha256:hash(serialized),readParseMs:loaded-start,validateMs:validated-loaded,projectSerializeMs:projected-validated,preservationMs:end-projected,totalMs:end-start,slotRecords:16,fieldRecords:128,packets:2,sourceWrites:0}};
}
function verifyResult(actual,expected){ok(Buffer.isBuffer(actual)&&actual.equals(expected),'RESULT_MISMATCH');}
if(require.main===module){
 try{
  const args=process.argv.slice(2);ok(args.length===1&&['process','verify'].includes(args[0]),'COMMAND_NOT_ALLOWED');
  const r=run();
  if(args[0]==='verify'){const b=fs.readFileSync(0);verifyResult(b,r.serialized);process.stdout.write(wire({status:'PASS_EXACT_RESULT',sha256:r.metrics.outputSha256}));}
  else process.stdout.write(r.serialized);
  process.stderr.write(JSON.stringify(r.metrics)+'\n');
 }catch(e){process.stderr.write('P2 rejected: '+(/^[A-Z_]+$/.test(e.message)?e.message:'INVALID_INPUT')+'\n');process.exitCode=1;}
}
module.exports={PINS,F,SCOPE,readInputs,verifyPin,validate,packetize,verifyResult,run};
