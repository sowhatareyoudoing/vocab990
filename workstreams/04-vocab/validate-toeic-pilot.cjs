"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {parseStrict}=require("./validate-v02.cjs");
const load=n=>parseStrict(fs.readFileSync(path.join(__dirname,n),"utf8"));
const blob=raw=>crypto.createHash("sha1").update("blob "+Buffer.byteLength(raw)+"\0").update(raw).digest("hex");
const ok=(v,m)=>{if(!v)throw Error(m)};
const str=x=>typeof x==="string"&&x.trim().length>0;
const uniq=x=>new Set(x).size===x.length;
const domains={ETS:"www.kr.ets.org","American Heritage Dictionary":"www.ahdictionary.com",Collins:"www.collinsdictionary.com",CFPB:"www.consumerfinance.gov","Virginia General Assembly":"law.lis.virginia.gov","Library of Congress":"guides.loc.gov"};
function deriveGrade(e){const full=e.filter(x=>x.accessStatus==="full-body");if(full.some(x=>x.kind==="official-sample"))return "T";if(!full.some(x=>x.kind==="dictionary"))return "U";const n=new Set(full.filter(x=>x.kind==="workplace").map(x=>x.documentGroup)).size;return n>=2?"W2":n===1?"W1":"D"}
function validate(p,a,d,expectedBlob){
 try{
 ok(p?.format==="VOCAB990_TOEIC_SENSE_PILOT"&&a?.format==="VOCAB990_TOEIC_GAP_SCREEN","format");
 ok(p.baseCatalogVersion===d.catalogVersion&&a.baseCatalogVersion===d.catalogVersion&&p.baseCatalogBlob===expectedBlob&&a.baseCatalogBlob===expectedBlob,"base identity");
 ok(p.status==="staging-proposals-only"&&Array.isArray(p.proposals)&&p.proposals.length>0,"staging");
 const words=new Map(d.entries.map(x=>[x.headword,x])),ids=new Set(),proposalMap=new Map();
 for(const r of p.proposals){
 ok(r&&str(r.proposalId)&&!ids.has(r.proposalId),"duplicate proposal");ids.add(r.proposalId);proposalMap.set(r.proposalId,r);
 ok(str(r.headword)&&r.headword===r.headword.normalize("NFKC").trim().toLowerCase()&&r.assignedSenseId===null,"no permanent assignment");
 const w=words.get(r.headword);
 ok(r.existingWordId===(w?.id??null)&&JSON.stringify(r.existingSenseIds)===JSON.stringify(w?.senses.map(s=>s.id)??[])&&r.action===(w?"propose-sense-or-context-expansion":"new-headword-candidate"),"word/sense identity");
 ok(["noun","verb","adjective","adverb"].includes(r.pos)&&str(r.meaningKo)&&/^\/[^/\n]+\/$/.test(r.ipaUS)&&str(r.ipaStatus)&&str(r.pattern),"sense fields");
 for(const k of ["collocation","example"])ok(str(r[k]?.en)&&str(r[k]?.ko),"content");
 ok(r.example.rights==="original"&&str(r.paraphrase?.en)&&str(r.paraphrase?.scope),"rights/paraphrase");
 ok(r.qc==="review-needed"&&r.priority==="pending"&&r.trueToeicFrequency===null&&r.ngslRank===null&&r.tslRank===null&&r.privateReference==="not-run","unverified claim");
 ok(Array.isArray(r.evidence)&&r.evidence.length>0,"evidence");
 for(const e of r.evidence){
 ok(e&&str(e.url)&&Object.hasOwn(domains,e.publisher)&&new URL(e.url).protocol==="https:"&&new URL(e.url).hostname===domains[e.publisher]&&e.documentGroup===e.url&&str(e.locator)&&str(e.note)&&str(e.sourceVersion)&&str(e.rights)&&/^\d{4}-\d{2}-\d{2}$/.test(e.accessed),"source identity");
 ok(["dictionary","dictionary-partial","workplace","official-sample"].includes(e.kind)&&["full-body","excerpt"].includes(e.accessStatus),"source status");
 if(e.kind==="official-sample")ok(e.publisher==="ETS"&&e.visualCheck===true&&["choice","question","passage"].includes(e.role)&&e.accessStatus==="full-body","ETS observation");
 if(e.kind==="dictionary-partial")ok(e.accessStatus==="excerpt","partial access");
 if(e.kind==="dictionary")ok(["American Heritage Dictionary","Collins"].includes(e.publisher)&&e.accessStatus==="full-body","dictionary");
 if(e.kind==="workplace")ok(!["ETS","American Heritage Dictionary","Collins"].includes(e.publisher),"workplace type");
 }
 ok(r.grade===deriveGrade(r.evidence),"grade evidence mismatch");
 }
 ok(Array.isArray(a.entries)&&a.entries.length===d.entries.length&&uniq(a.entries.map(r=>r.wordId)),"screen coverage");
 for(const r of a.entries){
 const w=words.get(r.headword);
 ok(w&&w.id===r.wordId&&JSON.stringify(r.existingSenses)===JSON.stringify(w.senses.map(s=>({id:s.id,pos:s.pos,meaningKo:s.meaningKo})))&&str(r.focus),"screen identity");
 ok(Array.isArray(r.pilotProposalIds)&&uniq(r.pilotProposalIds)&&r.pilotProposalIds.every(id=>proposalMap.get(id)?.existingWordId===w.id),"screen link");
 ok(JSON.stringify([...r.pilotProposalIds].sort())===JSON.stringify(p.proposals.filter(q=>q.existingWordId===w.id).map(q=>q.proposalId).sort()),"screen completeness");
 ok(r.trueToeicFrequency===null&&r.privateReference==="not-run","screen claim");
 }
 return [];
 }catch(e){return [e.message]}
}
function inputs(){const raw=fs.readFileSync(path.join(__dirname,"catalog-candidate-v02.json"),"utf8");return [load("toeic-sense-pilot-v01.json"),load("toeic-gap-screen-v01.json"),parseStrict(raw),blob(raw)]}
module.exports={validate,inputs,deriveGrade};
if(require.main===module){const args=inputs(),errors=validate(...args);console.log(JSON.stringify({proposals:args[0].proposals.length,screened:args[1].entries.length,errors}));process.exitCode=errors.length?1:0}
