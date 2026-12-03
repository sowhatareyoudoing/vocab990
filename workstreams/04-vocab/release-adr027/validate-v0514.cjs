'use strict';
// Structural checks only; prior evidence observations are not independently recertified.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PINS={"catalog500.json":"b1f3f5904f9655f8299f69a2f3e6c3f6f717267e","qc-new400-content.json":"2097188bb7fe579d541a04f81bad15f903a8ad5e","release-adr027/catalog500-disposition-v0513.json":"b72e3f6395712695cb4a7087224595b7c07035b3","release-adr027/remaining-qc-v0513.json":"d53e1bfa27d2dcfff6adffde9e6dd3d03ba00d03","release-adr027/qc-direct-v0514.json":"02e63eb96d3c5b39c66e703551712cbe90fabb04","release-adr027/catalog500-disposition-v0514.json":"023f60be48b9a0f5228f0ac6dbdc93a30d3141c7","release-adr027/catalog500-disposition-v0514.csv":"9edb486c4d79a35dd494666440d948ed9a567af1"};
const need=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==="string"&&x.trim().length>0,nil=x=>x.actualFrequency===null&&x.actualRank===null&&x.actualCoverage===null,hold=x=>x.disposition==="HOLD"&&x.releaseReady===false&&x.humanReviewed===false;
function src(s){need(s&&s.access==="body"&&s.accessed==="2026-12-03"&&/^https:\/\//.test(s.url)&&str(s.publisher)&&str(s.locator)&&str(s.scope)&&s.rights==="reference only; no source sentences or audio reproduced","source metadata")}
function project(L,D,pins){
const out=JSON.parse(JSON.stringify(L));
for(const e of D.evidence.filter(x=>!x.existing)){
const r=out.rows.find(x=>x.id===e.id);need(r&&r.link===null&&!r.existing&&r.word===e.word&&eq(r.senses.map(s=>s.id),e.senses.map(s=>s.senseId)),"new identity");
r.link={version:"v0514",blob:pins["release-adr027/qc-direct-v0514.json"],senses:e.senses.map(s=>s.senseId)};r.editorialPass="ADR027-editor-v0514";r.reviewerPass="ADR027-review-v0514";
for(const s of r.senses){const x=e.senses.find(y=>y.senseId===s.id);s.directFollowupLinked=true;s.fields={pos:"AI reread; direct lexical link not final certification",meaning:"direct lexical scope checked; full QC pending",ipa:"written IPA candidates; complete variants/audio pending",collocation:x.context?"AI sequential reread; scoped workplace body":"AI sequential reread; workplace body pending",example:"AI sequential reread; original retained",translation:"AI sequential reread; original retained or unapplied proposal",rights:"reference only; release rights pending",human:"NOT RUN"};}}
out.version="qc500-v0.5.14-disposition";out.scope="Frozen v0513 plus four direct lexical-linked headwords/seven sense slots; D links are dictionary-only; all HOLD";
out.pins={...L.pins,"release-adr027/catalog500-disposition-v0513.json":pins["release-adr027/catalog500-disposition-v0513.json"],"release-adr027/qc-direct-v0514.json":pins["release-adr027/qc-direct-v0514.json"]};
const linked=new Set(out.rows.flatMap(r=>r.senses.filter(s=>s.directFollowupLinked).map(s=>s.id)));out.partial=out.partial.map(s=>({...s,linked:linked.has(s.id),status:linked.has(s.id)?"linked; resolution not certified":"needs direct sense evidence"}));out.metrics={...L.metrics,linkedWords:out.rows.filter(r=>r.link).length,linkedSenses:linked.size,partialLinked:out.partial.filter(s=>s.linked).length,partialUnlinked:out.partial.filter(s=>!s.linked).length};return out}
function queue(N,O,D,pins){
const latest=new Map(D.evidence.flatMap(e=>e.senses.map(s=>[s.senseId,s]))),first=new Set(D.evidence.filter(e=>e.existing).map(e=>e.id)),partial=new Set(N.partial.filter(s=>!s.linked).map(s=>s.id));
const prior=new Map(O.slots.map(s=>[s.senseId,s]));
need(prior.size===616,"prior queue identities");
const slots=N.rows.flatMap(r=>r.senses.map(s=>{
const old=prior.get(s.id),x=latest.get(s.id);need(old&&old.wordId===r.id&&old.priorGrade===s.priorGrade&&old.pos===s.pos,"queue identity");
const z={...old,priority:r.existing?0:partial.has(s.id)?1:!s.directFollowupLinked?2:3,fieldStates:s.fields,first100NewRecheck:r.existing?(old.first100NewRecheck||first.has(r.id)):null};
if(x){z.sourceState=x.context?"new direct lexical and scoped workplace body":"new direct dictionary only";
z.blockers=old.blockers.filter(b=>!["direct exact-sense dictionary evidence pending","exact current workplace context not rechecked in this revision","unlinked partial lexical assessment"].includes(b));
if(!x.context)z.blockers.unshift("exact current workplace context not rechecked in this revision");}
else if(s.directFollowupLinked){z.sourceState="historical direct link; not recertified";if(!z.blockers.includes("exact current workplace context not rechecked in this revision"))z.blockers=["exact current workplace context not rechecked in this revision",...z.blockers];}
return z})).sort((a,b)=>a.priority-b.priority||a.senseId.localeCompare(b.senseId));
const firstCount=new Set(slots.filter(s=>s.first100NewRecheck).map(s=>s.wordId)).size;
return {version:"v0.5.14-work-queue",scope:"v0513 queue carried forward; v0514 current evidence applied to queue only; field review and release gates remain HOLD; priority is review order only",pins,slots,metrics:{...O.metrics,first100TargetedCumulative:firstCount,first100NotNewlyRechecked:100-firstCount,unlinkedWords:N.rows.filter(r=>!r.link).length,unlinkedSenses:slots.filter(s=>s.sourceState==="no direct link").length,partialUnlinked:partial.size}}}
function validate(a){
const {blobs,C,Q,L,O,D,N}=a;
need(eq(blobs,PINS),"pinned inputs");
need(D.version==="v0.5.14-direct"&&D.baseHead==="d8ea48226be678b3f97238de3446fc4d657f97f7","revision");
for(const [key,val] of Object.entries(D.pins))need((PINS[key]||L.pins[key])===val,"evidence lineage");
need(eq(D.evidence.map(e=>e.id),["v000004","v000005","v000058","v000060","c500-b01-081","c500-b01-085","c500-b01-086","c500-b01-087"]),"direct identities");
let contexts=0,slots=0,proposals=0,proposalContexts=0;
for(const e of D.evidence){
const r=L.rows.find(x=>x.id===e.id),old=C.existingEntries.find(x=>x.id===e.id)||C.newEntries.find(x=>x.temporaryId===e.id);
need(r&&old&&r.word===e.word&&r.existing===e.existing&&eq(r.senses.map(s=>s.id),e.senses.map(s=>s.senseId)),"direct sense identity");
need(e.sources.length===2&&eq(e.sources.map(s=>s.publisher),["Merriam-Webster","Collins"])&&new Set(e.sources.map(s=>s.url)).size===2,"dictionary independence");e.sources.forEach(src);
need(e.ipa.length>0&&e.ipa.every(s=>/^\/[^/]+\/$/.test(s))&&e.ipaStatus.includes("NOT RUN")&&e.independentHuman===false&&e.rightsCleared===false&&e.releaseReady===false&&e.permanentIdAllocated===false,"IPA or rights gate");
for(const x of e.senses){slots++;const s=r.senses.find(s=>s.id===x.senseId),o=r.existing?old.senses.find(s=>s.id===x.senseId):x.senseId.endsWith(":g")?Q.rows.find(y=>y.temporaryId===e.id).generalAddition:old.target;
need(s.pos===x.pos&&s.priorGrade===x.priorGrade&&o.meaningKo===x.meaningKo&&eq(x.originalCollocations,r.existing?o.collocations:[o.collocation])&&eq(x.originalExamples,r.existing?o.examples:[o.example]),"original fields");
if(!e.existing)need(r.link===null&&L.partial.some(s=>s.id===x.senseId&&!s.linked),"unlinked partial scope");
if(x.context){src(x.context);need(!e.sources.some(s=>s.publisher===x.context.publisher),"context independence");contexts++}
need(x.gradeProposal===(x.context?"W1":"D"),"grade proposal scope");
need(str(x.editorNote)&&str(x.reviewerNote)&&x.applied===false&&hold(x)&&nil(x)&&x.aiQCPassProposed===false&&x.permanentIdAllocated===false,"sense HOLD");
need(x.patchProposal===null||Object.entries(x.patchProposal).every(([k,v])=>["meaningKo","collocationKo","exampleKo"].includes(k)&&str(v)),"patch scope");
}
if(e.proposal){proposals++;const x=e.proposal,o=C.existingProposals.find(p=>p.proposalId===x.proposalId);need(o&&o.existingWordId===e.id&&o.pos===x.originalPos&&o.meaningKo===x.originalMeaningKo&&o.grade===x.priorGrade&&eq(o.collocation,x.originalCollocation)&&eq(o.example,x.originalExample),"proposal original");
if(x.context){src(x.context);need(!e.sources.some(s=>s.publisher===x.context.publisher),"proposal context independence");proposalContexts++}
need(x.gradeProposal===(x.context?"W1":"D")&&str(x.note)&&x.assignedSenseId===null&&x.applied===false&&hold(x),"proposal HOLD");}}
need(slots===11&&contexts===8&&proposals===4&&proposalContexts===1&&eq(D.metrics,{words:8,senses:11,first100NewRechecks:4,newLinkedWords:4,newLinkedSenses:7,contextSupported:8,proposalLexicalRechecks:4,proposalContextSupported:1,fullFieldPass:0,releaseReady:0}),"direct metrics");
need(D.sourceAttempts.length===3&&D.sourceAttempts.every(s=>s.counted===false&&s.access!=="body"),"failed sources not counted");
const out=project(L,D,PINS);need(eq(out,N),"ledger projection parity");need(csv(N)===a.storedCsv,"CSV parity");
need(N.rows.length===500&&new Set(N.rows.map(r=>r.id)).size===500&&new Set(N.rows.flatMap(r=>r.senses.map(s=>s.id))).size===616&&N.proposals.length===25&&N.rows.every(r=>hold(r)&&r.aiQCPassProposed===false&&r.permanentIdAllocated===false&&r.senses.every(nil)),"cumulative HOLD");
const q=queue(N,O,D,PINS);need(eq(q,a.queue),"queue parity");need(q.metrics.first100TargetedCumulative===20&&q.metrics.unlinkedWords===367&&q.metrics.unlinkedSenses===459&&q.metrics.partialUnlinked===96&&q.slots.every(s=>hold(s)&&nil(s)&&s.permanentIdAllocated===false),"queue metrics");
return {direct:D.metrics,ledger:N.metrics,queue:q.metrics}
}
function csv(d){const q=v=>{const s=String(v);if(/^[=+\-@\t\r\n]/.test(s))throw Error("CSV formula");return '"'+s.replace(/"/g,'""')+'"'};return [["id","headword","senseId","pos","priorGrade","directFollowupLinked","editorialPass","reviewerPass","disposition","releaseReady"],...d.rows.flatMap(r=>r.senses.map(s=>[r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]))].map(x=>x.map(q).join(",")).join("\n")+"\n"}
function inputs(){const j={},blobs={};for(const n of Object.keys(PINS)){const b=fs.readFileSync(path.join(__dirname,'..',n));blobs[n]=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');j[n]=n.endsWith('.csv')?b.toString('utf8'):JSON.parse(b)}return {blobs,C:j['catalog500.json'],Q:j['qc-new400-content.json'],L:j['release-adr027/catalog500-disposition-v0513.json'],O:j['release-adr027/remaining-qc-v0513.json'],D:j['release-adr027/qc-direct-v0514.json'],N:j['release-adr027/catalog500-disposition-v0514.json'],storedCsv:j['release-adr027/catalog500-disposition-v0514.csv'],queue:JSON.parse(fs.readFileSync(path.join(__dirname,'remaining-qc-v0514.json'),'utf8'))}}
module.exports={inputs,validate,project,queue,csv};
if(require.main===module){try{const m=validate(inputs());if(process.argv.includes('--release'))throw Error('release gate remains locked');console.log(JSON.stringify(m))}catch(e){console.error(e.message);process.exitCode=1}}
