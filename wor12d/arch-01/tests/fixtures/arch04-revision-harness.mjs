import {createPrivateKey,sign} from "node:crypto";
import {initial,stage,plan} from "../../src/arch04-revision/transaction.mjs";
import {projection,buildEvidence,evidenceLabel} from "../../src/arch04-revision/contract.mjs";
import {decodeContent,encodeContent,hash,sha256,approvalMessage,ROLES,MANIFEST_VERSION} from "../../../learning/revision-manifest.mjs";
export const T=Date.parse("2026-12-05T00:00:00+09:00");
export const testKey=i=>createPrivateKey({key:Buffer.concat([Buffer.from("302e020100300506032b657004220420","hex"),Buffer.alloc(32,i+1)]),format:"der",type:"pkcs8"});
export function signed(s,changes,decisionId,commandId){
 const manifest={version:MANIFEST_VERSION,mode:"synthetic-test",decisionId,baseRevision:0,baseDigest:hash(projection(s)),changes};
 const evidenceBytes=buildEvidence(s,manifest,changes.map(()=>"synthetic evidence only"));
 const approvals=ROLES.map((role,i)=>({role,evidence:evidenceLabel(evidenceBytes),signature:sign(null,Buffer.from(approvalMessage(role,hash(manifest),evidenceLabel(evidenceBytes))),testKey(i)).toString("hex")}));
 return {id:commandId,kind:"revision",manifest,approvals,evidenceBytes};
}
export function change(beforeBytes,patch,classification="COMPATIBLE",materialKind=null){
 const b=decodeContent(beforeBytes),a={card:{...b.card,...patch.card},content:{...b.content,...patch.content}};
 const afterBytes=encodeContent(a.card,a.content);return {classification,materialKind,beforeBytes,afterBytes,beforeDigest:sha256(beforeBytes),afterDigest:sha256(afterBytes)};
}
export function harness(){
 let s=initial(),now=T,i=0;const id=p=>p+"_"+(++i).toString(16).padStart(16,"0");
 const make=(kind,fields={})=>({id:id("cmd"),kind,...fields});
 const commit=(c,expected=s.revision)=>{const r=stage(s,c,expected,now);s=r.snapshot;return r;};
 const doIt=(kind,fields)=>commit(make(kind,fields));
 const prep=()=>{const cardId=plan(s,now).next;if(!s.exposed.includes(cardId))doIt("expose",{cardId});doIt("prepare",{cardId,unaided:true});};
 const recall=(grade="again")=>make("recall",{attemptId:s.pending.id,event:{eventId:id("evt"),cardId:s.pending.cardId,contentRevision:decodeContent(s.cards.find(x=>decodeContent(x).card.cardId===s.pending.cardId)).card.contentRevision,occurredAtMs:now,grade}});
 const revision=changes=>signed(s,changes,id("rev"),id("cmd"));
 return {get s(){return s;},get now(){return now;},set now(v){now=v;},id,make,commit,doIt,prep,recall,revision};
}
