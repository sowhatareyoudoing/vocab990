// ARCH-05 B exact shared wire; synthetic Node-only, fixed public role keys.
import {createPublicKey} from "node:crypto";
import {buildCatalog} from "../../../core/domain.mjs";
import {canonical,hash,sha256,encodeContent,decodeContent,initialProjection,stageManifest,ROLES} from "../../../learning/revision-manifest.mjs";
import {classifySynthetic} from "../../../lexicon/synthetic-revision-evidence.mjs";
import {FIXTURES} from "../core-loop/content.mjs";
const ok=(p,m)=>{if(!p)throw Error(m);};
const clone=structuredClone;
export const PUBLIC_DER=Object.freeze({"04":"302a300506032b65700321008a88e3dd7409f195fd52db2d3cba5d72ca6709bf1d94121bf3748801b40f6f5c","03":"302a300506032b65700321008139770ea87d175f56a35466c34c7ecccb8d8a91b4ee37a25df60f5b8fc9b394","01":"302a300506032b6570032100ed4928c628d1c2c6eae90338905995612959273a5c63f93636c14614ac8737d1","00":"302a300506032b6570032100ca93ac1705187071d67b83c7ff0efe8108e8ec4530575d7726879333dbdabe7c"});
const trust=Object.freeze(Object.fromEntries(ROLES.map(r=>[r,createPublicKey({key:Buffer.from(PUBLIC_DER[r],"hex"),format:"der",type:"spki"}).export({format:"pem",type:"spki"})])));
const sort=(a,b)=>a<b?-1:a>b?1:0;
export const genesisCards=()=>{
 const cards=FIXTURES.map(({prompt,answer,status,...card})=>encodeContent(card,{cue:prompt,answer,acceptedAnswers:[answer],displayNote:""}));
 // Additional test-only production sibling of the first recognition card.
 const b=decodeContent(cards[0]);
 cards.push(encodeContent({...b.card,cardId:"crd_0000000000000100",promptKind:"production"},{cue:b.content.answer,answer:b.content.cue,acceptedAnswers:[b.content.cue],displayNote:""}));
 return cards.sort((a,b)=>sort(decodeContent(a).card.cardId,decodeContent(b).card.cardId));
};
const digestOk=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const previousReceiptBoundary=s=>s.revisions.at(-1)?.boundary??"0".repeat(64);
export const contentProjection=s=>({cards:s.cards.slice().sort((a,b)=>sort(decodeContent(a).card.cardId,decodeContent(b).card.cardId)),states:Object.values(s.states).sort((a,b)=>sort(a.cardId,b.cardId)),usedCardIds:s.usedCardIds.slice().sort(sort),usedSenseIds:s.usedSenseIds.slice().sort(sort)});
export const activeCatalog=s=>buildCatalog(s.cards.map(x=>decodeContent(x).card));
export const projection=s=>initialProjection({cards:s.cards,states:Object.values(s.states),nowMs:s.lastCommandAtMs??0});
const idDomain=(v,p)=>typeof v==="string"&&new RegExp("^"+p+"_0{12}[0-9a-f]{4}$").test(v)&&v.length===20;
function restricted(v){
 if(v===null||typeof v==="boolean"||typeof v==="string")return;
 if(typeof v==="number"){ok(Number.isSafeInteger(v)&&!Object.is(v,-0),"canonical-integer");return;}
 if(!Array.isArray(v))ok(v&&Object.getPrototypeOf(v)===Object.prototype,"canonical-type");for(const x of Object.values(v))restricted(x);
}
const profile=Object.freeze({gradeRuleBefore:"binary-self-report-v1",gradeRuleAfter:"binary-self-report-v1",recallMediaBefore:"none",recallMediaAfter:"none"});
export function buildEvidence(s,m,reasons,priorJournalBoundary){
 canonical(m);restricted(m);ok(digestOk(priorJournalBoundary)&&digestOk(previousReceiptBoundary(s)),"boundary-shape");ok(Array.isArray(m.changes)&&Array.isArray(reasons)&&reasons.length===m.changes.length,"evidence-count");
 const evidence=m.changes.map((c,i)=>{
  for(const v of [decodeContent(c.beforeBytes),decodeContent(c.afterBytes)]){restricted(v);ok(idDomain(v.card.lexemeId,"lex")&&idDomain(v.card.senseId,"sen")&&idDomain(v.card.cardId,"crd"),"synthetic-id-domain");}
  return classifySynthetic({beforeBytes:c.beforeBytes,afterBytes:c.afterBytes,decision:c.classification,reason:reasons[i],...profile});
 });
 const bundle={version:"arch05-synthetic-evidence-v1",mode:"synthetic-test",aggregateRevision:s.revision,aggregateDigest:hash({pin:s.pin,commands:s.commands}),manifestDigest:hash(m),previousReceiptBoundary:previousReceiptBoundary(s),priorJournalBoundary,profile,evidence};canonical(bundle);restricted(bundle);return canonical(bundle);
}
export const evidenceLabel=bytes=>"arch05-evidence-sha256:"+sha256(bytes);
export function applyRevision(s,c,now,priorJournalBoundary){
 ok(!s.revisions.some(x=>x.receipt.decisionId===c.manifest?.decisionId),"duplicate-revision-history");
 ok(typeof c.evidenceBytes==="string"&&Buffer.byteLength(c.evidenceBytes,"utf8")<=2000000,"evidence-size");
 const e=JSON.parse(c.evidenceBytes);ok(Array.isArray(e.evidence)&&canonical(e)===c.evidenceBytes,"evidence-canonical");
 ok(buildEvidence(s,c.manifest,e.evidence.map(x=>x.reason),priorJournalBoundary)===c.evidenceBytes,"evidence-binding");
 ok(Array.isArray(c.approvals)&&c.approvals.every(a=>a.evidence===evidenceLabel(c.evidenceBytes)),"approval-evidence-binding");
 // Independent, ever-used registry survives each freshly seeded one-decision source projection.
 for(const ch of c.manifest.changes){if(ch.classification==="MATERIAL"){
  const v=decodeContent(ch.afterBytes).card;
  ok(!s.usedCardIds.includes(v.cardId),"retired-card-reuse");
  if(ch.materialKind==="meaning")ok(!s.usedSenseIds.includes(v.senseId),"retired-sense-reuse");
 }}
 const base=projection(s),p=stageManifest({snapshot:base,genesis:base,manifest:c.manifest,approvals:c.approvals,trust,expectedRevision:0,nowMs:now});
 ok(p.rewardEvent===null&&["staged","unchanged"].includes(p.status),"revision-result");
 let archive=[];
 if(p.status==="staged"){
  const h=p.next.history.at(-1);archive=clone(h.archive);
  s.cards=clone(p.next.cards);s.states=Object.fromEntries(p.next.states.map(x=>[x.cardId,clone(x)]));
  s.usedCardIds=[...new Set([...s.usedCardIds,...p.next.usedCardIds])].sort();s.usedSenseIds=[...new Set([...s.usedSenseIds,...p.next.usedSenseIds])].sort();
  s.pending=null; // conservative invalidation even when another card is pending
 }
 const receipt={version:"arch05-revision-receipt-v1",decisionId:c.manifest.decisionId,status:p.status,aggregateRevision:s.revision+1,baseAggregateDigest:hash({pin:s.pin,commands:s.commands}),previousReceiptBoundary:previousReceiptBoundary(s),priorJournalBoundary,manifestDigest:hash(c.manifest),evidenceDigest:sha256(c.evidenceBytes),approvalDigest:hash(c.approvals.slice().sort((a,b)=>sort(a.role,b.role))),acceptedAtMs:now,nextContentDigest:hash(contentProjection(s)),archiveDigest:hash(archive)};
 s.revisions.push({receipt,boundary:hash(receipt),archive});
 return s;
}
