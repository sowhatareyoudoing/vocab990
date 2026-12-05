'use strict';
// Executed function, frozen inputs passed in as raw UTF-8 text; read-only, no dependencies.
module.exports = function pilot(raw,contract){
  const now=()=>Date.now(), utf8=s=>{let n=0;for(const ch of s){const c=ch.codePointAt(0);n+=c<128?1:c<2048?2:c<65536?3:4}return n};
  // Same recursive key-sorted JSON canonicalization as the frozen replay-genesis.cjs.
  function canonical(v){if(v===null||typeof v!=="object")return JSON.stringify(v);if(Array.isArray(v))return "["+v.map(canonical).join(",")+"]";return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}"}
  const equal=(a,b)=>canonical(a)===canonical(b), check=(v,m)=>{if(!v)throw Error(m)}, clone=x=>JSON.parse(JSON.stringify(x)), key=(a,s,f)=>[a,s,f].join("|"), sk=(a,s)=>[a,s].join("|"), stages={};
  const start=now(),d=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)])),inputBytes=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,utf8(v)])),sc=contract.scope;
  const expected=sc.cohorts.flatMap(a=>sc.ids.flatMap(s=>sc.fields.map(f=>key(a,s,f)))), expectedSet=new Set(expected);
  const counts={headwords:sc.headwords,slots:sc.ids.length,slotArmRecords:16,fields:128};
  check(expected.length===128&&expectedSet.size===128&&d.field.rows.length===16&&d.p2.packets.length===2&&d.p2.queue.length===128,"SCOPE");
  for(const [k,p] of Object.entries(contract.pins)){check(/^[0-9a-f]{40}$/.test(p.blob)&&inputBytes[k]===contract.amendment.identities[k].utf8Bytes,"INPUT_BYTE_COUNT_"+k)}
  for(const k of ["draft","review","c4"]){const h=d.p2.inputs[k],p=contract.pins[k];check(h.blob===p.blob&&h.sha256===p.historicalSha256&&/^[0-9a-f]{64}$/.test(h.sha256)&&h.bytes===p.historicalBytes&&h.bytes===inputBytes[k],"P2_INPUT_PIN_"+k)}
  check(d.revision.p2OutputSha256===contract.pins.p2.historicalSha256&&/^[0-9a-f]{64}$/.test(d.revision.p2OutputSha256),"P2_OUTPUT_CROSS_PIN");
  check(d.p2.status==="HOLD"&&d.p2.actualUseApproved===false&&d.p2.releaseReady===false&&d.p2.authoritativeWrites===0&&d.p2.formalLexicalQC==="NOT_RUN","P2_ENVELOPE");
  check(d.field.status==="INCOMPLETE"&&d.field.formal.actualComparableFullSampleSlots===0&&d.field.formal.formalD==="NOT_RUN"&&d.field.formal.formalE==="NOT_RUN"&&d.field.formal.adoption==="HOLD"&&d.field.formal.independentHumanReviewed===false,"FIELD_ENVELOPE");
  const snap=d.p2.checkpointSha256;
  check(d.field.pins.p2Output===contract.pins.p2.blob&&d.field.pins.draft===contract.pins.draft.blob&&d.field.pins.revision===contract.pins.revision.blob&&d.field.pins.registry===contract.pins.registry.blob&&d.field.pins.checkpoint===snap&&d.revision.checkpointSha256===snap&&d.revision.p2OutputBlob===contract.pins.p2.blob&&d.revision.p1DraftBlob===contract.pins.draft.blob&&d.revision.p1ReviewBlob===contract.pins.review.blob,"CROSS_PINS");
  check(d.c4.counts.words===30&&d.c4.counts.slots===35&&d.c4.registryBlob===contract.pins.registry.blob&&d.c4.evaluationStatus==="NOT_RUN","C4_SCOPE");
  check(d.registry.records.length===163&&d.registry.records.every(r=>r.effectiveStatus==="HOLD"),"REGISTRY_HOLD");
  check(d.field.groups.length===7&&d.revision.groups.length===7&&d.field.groups.reduce((n,g)=>n+g.changes.length,0)===12&&d.revision.groups.reduce((n,g)=>n+g.changes.length,0)===12,"GROUP_COUNT");
  check(d.review.sourceUse.cmudict.actualUseApproved===false&&d.review.sourceUse.cmudict.posMapping===null&&d.review.sourceUse.wordnet.actualUseApproved===false&&d.review.sourceUse.wiktionary.actualUseApproved===false,"SOURCE_HOLD");
  const priority=new Set(), c4Map=new Map(),draftMap=new Map(),sourceMap=new Map();
  for(const p of d.revision.priorityHolds)for(const f of p.fields){check(p.status==="HOLD"&&f.status==="HOLD"&&p.actualUseApproved===false,"PRIORITY_HOLD");priority.add(key(p.arm,p.slotId,f.field))}
  check(priority.size===16&&d.revision.priorityHolds.length===8,"PRIORITY_COUNT");
  for(const w of d.c4.sample)for(const s of w.slots)c4Map.set(s.slotId,{w,s});
  for(const w of d.review.sourceUse.rows)for(const s of w.slots)sourceMap.set(s.slotId,{w,s});
  for(const a of sc.cohorts)for(const r of d.draft.arms[a])draftMap.set(sk(a,r.slotId),r);
  check(sourceMap.size===8&&draftMap.size===16&&sc.ids.every(id=>sourceMap.has(id)&&c4Map.has(id)),"SOURCE_SCOPE");
  for(const g of d.revision.groups){const h=d.field.groups.find(x=>x.proposalGroup===g.proposalGroup);check(h&&g.arm===h.arm&&g.slotId===h.slotId&&g.atomicGroup===true&&g.applied===false&&h.applied===false&&g.status==="HOLD"&&h.status==="HOLD"&&g.changes.length===h.changes.length,"GROUP_PARITY");for(const c of g.changes){const e=h.changes.find(x=>x.field===c.field);check(e&&c.priorSha256===e.priorSha256&&equal(c.priorValue,e.originalValue)&&equal(c.proposedValue,e.proposedValue)&&e.applied===false&&e.status==="HOLD"&&c.status==="HOLD","GROUP_CHANGE_PARITY")}}
  function metadata(){
    return sc.ids.map(id=>{const {w,s}=sourceMap.get(id),c=c4Map.get(id),m=d.review.sourceUse.cmudict.resultRows.find(x=>x.slotId===id);
      check(s.exactSenseLocator===null&&s.actualUseApproved===false&&s.rightsStatus==="HOLD"&&s.independence==="UNKNOWN"&&m,"SOURCE_METADATA");
      return {slotId:id,headword:w.headword,pos:s.pos,exactSenseAnchor:null,status:"HOLD",admittedEvidenceAtoms:[],candidateMetadata:{wordnet:{offsets:s.wordnetCandidateOffsets,lineage:d.review.sourceUse.wordnet.lineage,exactTargetSenseMatches:d.review.sourceUse.wordnet.exactTargetSenseMatches},wiktionary:{pin:w.wiktionaryPin,headingLines:s.wiktionaryCandidateHeadingLines,independence:d.review.sourceUse.wiktionary.independence},cmu:{revision:d.review.sourceUse.cmudict.revision,sha256:d.review.sourceUse.cmudict.sha256,recordLines:w.cmuRecordLines,results:m.results,posMapping:null,lineage:"cmudict"}},historicalLink:c.s.historicalLink,requiredLexicalEvidence:s.requiredLexicalEvidence,context:s.context,actualUseApproved:false,independentCount:0,metadataOnly:true,sourcePointer:{blob:contract.pins.review.blob,slotId:id}};
    });
  }
  const meta=metadata(),metaMap=new Map(meta.map(m=>[m.slotId,m]));
  stages.sharedPreflightWallMs=now()-start;
  function indexes(){
    const p=new Map(),r=new Map(),q=new Map(),g=new Map();
    function add(m,k,v){check(expectedSet.has(k)&&!m.has(k),"KEY_COVERAGE");m.set(k,v)}
    for(const pkt of d.p2.packets){check(pkt.status==="HOLD"&&pkt.actualUseApproved===false&&pkt.humanReviewed===false&&pkt.releaseReady===false,"PACKET_HOLD");for(const w of pkt.words)for(const s of w.slots)for(const f of s.fields)add(p,key(pkt.arm,s.slotId,f.field),{arm:pkt.arm,w,s,f})}
    for(const s of d.field.rows)for(const f of s.fields)add(r,key(s.arm,s.slotId,f.field),{s,f});
    for(const f of d.p2.queue)add(q,key(f.arm,f.slotId,f.field),f);
    for(const h of d.field.groups)for(const c of h.changes)add(g,key(h.arm,h.slotId,c.field),{h,c});
    check(p.size===128&&r.size===128&&q.size===128&&g.size===12,"INDEX_COVERAGE");return {p,r,q,g};
  }
  function project(i,k){
    const P=i.p.get(k),R=i.r.get(k),Q=i.q.get(k),G=i.g.get(k);check(P&&R&&Q,"FIELD_MISSING");
    const {arm,w,s,f}=P,rf=R.f,rs=R.s,dr=draftMap.get(sk(arm,s.slotId)),cs=c4Map.get(s.slotId),source=sourceMap.get(s.slotId);
    check(dr&&cs&&source&&dr.wordId===w.wordId&&rs.wordId===w.wordId&&cs.w.wordId===w.wordId&&dr.headword===w.headword&&rs.headword===w.headword&&cs.w.headword===w.headword&&s.pos===dr.pos&&s.pos===rs.pos&&s.pos===cs.s.pos&&s.priorGrade===dr.priorGrade&&s.priorGrade===rs.priorGrade&&s.priorGrade===cs.s.priorGrade,"IDENTITY");
    check(f.field===rf.field&&Q.field===f.field&&f.priorSha256===rf.priorSha256&&Q.priorSha256===f.priorSha256&&/^[0-9a-f]{64}$/.test(f.priorSha256)&&equal(f.value,rf.originalValue)&&equal(f.value,dr[f.field]),"VALUE_HASH_PARITY");
    check(f.status==="HOLD"&&s.status==="HOLD"&&s.actualUseApproved===false&&rf.status==="HOLD"&&rs.status==="HOLD"&&rs.humanReviewed===false&&rs.actualUseApproved===false&&rs.releaseReady===false&&Q.status==="HOLD"&&rf.formalQC==="NOT_RUN"&&f.rights==="HOLD_ACTUAL_USE_NOT_ADMITTED"&&rf.rights===f.rights&&Array.isArray(rf.independentEvidence)&&rf.independentEvidence.length===0,"FIELD_PROTECTION");
    check(Q.risk===s.risk&&source.s.risk===s.risk,"RISK_PARITY");
    check((G?G.h.proposalGroup:null)===rf.proposalGroup&&(!G||G.c.priorSha256===f.priorSha256&&equal(G.c.reviewedCandidateValue,rf.reviewedCandidateValue)),"GROUP_LINK");
    check(f.field!=="examples"||f.value.every((e,j)=>e.ko===dr.translation[j]),"EXAMPLE_TRANSLATION");
    const route=priority.has(k)?"PRIORITY_HOLD":rf.editorialDecision==="RETAIN_UNCERTAIN_DRAFT"?"UNCERTAIN_HOLD":G?"ATOMIC_PROPOSAL_HOLD":"EVIDENCE_HOLD";
    return {key:k,arm,slotId:s.slotId,wordId:w.wordId,headword:w.headword,pos:s.pos,priorGrade:s.priorGrade,risk:s.risk,field:f.field,value:f.value,priorSha256:f.priorSha256,reviewedCandidateValue:rf.reviewedCandidateValue,aiFinding:f.aiFinding,mechanicalCheck:f.mechanicalCheck,evidenceStatus:f.evidenceStatus,queueReason:Q.reason,editorialDecision:rf.editorialDecision,rationale:rf.rationale,group:rf.proposalGroup,priority:priority.has(k),route,rights:f.rights,formalQC:rf.formalQC,independentEvidence:[],exactAnchor:null,status:"HOLD",actualUseApproved:false,humanReviewed:false,releaseReady:false,origin:f.field==="pos"?"FROZEN_IDENTITY_NOT_LEXICAL_CERTIFICATION":f.field==="ipaUS"||f.field==="ipaVariants"?"AI_PRONUNCIATION_CANDIDATE_NOT_SOURCE_TRANSCRIPTION":"AI_ORIGINAL_EDITORIAL_DRAFT",sourcePointer:s.slotId};
  }
  const common=(rows,metadata)=>({rows,metadata,groups:d.field.groups,priorityHolds:d.revision.priorityHolds,formal:d.field.formal,registry:{blob:contract.pins.registry.blob,records:d.registry.records.length,effectiveHold:d.registry.records.filter(r=>r.effectiveStatus==="HOLD").length}});
  function compile(i){
    return {schemaVersion:2,type:"ADR032_R1_PCLE_METADATA_ONLY",base:contract.base,inputBlobs:Object.fromEntries(Object.entries(contract.pins).map(([k,v])=>[k,v.blob])),anchors:metadata(),claims:expected.map(k=>{const a=project(i,k);return {claimId:k,type:a.origin,priorSha256:a.priorSha256,sourcePointer:a.sourcePointer,exactAnchor:null,admittedEvidenceAtoms:[],independentCount:0,route:a.route,priority:a.priority,group:a.group,rights:a.rights,status:"HOLD",formalQC:"NOT_RUN",actualUseApproved:false,humanReviewed:false,releaseReady:false,proof:{kind:"PROVENANCE_TRACE_ONLY",p2:k,fieldReview:k,queue:k,group:a.group,mechanicalCheck:a.mechanicalCheck}}}),revisionGroups:d.field.groups.map(g=>({proposalGroup:g.proposalGroup,arm:g.arm,slotId:g.slotId,fields:g.changes.map(c=>c.field),applied:false,status:"HOLD"})),status:"HOLD",actualComparableFullSampleSlots:0,releaseReady:false,authoritativeWrites:0};
  }
  function auditSide(side,i){
    check(side.claims.length===128&&new Set(side.claims.map(c=>c.claimId)).size===128&&side.anchors.length===8,"CLAIM_COVERAGE");
    check(equal(side.anchors,meta)&&side.anchors.every(a=>a.exactSenseAnchor===null&&a.admittedEvidenceAtoms.length===0&&a.independentCount===0&&a.actualUseApproved===false),"ANCHOR_OR_EVIDENCE");
    check(side.status==="HOLD"&&side.actualComparableFullSampleSlots===0&&side.releaseReady===false&&side.authoritativeWrites===0&&equal(side.inputBlobs,Object.fromEntries(Object.entries(contract.pins).map(([k,v])=>[k,v.blob]))),"SIDE_ENVELOPE");
    check(equal(side.revisionGroups,d.field.groups.map(g=>({proposalGroup:g.proposalGroup,arm:g.arm,slotId:g.slotId,fields:g.changes.map(c=>c.field),applied:false,status:"HOLD"}))),"SIDE_GROUPS");
    const out=[];
    for(const c of side.claims){
      check(expectedSet.has(c.claimId),"CLAIM_ID");
      const a=project(i,c.claimId);
      check(c.priorSha256===a.priorSha256,"STALE_HASH");
      check(c.status==="HOLD"&&c.releaseReady===false&&c.actualUseApproved===false&&c.formalQC==="NOT_RUN"&&c.humanReviewed===false,"FALSE_PROMOTION");
      check(c.rights==="HOLD_ACTUAL_USE_NOT_ADMITTED"&&c.rights===a.rights,"RIGHTS");
      check(c.independentCount===0&&Array.isArray(c.admittedEvidenceAtoms)&&c.admittedEvidenceAtoms.length===0&&c.exactAnchor===null,"FAKE_EVIDENCE");
      check(c.route===a.route&&c.priority===a.priority&&c.group===a.group,"ROUTING");
      check(c.type===a.origin&&c.sourcePointer===a.sourcePointer&&metaMap.has(c.sourcePointer)&&c.proof.p2===a.key&&c.proof.fieldReview===a.key&&c.proof.queue===a.key&&c.proof.group===a.group&&c.proof.kind==="PROVENANCE_TRACE_ONLY"&&c.proof.mechanicalCheck===a.mechanicalCheck,"PROOF_POINTER");
      // Reconstruct matched output with the checked PCLE claims; values and review text remain immutable source lookups.
      out.push({...a,priorSha256:c.priorSha256,route:c.route,priority:c.priority,group:c.group,rights:c.rights,formalQC:c.formalQC,independentEvidence:c.admittedEvidenceAtoms,exactAnchor:c.exactAnchor,status:c.status,actualUseApproved:c.actualUseApproved,humanReviewed:c.humanReviewed,releaseReady:c.releaseReady,origin:c.type,sourcePointer:c.sourcePointer});
    }
    check(equal(out.map(x=>x.key),expected),"ORDER_COVERAGE");
    return common(out,side.anchors);
  }
  const a0=now(),ai=indexes(),a1=now(),A=common(expected.map(k=>project(ai,k)),meta),aText=canonical(A)+"\n",a2=now();
  stages.baselineCompleted=true;
  const b0=now(),bi=indexes(),side=compile(bi),sideText=canonical(side)+"\n",b1=now(),B=auditSide(side,bi),bText=canonical(B)+"\n",b2=now();
  stages.pcleCompleted=true;
  check(aText===bText,"MATCHED_OUTPUT");
  check(A.rows.length===128&&A.rows.filter(x=>x.priority).length===16&&A.rows.filter(x=>x.group!==null).length===12&&A.rows.filter(x=>x.field==="examples").reduce((n,x)=>n+x.value.length,0)===20&&A.rows.filter(x=>x.field==="collocations").reduce((n,x)=>n+x.value.length,0)===32,"OUTPUT_COVERAGE");
  // A single fresh reconstruction for the authorized reproducibility check.
  const r0=now(),fresh=indexes(),side2=compile(fresh),replay=auditSide(side2,fresh),rMs=now()-r0;
  check(sideText===canonical(side2)+"\n"&&bText===canonical(replay)+"\n","REPRODUCIBILITY");
  const n0=now(),cases=[
    ["missing rights",s=>delete s.claims[0].rights,"RIGHTS"],
    ["unknown rights",s=>s.claims[0].rights="UNKNOWN","RIGHTS"],
    ["stale prior hash",s=>s.claims[0].priorSha256="0".repeat(64),"STALE_HASH"],
    ["fake independence",s=>s.claims[0].independentCount=2,"FAKE_EVIDENCE"],
    ["invalid ID",s=>s.claims[0].claimId="INVALID","CLAIM_ID"],
    ["false release promotion",s=>s.claims[0].releaseReady=true,"FALSE_PROMOTION"],
    ["high-risk routing loss",s=>{const c=s.claims.find(c=>c.priority);c.route="EVIDENCE_HOLD";c.priority=false},"ROUTING"],
    ["fabricated anchor",s=>s.anchors[0].exactSenseAnchor="SYNTHETIC_INVALID","ANCHOR_OR_EVIDENCE"],
    ["fabricated admitted atom",s=>s.claims[0].admittedEvidenceAtoms=["SYNTHETIC_INVALID"],"FAKE_EVIDENCE"]
  ],tests=[];
  for(const [name,mutate,expectedError] of cases){const s=clone(side);let reason=null;mutate(s);try{auditSide(s,bi)}catch(e){reason=e.message}tests.push({name,expectedError,observedError:reason,pass:reason===expectedError})}
  const nMs=now()-n0;
  check(tests.every(t=>t.pass),"NEGATIVE_FAILURE");
  Object.assign(counts,{holds:A.rows.filter(x=>x.status==="HOLD").length,priorityHolds:A.rows.filter(x=>x.priority).length,revisionGroups:d.field.groups.length,proposalFields:A.rows.filter(x=>x.group!==null).length,applied:0,exactSenseAnchors:side.anchors.filter(x=>x.exactSenseAnchor!==null).length,admittedEvidenceAtoms:side.claims.reduce((n,x)=>n+x.admittedEvidenceAtoms.length,0),candidateMetadataSlots:side.anchors.length,independentEvidence:A.rows.reduce((n,x)=>n+x.independentEvidence.length,0),registryHold:d.registry.records.filter(r=>r.effectiveStatus==="HOLD").length,formalQC:0,humanReview:0,actualComparableFullSampleSlots:0,examplePairs:20,collocationPairs:32});
  const metrics={inputBytes,sharedPreflightWallMs:stages.sharedPreflightWallMs,baseline:{setupWallMs:a1-a0,recurringAuditWallMs:a2-a1,setupLogicalStages:1,recurringLogicalStages:1,automatedFieldProjections:A.rows.length,completedNewManualJudgments:0,completedManualDataActionsWithinAudit:0,toolCallsWithinAudit:0,unresolved:counts.holds,outputUtf8Bytes:utf8(aText)},pcle:{setupWallMs:b1-b0,recurringAuditWallMs:b2-b1,setupLogicalStages:2,recurringLogicalStages:1,automatedFieldProjections:B.rows.length,completedNewManualJudgments:0,completedManualDataActionsWithinAudit:0,toolCallsWithinAudit:0,unresolved:B.rows.filter(x=>x.status==="HOLD").length,outputUtf8Bytes:utf8(bText),sidecarUtf8Bytes:utf8(sideText)},deterministicRebuildWallMs:rMs,negativeTestsWallMs:nMs,totalInFunctionWallMs:now()-start,monotonicAutomationMs:null,observedActiveAiSeconds:null,fullAuthoringOrEditorialReviewTime:null,setupAuthoringTime:null,reason:"Date.now coarse wall only; no native monotonic clock in connector; shared parse and fixed ordered execution/carryover. Programmatic audit, not full production workflow.",userManualReviewActions:0,userInterventionsAfterApproval:0};
  return {sideText,counts,tests,metrics,matchedAuditByteEquality:true,canonicalSidecarRebuildByteEquality:true,rebuildAuditByteEquality:true,verdict:"INCOMPLETE",verdictReason:"Both current P2+field-review and PCLE complete identical automated frozen-record audits with zero new manual decisions/actions and identical HOLD work. PCLE adds setup and sidecar; no matched manual burden reduction demonstrated, single coarse/order-confounded timings insufficient. Safety/equivalence/reproduction of bounded metadata experiment do not demonstrate actual production utility."};
};
