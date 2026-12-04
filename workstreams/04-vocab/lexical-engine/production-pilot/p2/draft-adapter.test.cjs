'use strict';
// Actual P1 execution and narrowly targeted mutations in memory only.
const a=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{performance}=require('node:perf_hooks');
const {readInputs,validate,verifyPin,verifyResult,PINS}=require('./draft-adapter.cjs');
const {canonical,hash}=require('../../replay-genesis.cjs');
const {wire}=require('../../build-review-packets.cjs');
const adapter=require('node:path').join(__dirname,'draft-adapter.cjs');
const {data,bytes}=readInputs();
const tests=[];
function check(name,fn){try{fn();tests.push({name,status:'PASS'});}catch(e){tests.push({name,status:'FAIL',code:e.code??e.message});}}
function reject(name,edit,code){check(name,()=>{const x=structuredClone(data);edit(x);a.throws(()=>validate(x),e=>e.message===code);});}
const row=x=>x.draft.arms.OLD[0],find=x=>x.review.review.findings.OLD[0];
reject('wrong slot ID',x=>row(x).slotId='invalid:slot','DRAFT_SLOT');
reject('duplicate slot',x=>x.draft.arms.OLD[1]=structuredClone(row(x)),'DRAFT_SLOT');
reject('missing slot',x=>x.draft.arms.NEW.pop(),'DRAFT_SLOT');
reject('extra slot',x=>x.draft.arms.NEW.push(structuredClone(row(x))),'DRAFT_SLOT');
reject('wrong word ID',x=>row(x).wordId='invalid','IDENTITY_POS_GRADE');
reject('POS change',x=>row(x).pos='verb','IDENTITY_POS_GRADE');
reject('grade promotion',x=>row(x).priorGrade='W2','IDENTITY_POS_GRADE');
reject('missing draft provenance',x=>delete row(x).draftOrigin,'DRAFT_ROW_KEYS');
reject('unapproved source transcription',x=>row(x).ipaOrigin='SOURCE_TRANSCRIPTION','DRAFT_PROVENANCE');
reject('bad IPA shape',x=>row(x).ipaUS='not slash wrapped','DRAFT_FIELDS');
reject('invalid example pair',x=>row(x).examples[0].ko='different','EXAMPLE_TRANSLATION');
reject('extra draft field',x=>row(x).release='approved','DRAFT_ROW_KEYS');
reject('rights promotion',x=>x.review.sourceUse.otherPermissions.sourceBodyAIInput='APPROVED','SOURCE_RIGHTS');
reject('source permission promotion',x=>x.review.sourceUse.rows[0].slots[0].actualUseApproved=true,'SOURCE_PROVENANCE');
reject('field rights promotion',x=>find(x).fields[0].rights='APPROVED','FINDING_RIGHTS');
reject('release promotion',x=>row(x).releaseReady=true,'DRAFT_PROMOTION');
reject('human review claim',x=>row(x).humanReviewed=true,'DRAFT_PROMOTION');
reject('review independence claim',x=>find(x).independentReviewer=true,'REVIEW_PROMOTION');
reject('non HOLD review',x=>find(x).status='PASS','REVIEW_PROMOTION');
reject('duplicate field',x=>find(x).fields[1]=structuredClone(find(x).fields[0]),'FIELD_COVERAGE');
reject('missing field',x=>find(x).fields.pop(),'FIELD_COVERAGE');
reject('extra finding key',x=>find(x).fields[0].sourceBody='not allowed','FINDING_KEYS');
reject('stale draft lineage',x=>x.review.draftBlob='bad','LINEAGE');
reject('C4 changed count',x=>x.c4.sample.pop(),'C4_SCOPE');
reject('invented exam metric',x=>row(x).actualExamMetrics.frequency=1,'EXAM_METRIC');
reject('formal phase promotion',x=>x.review.formal.formalD='PASS','FORMAL_PROMOTION');
check('wrong input bytes',()=>a.throws(()=>verifyPin(Buffer.concat([bytes.draft,Buffer.from(' ')]),PINS.draft.blob),e=>e.message==='INPUT_PIN'));
check('production write command blocked',()=>{const r=spawnSync(process.execPath,[adapter,'apply'],{encoding:null});a.equal(r.status,1);a.equal(r.stdout.length,0);a.match(r.stderr.toString(),/COMMAND_NOT_ALLOWED/);});
const t=performance.now();
const first=spawnSync(process.execPath,[adapter,'process'],{maxBuffer:2*1024*1024});
const firstWall=performance.now()-t;
check('actual CLI process',()=>{a.equal(first.status,0);a.ok(first.stdout.length>0);});
if(first.status!==0){console.log('P2_TEST_RESULT '+JSON.stringify(tests));process.exit(1);}
const output=JSON.parse(first.stdout),metrics=JSON.parse(first.stderr);
check('actual P1 coverage and summary',()=>{
 a.equal(output.packets.length,2);a.equal(output.queue.length,128);
 for(const arm of ['OLD','NEW']){const s=output.summary[arm];a.equal(s.slots,8);a.equal(s.fields,64);a.equal(s.hold,64);a.equal(s.populated,57);a.equal(s.nullFields,7);a.equal(s.examples,10);a.equal(s.collocations,16);a.equal(s.revisionSuggestions,arm==='OLD'?3:6);}
 a.equal(output.authoritativeWrites,0);a.equal(output.status,'HOLD');
});
check('checkpoint and packet hashes',()=>{
 const {checkpointSha256,...body}=output;a.equal(checkpointSha256,hash(wire(body)));
 for(const p of output.packets){const {packetId,...b}=p;a.equal(packetId,'p2-'+hash(wire(b)));}
 a.equal(hash(first.stdout),metrics.outputSha256);
});
check('tampered output rejected',()=>a.throws(()=>verifyResult(Buffer.concat([first.stdout,Buffer.from(' ')]),first.stdout),e=>e.message==='RESULT_MISMATCH'));
const v0=performance.now(),second=spawnSync(process.execPath,[adapter,'verify'],{input:first.stdout,maxBuffer:2*1024*1024}),verifyWall=performance.now()-v0;
check('fresh process deterministic verification',()=>{a.equal(second.status,0);a.deepEqual(JSON.parse(second.stdout),{sha256:metrics.outputSha256,status:'PASS_EXACT_RESULT'});a.equal(JSON.parse(second.stderr).outputSha256,metrics.outputSha256);});
check('source bytes unchanged after run',()=>{const r=readInputs();for(const k of Object.keys(bytes))a.ok(bytes[k].equals(r.bytes[k]));});
const manual=[['OLD','v000031:s01','translation'],['OLD','c500-b01-009:g','collocations'],['OLD','c500-b01-009:g','translation'],['NEW','v000031:s01','translation'],['NEW','c500-b01-009:g','collocations'],['NEW','c500-b01-009:g','examples'],['NEW','c500-b01-009:g','translation'],['NEW','c500-b03-078:t','examples'],['NEW','c500-b03-078:t','translation']];
// Manual list transcribed from P1 findings in the authoring conversation, not a timed human baseline.
const projected=output.queue.filter(x=>x.reason==='REVISION_SUGGESTED').map(x=>[x.arm,x.slotId,x.field]);
check('manual revision-selection parity only',()=>a.deepEqual(manual.map(canonical).sort(),projected.map(canonical).sort()));
const results={tests,total:tests.length,passed:tests.filter(x=>x.status==='PASS').length,failed:tests.filter(x=>x.status==='FAIL').length,actualMetrics:metrics,processWallMs:firstWall,verificationWallMs:verifyWall,verificationMetrics:second.status===0?JSON.parse(second.stderr):null,manualComparator:{selectionRecords:manual.length,scope:'revision-target selection only; manual transcription from actual P1 findings before execution; no timed human/AI comparator',manualPayloadBytes:wire(manual).length,adapterEquivalentPayloadBytes:wire(projected).length,manualActiveMs:null,manualWallMs:null,manualSteps:null,manualToolCalls:null,automationFullRunMs:metrics.totalMs,parity:manual.map(canonical).sort().join('\n')===projected.map(canonical).sort().join('\n')}};
console.log('P2_TEST_RESULT '+JSON.stringify(results));
// Output only original project-authored drafts and approved non-expression metadata.
const raw=first.stdout.toString('utf8');
for(let i=0;i<raw.length;i+=6000)console.log('P2_OUTPUT_CHUNK '+JSON.stringify({index:i/6000,text:raw.slice(i,i+6000)}));
process.exitCode=results.failed?1:0;
