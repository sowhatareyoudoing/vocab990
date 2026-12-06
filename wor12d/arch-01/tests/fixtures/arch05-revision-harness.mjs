import {createPrivateKey,sign} from "node:crypto";
import {plan} from "../../src/arch05-revision/transaction.mjs";
import {projection,buildEvidence,evidenceLabel} from "../../src/arch05-revision/contract.mjs";
import {decodeContent,encodeContent,hash,sha256,approvalMessage,ROLES,MANIFEST_VERSION} from "../../../learning/revision-manifest.mjs";
export const T=Date.parse("2026-12-05T00:00:00+09:00");
const testKey=i=>createPrivateKey({key:Buffer.concat([Buffer.from("302e020100300506032b657004220420","hex"),Buffer.alloc(32,i+1)]),format:"der",type:"pkcs8"});
export function approvalsFor(manifest,bytes){return ROLES.map((role,i)=>({role,evidence:evidenceLabel(bytes),signature:sign(null,Buffer.from(approvalMessage(role,hash(manifest),evidenceLabel(bytes))),testKey(i)).toString("hex")}));}
export function signed(s,changes,decisionId,commandId,boundary){
 const manifest={version:MANIFEST_VERSION,mode:"synthetic-test",decisionId,baseRevision:0,baseDigest:hash(projection(s)),changes};
 const evidenceBytes=buildEvidence(s,manifest,changes.map(()=>"synthetic evidence only"),boundary);
 return {id:commandId,kind:"revision",manifest,approvals:approvalsFor(manifest,evidenceBytes),evidenceBytes};
}
export function change(beforeBytes,patch,classification="COMPATIBLE",materialKind=null){
 const b=decodeContent(beforeBytes),a={card:{...b.card,...patch.card},content:{...b.content,...patch.content}};
 const afterBytes=encodeContent(a.card,a.content);return {classification,materialKind,beforeBytes,afterBytes,beforeDigest:sha256(beforeBytes),afterDigest:sha256(afterBytes)};
}
export async function harness(db,initial){
 let s=initial??await db.init(),now=T,i=0;const id=p=>p+"_"+(++i).toString(16).padStart(16,"0"),make=(kind,fields={})=>({id:id("cmd"),kind,...fields});
 const commit=async(c,expected=s.revision)=>{const r=await db.execute(expected,c);s=r.snapshot;return r;};
 const doIt=(kind,fields)=>commit(make(kind,fields));
 const prep=async()=>{const cardId=plan(s,now).next;if(!s.exposed.includes(cardId))await doIt("expose",{cardId});await doIt("prepare",{cardId,unaided:true});};
 const bytes=cardId=>s.cards.find(x=>decodeContent(x).card.cardId===cardId);
 const recall=(grade="again")=>make("recall",{attemptId:s.pending.id,event:{eventId:id("evt"),cardId:s.pending.cardId,contentRevision:decodeContent(bytes(s.pending.cardId)).card.contentRevision,occurredAtMs:now,grade}});
 const revision=async(changes,boundary)=>signed(s,changes,id("rev"),id("cmd"),boundary??(await db.receipt()).boundary);
 const world=payload=>{const c=make("world",{expectedWorldRevision:s.world.revision,payload});c.payload={...payload,commandId:c.id};return c;};
 return {get s(){return s;},set s(v){s=v;},get now(){return now;},set now(v){now=v;},id,make,commit,doIt,prep,recall,revision,bytes,world};
}
