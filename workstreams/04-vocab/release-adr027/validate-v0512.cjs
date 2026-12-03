'use strict';
// Structural, lineage, policy and parity tests only; no linguistic certification.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const pins={"catalog500.json":"b1f3f5904f9655f8299f69a2f3e6c3f6f717267e","release-adr027/catalog500-disposition-v0510.json":"51135ef864138e41a481ad368863a048182829ba","release-adr027/first100-field-audit-v0511.json":"2ac3de7ddfe6e1a31c3a043b30cf547a548244ee","qc-new400-content.json":"2097188bb7fe579d541a04f81bad15f903a8ad5e","release-adr027/semantic-qc-v0512.json":"493cbd5b4a6e7c53f6823ddd75e550860b18e135"};
const need=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.trim().length>0;
const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
const hold=x=>x.disposition==="HOLD"&&x.releaseReady===false&&x.humanReviewed===false&&x.permanentIdAllocated===false&&x.aiQCPassProposed===false;
const norm=x=>x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const expectedMetrics={proposalTriage:25,overlapTriage:10,patchTriage:19,sourceRecheckedWords:9,first100NewRechecked:3,previousLinkedNewRechecked:4,newDirectWords:2,newDirectSenses:2,first100CumulativeTargeted:12,fullFieldPass:0,humanReviewed:0,releaseReady:0,permanentIdAllocated:0};
const decisions=["separate-pos","context-boundary","separate-sense","pos-boundary","duplicate-no-new-slot","separate-frame"];
function inputs(){const j={},blobs={};for(const n of Object.keys(pins)){const b=fs.readFileSync(path.join(__dirname,'..',n));blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');j[n]=JSON.parse(b)}return{blobs,catalog:j["catalog500.json"],prior:j["release-adr027/catalog500-disposition-v0510.json"],field:j["release-adr027/first100-field-audit-v0511.json"],new400:j["qc-new400-content.json"],audit:j["release-adr027/semantic-qc-v0512.json"],ledger:JSON.parse(fs.readFileSync(path.join(__dirname,"catalog500-disposition-v0512.json"),"utf8")),storedCsv:fs.readFileSync(path.join(__dirname,"catalog500-disposition-v0512.csv"),"utf8")}}
function checkAudit(a){
const {blobs,catalog:C,prior:L,field:A,audit:d}=a;
need(eq(blobs,pins)&&eq(d.pins,Object.fromEntries(Object.entries(pins).slice(0,4))),"pinned inputs");
need(d.version==="v0.5.12"&&d.baseHead==="63b82eb9d591d2c254a15d7e5ca73b8e0e7a5092","revision");
need(C.existingEntries.length===100&&C.newEntries.length===400&&C.existingProposals.length===25&&L.rows.length===500,"frozen catalog count");
need(d.proposals.length===25&&d.warnings.length===10&&d.patchRows.length===19&&d.evidence.length===9&&d.direct.length===2,"audit counts");
need(eq(d.proposals.map(x=>x.proposalId),C.existingProposals.map(x=>x.proposalId)),"proposal identity");
const evidence=new Map(d.evidence.map(x=>[x.word,x])),refs=new Set([...L.rows.flatMap(r=>r.senses.map(s=>s.id)),...L.proposals.map(x=>x.proposalId)]);
need(eq([...evidence.keys()],["refund","contract","estimate","issue","meet","cover","outstanding","competitive","distribution"]),"evidence identities");
for(const e of d.evidence){
 need(e.audio==="NOT RUN"&&e.variantsComplete===false&&e.rightsCleared===false&&e.humanReviewed===false&&e.applied===false,"source gates");
 need(e.refs.length>0&&e.refs.every(x=>refs.has(x))&&new Set(e.refs).size===e.refs.length&&str(e.note),"evidence references");
 need(e.sources.length>=3&&new Set(e.sources.map(s=>s.url)).size===e.sources.length&&new Set(e.sources.map(s=>s.publisher)).size>=3,"source cardinality");
 for(const s of e.sources)need(s.access==="body"&&s.accessed==="2026-12-03"&&/^https:\/\//.test(s.url)&&str(s.publisher)&&str(s.locator)&&str(s.scope)&&s.rights==="reference only; no source sentence or audio reproduced","source metadata");
 need(e.sources.some(s=>s.publisher==="Merriam-Webster")&&e.sources.some(s=>s.publisher==="Collins"),"independent lexical sources");
 need(Object.entries(e.ipa).length>0&&Object.values(e.ipa).every(v=>Array.isArray(v)&&v.length>0&&v.every(s=>/^\/[^/]+\/$/.test(s))),"IPA candidates");
}
for(const [i,p] of d.proposals.entries()){const o=C.existingProposals[i],r=L.proposals.find(x=>x.proposalId===p.proposalId),n=C.newEntries.find(x=>x.headword===p.word),old=C.existingEntries.find(x=>x.id===p.existingWordId);
 need(r&&o.headword===p.word&&o.pos===p.pos&&o.meaningKo===p.meaningKo&&o.grade===p.priorGrade&&r.priorGrade===p.priorGrade&&p.existingWordId===o.existingWordId,"proposal baseline");
 need(eq(p.compareSenseIds,old?old.senses.map(s=>s.id):[...(n.general?[n.temporaryId+":g"]:[]),n.temporaryId+":t"]),"proposal comparison");
 need(decisions.includes(p.decision)&&str(p.note)&&p.review.actor==="AI same assistant sequential editorial reread"&&p.review.independentHuman===false&&str(p.review.note),"proposal review");
 need(p.evidenceWord===null||evidence.get(p.evidenceWord)?.refs.includes(p.proposalId),"proposal evidence link");
 need(p.assignedSenseId===null&&p.applied===false&&p.disposition==="HOLD"&&p.releaseReady===false&&p.permanentIdAllocated===false&&nil(p),"proposal gates");
}
const warningRows=C.existingProposals.flatMap(x=>{const n=C.newEntries.find(y=>y.headword===x.headword);if(!n)return[];return [...(n.general?[["g",n.general]]:[]),["t",n.target]].filter(([k,s])=>s.pos===x.pos).map(([k,s])=>({proposalId:x.proposalId,temporaryId:n.temporaryId,compareSenseId:n.temporaryId+":"+k,kind:norm(s.meaningKo)===norm(x.meaningKo)?"exact-overlap":"same-POS-review",decision:d.proposals.find(z=>z.proposalId===x.proposalId).decision,assignedSenseId:null,disposition:"HOLD"}))});
need(eq(d.warnings,warningRows),"overlap projection");
need(eq(d.proposals.filter(x=>x.decision==="duplicate-no-new-slot").map(x=>x.proposalId),["pilot-015","pilot-016","pilot-018"]),"duplicate triage");
const patches=A.rows.filter(r=>r.priorProposals.editor||r.priorProposals.reviewer);need(eq(d.patchRows.map(x=>x.id),patches.map(x=>x.id)),"patch identities");
for(const [i,p] of d.patchRows.entries()){const o=patches[i],t=A.targeted.find(x=>x.id===p.id);need(p.word===o.word&&eq(p.priorProposals,o.priorProposals)&&eq(p.v0511Proposal,t?.patchProposal??null),"patch baseline");need(o.senses.some(s=>s.id===p.targetSenseId)&&p.targetSenseId===(p.word==="purchase"?p.id+":s02":o.senses[0].id),"patch target");need(str(p.note)&&["hold-wording-scope","retain-proposal-for-later-QC"].includes(p.decision)&&p.applied===false&&p.disposition==="HOLD"&&p.humanReviewed===false&&p.releaseReady===false,"patch gates")}
need(eq(d.direct.map(x=>x.id),["c500-b01-040","c500-b01-052"]),"new direct identities");
for(const x of d.direct){const n=C.newEntries.find(y=>y.temporaryId===x.id),r=L.rows.find(y=>y.id===x.id),e=evidence.get(x.evidenceWord);
 need(n&&r&&r.link===null&&!r.existing&&n.headword===x.word&&r.senses.length===1&&r.senses[0].id===x.senseId&&L.partial.some(s=>s.id===x.senseId&&!s.linked),"new link identity");
 need(n.target.pos===x.pos&&n.target.meaningKo===x.meaningKo&&n.grade===x.priorGrade&&eq(n.target.collocation,x.collocation)&&eq(n.target.example,x.example),"original fields");
 need(e&&e.word===x.word&&eq(e.refs,[x.senseId])&&x.proposedGrade===e.gradeProposal&&((x.word==="competitive"&&x.proposedGrade==="W1"&&e.sources.length===3)||(x.word==="distribution"&&x.proposedGrade==="W2"&&e.sources.length===4)),"grade scope");
 need(x.editor.actor==="AI"&&str(x.editor.note)&&x.reviewer.actor==="AI same assistant separate sequential reread"&&x.reviewer.independentHuman===false&&x.reviewer.blinded===false&&str(x.reviewer.note),"editor/reviewer");
 need(hold(x)&&nil(x),"new link HOLD");
}
need(eq(d.metrics,expectedMetrics),"audit metrics");return d.metrics}
function project(prior,audit,blob){const d=JSON.parse(JSON.stringify(prior));for(const x of audit.direct){const r=d.rows.find(y=>y.id===x.id);if(!r||r.existing||r.link!==null||r.word!==x.word||r.senses.length!==1||r.senses[0].id!==x.senseId)throw Error("new link identity");r.link={version:"v0512",blob,senses:[x.senseId]};r.editorialPass="ADR027-editor-v0512";r.reviewerPass="ADR027-review-v0512";const s=r.senses[0];s.directFollowupLinked=true;s.fields={pos:"AI reread; direct lexical link not final certification",meaning:"AI reread; scope checked against direct sources; full QC pending",ipa:"written IPA candidates; complete variants/audio pending",collocation:"AI separate sequential reread; workplace body linked",example:"AI separate sequential reread; original retained",translation:"AI separate sequential reread; original retained",rights:"reference only; release rights pending",human:"NOT RUN"};}
d.version="qc500-v0.5.12-disposition";d.scope="Frozen v0510 cumulative ledger plus 2 direct-linked partial target slots; semantic triage in separate sidecar; all HOLD; no full QC certification";
d.pins={...prior.pins,"release-adr027/catalog500-disposition-v0510.json":pins["release-adr027/catalog500-disposition-v0510.json"],"release-adr027/semantic-qc-v0512.json":blob};
const linked=new Set(d.rows.flatMap(r=>r.senses.filter(s=>s.directFollowupLinked).map(s=>s.id)));d.partial=d.partial.map(s=>({...s,linked:linked.has(s.id),status:linked.has(s.id)?"linked; resolution not certified":"needs direct sense evidence"}));d.metrics={...prior.metrics,linkedWords:d.rows.filter(r=>r.link).length,linkedSenses:linked.size,partialLinked:d.partial.filter(s=>s.linked).length,partialUnlinked:d.partial.filter(s=>!s.linked).length};return d}
function csv(d){const q=v=>{const s=String(v);if(/^[=+\-@\t\r\n]/.test(s))throw Error("CSV formula");return '"'+s.replace(/"/g,'""')+'"'};return [["id","headword","senseId","pos","priorGrade","directFollowupLinked","editorialPass","reviewerPass","disposition","releaseReady"],...d.rows.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]))].map(x=>x.map(q).join(",")).join("\n")+"\n"}
function validate(a){const audit=checkAudit(a),d=project(a.prior,a.audit,pins["release-adr027/semantic-qc-v0512.json"]);need(eq(d,a.ledger),"ledger projection parity");need(csv(d)===a.storedCsv,"CSV parity");need(d.rows.every(r=>hold(r)&&r.senses.every(nil)),"cumulative HOLD");need(d.metrics.linkedWords===125&&d.metrics.linkedSenses===142&&d.metrics.partialLinked===28&&d.metrics.partialUnlinked===111&&d.metrics.first100Linked===100,"cumulative metrics");return{audit,ledger:d.metrics}}
module.exports={inputs,validate};
if(require.main===module){try{const result=validate(inputs());if(process.argv.includes("--release"))throw Error("release gate remains locked");console.log(JSON.stringify(result))}catch(e){console.error(e.message);process.exitCode=1}}
