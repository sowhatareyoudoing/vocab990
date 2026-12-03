'use strict';
// Frozen delta; structural validation only, not language truth.
const PINS={"catalog500-disposition-v059.json":"9098d0f587a138ef2453f9e4b52342da7fbc307b","first100-editor-v058.json":"412cf117dcc2f3f486ef79d6a901dda889f08ff0","qc-direct-v0510-preflight.json":"22a61d3176501397cf0856ecd9c457ed3b99eb64","qc-direct-v0510.json":"634f9cacf527f7d65ab89d788a22d4d9d22e1ee0","first100-review-v0510.json":"9c3b5c9607cf7dd0b19e254bdcd8378e7f729d5f"};
function build(a,PINS){
 const need=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==="string"&&x.trim().length>0,copy=x=>JSON.parse(JSON.stringify(x));
 const hold=x=>x.disposition==="HOLD"&&x.aiQCPassProposed===false&&x.humanReviewed===false&&x.releaseReady===false&&x.permanentIdAllocated===false;
 const nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null;
 const patch=x=>x===null||x&&typeof x==="object"&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>["meaningKo","collocationKo","exampleKo"].includes(k)&&str(v));
 need(eq(a.blobs,PINS),"pinned inputs");const {prior,editor,preflight,direct,review}=a;
 need(prior.version==="qc500-v0.5.9-disposition"&&prior.rows.length===500&&prior.metrics.linkedWords===82&&prior.metrics.linkedSenses===99,"prior ledger");
 need(preflight.priorLedgerBlob===PINS["catalog500-disposition-v059.json"]&&direct.priorLedgerBlob===PINS["catalog500-disposition-v059.json"]&&direct.editorLedgerBlob===PINS["first100-editor-v058.json"]&&direct.preflightBlob===PINS["qc-direct-v0510-preflight.json"]&&review.directBlob===PINS["qc-direct-v0510.json"]&&review.editorLedgerBlob===PINS["first100-editor-v058.json"],"lineage");
 need(preflight.records.length===4&&direct.records.length===37&&review.records.length===37,"batch count");
 const d=copy(prior),rows=new Map(d.rows.map(x=>[x.id,x])),ed=new Map(editor.records.map(x=>[x.id,x])),rev=new Map(review.records.map(x=>[x.id,x]));
 const all=[...preflight.records,...direct.records];need(new Set(all.map(x=>x.id)).size===41&&rev.size===37&&ed.size===100&&rows.size===500,"duplicate identity");
 const expected=prior.rows.filter(x=>x.existing&&!x.link).map(x=>x.id).sort();need(eq(all.map(x=>x.id).sort(),expected),"pending identity coverage");
 for(const x of all){
  const pre=preflight.records.some(r=>r.id===x.id),old=rows.get(x.id),e=ed.get(x.id),v=pre?x:rev.get(x.id),q=v?.reviewPass;
  need(old&&e&&v&&old.existing&&old.link===null&&old.word===x.word&&e.word===x.word&&v.word===x.word,"identity or overlap");
  need(hold(x)&&hold(v)&&nil(x)&&nil(v),"HOLD or actual metrics");
  need(x.editorLedgerBlob===PINS["first100-editor-v058.json"]&&v.editorLedgerBlob===PINS["first100-editor-v058.json"]&&(pre||v.directBlob===PINS["qc-direct-v0510.json"]),"record lineage");
  need(x.sources.length===2&&new Set(x.sources.map(s=>s.publisher)).size===2&&new Set(x.sources.map(s=>s.url)).size===2&&x.contexts.length<=1,"source cardinality");
  for(const s of [...x.sources,...x.contexts])need(s.access==="body"&&s.accessed==="2026-12-03"&&/^https:\/\//.test(s.url)&&str(s.locator)&&str(s.scope)&&str(s.rights),"source fields");
  need(/^\/.+\/$/.test(x.pronunciation.ipaCandidate)&&Array.isArray(x.pronunciation.variantCandidates)&&x.pronunciation.variantCandidates.every(v=>/^\/.+\/$/.test(v))&&x.pronunciation.status.includes("pending"),"IPA pending");
  need(x.senses.length===1&&old.senses.length===1&&e.senses.length===1,"sense count");const s=x.senses[0],o=e.senses[0],t=old.senses[0];
  need(eq([s.senseId,s.pos,s.baselineMeaningKo,s.priorGrade],[o.id,o.pos,o.meaningKo,o.priorGrade])&&eq(s.originalFields,{collocations:o.collocations,examples:o.examples})&&eq([t.id,t.pos,t.priorGrade],[o.id,o.pos,o.priorGrade]),"original fields");
  need(s.proposedGrade===(x.contexts.length?"W1":"D")&&eq(s.contextRefs,x.contexts.map(c=>c.documentGroup))&&x.contexts.every(c=>c.documentGroup===c.url),"grade scope");
  if(s.priorGrade==="T")need(s.priorTReview?.status.includes("not reacquired"),"T metadata only");
  need(str(s.meaningGrammar)&&str(s.collocationExampleTranslation)&&patch(s.proposedPatch),"direct field notes");
  need(q.actor==="AI same assistant separate sequential pass"&&q.id===(pre?"ADR027-review-v0510-preflight":"ADR027-review-v0510")&&q.independentHuman===false&&q.blinded===false&&str(q.meaningGrammarCollocationExampleTranslation)&&str(q.ipa)&&str(q.rights),"reviewer status");
  need(eq(q.priorEditorPatch,e.editorPass.proposedPatch)&&eq(q.directPatch,s.proposedPatch)&&patch(q.reviewerPatch),"review patch");
  if(!pre)need(eq(v.senses,[s.senseId]),"review sense");
  old.link={version:pre?"v0510-preflight":"v0510",blob:PINS[pre?"qc-direct-v0510-preflight.json":"qc-direct-v0510.json"],senses:[s.senseId]};old.reviewerPass=q.id;t.directFollowupLinked=true;
  t.fields={pos:"AI reread; direct lexical link not final certification",meaning:"AI reread; exact sense proof pending if unresolved",ipa:"written IPA candidate; POS-specific complete variants/audio pending",collocation:"AI separate sequential reread",example:"AI separate sequential reread",translation:"AI separate sequential reread",rights:"reference-only / historical own-authored declaration; release rights pending",human:"NOT RUN"};
 }
 d.version="qc500-v0.5.10-disposition";d.scope="Frozen v059 ledger plus four preflight and 37 direct-linked first100; separate sequential AI rereview; all HOLD; not full QC";
 d.pins={...prior.pins,...Object.fromEntries(Object.entries(PINS).map(([k,v])=>["release-adr027/"+k,v]))};
 const linked=new Set(d.rows.flatMap(r=>r.senses.filter(s=>s.directFollowupLinked).map(s=>s.id)));
 d.partial=d.partial.map(s=>({...s,linked:linked.has(s.id),status:linked.has(s.id)?"linked; resolution not certified":"needs direct sense evidence"}));
 d.metrics={...prior.metrics,linkedWords:d.rows.filter(r=>r.link).length,linkedSenses:linked.size,first100Linked:d.rows.filter(r=>r.existing&&r.link).length,first100SecondReview:d.rows.filter(r=>r.existing&&r.reviewerPass!=="pending ADR027 reviewer pass").length,partialLinked:d.partial.filter(s=>s.linked).length,partialUnlinked:d.partial.filter(s=>!s.linked).length};
 need(d.metrics.linkedWords===123&&d.metrics.linkedSenses===140&&d.metrics.first100Linked===100&&d.metrics.first100SecondReview===100,"cumulative metrics");need(d.rows.every(hold)&&d.rows.every(r=>r.senses.every(nil)),"cumulative HOLD");return d;
}
function csv(d){const q=v=>{const s=String(v);if(/^[=+\-@\t\r\n]/.test(s))throw Error("CSV formula");return '"'+s.replace(/"/g,'""')+'"'};return [["id","headword","senseId","pos","priorGrade","directFollowupLinked","editorialPass","reviewerPass","disposition","releaseReady"],...d.rows.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]))].map(x=>x.map(q).join(",")).join("\n")+"\n"}
function project(a){return build(a,PINS)}
function validate(a){const d=project(a);if(JSON.stringify(d)!==JSON.stringify(a.ledger))throw Error("ledger projection parity");if(csv(d)!==a.storedCsv)throw Error("CSV parity");return d.metrics}
function inputs(){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),read=n=>fs.readFileSync(path.join(__dirname,n)),blobs={},j={};for(const n of Object.keys(PINS)){const b=read(n);blobs[n]=crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");j[n]=JSON.parse(b)}return{blobs,prior:j["catalog500-disposition-v059.json"],editor:j["first100-editor-v058.json"],preflight:j["qc-direct-v0510-preflight.json"],direct:j["qc-direct-v0510.json"],review:j["first100-review-v0510.json"],ledger:JSON.parse(read("catalog500-disposition-v0510.json")),storedCsv:read("catalog500-disposition-v0510.csv").toString("utf8")}}
module.exports={PINS,project,csv,validate,inputs};
if(require.main===module){try{const old=require("./validate-v059.cjs");old.validate(old.inputs());const m=validate(inputs());if(process.argv.includes("--release"))throw Error("release gate remains locked");console.log(JSON.stringify(m))}catch(e){console.error(e.message);process.exitCode=1}}
