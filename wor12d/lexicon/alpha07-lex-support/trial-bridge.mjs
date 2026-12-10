// ALPHA07: browser-compatible bridge for EXACT PR80, isolated non-user trial only.
// This module never opens storage, reads a clock, computes FSRS/rewards, or admits a live record.
export const PROFILE='alpha07-pr80-internal-trial-v1';
export const PACKAGE_SHA256='aaf7a153d5727c9f19b57de186bbe5cfec59d3cfd75c5fd83e9f2d84686d0e25';
export const ADMISSION='ALPHA07_INTERNAL_NON_USER_TRIAL_ONLY';
const ok=(v,m)=>{if(!v)throw Error(m)};
const canon=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canon).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}';
const sha=async bytes=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const encode=v=>new TextEncoder().encode(canon(v));
const copy=v=>structuredClone(v);
export async function openTrial(bytes,admission){
 ok(admission&&admission.mode==='internal-non-user-test'&&admission.profile===PROFILE&&admission.admission===ADMISSION&&admission.userRecords===false,'trial-admission-HOLD');
 if(admission.externalHosting!==false){
  ok(admission.externalHosting===true && import.meta.env?.MODE==="device-review" &&
    location.protocol==="https:" && location.origin===import.meta.env.VITE_DEVICE_REVIEW_ORIGIN,"origin-HOLD");
  const response=await fetch("/__review",{cache:"no-store",redirect:"error",credentials:"same-origin"});
  ok(response.status===204 && response.headers.get("X-Review-Profile")===PROFILE,"private-access-HOLD");
 }
 ok(bytes instanceof Uint8Array&&bytes.byteLength===168498,'package-size');
 const snapshot=Uint8Array.from(bytes);
 ok(await sha(snapshot)===PACKAGE_SHA256,'package-digest');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(snapshot));
 ok(p.version==='alpha06-pilot-content-v1'&&p.activation===false&&p.releaseEligible===false&&p.userRecords==='DISABLED'&&p.runtimeCardCount===0&&p.cards.length===24&&p.policy.automaticGrading===false,'package-scope');
 const map=new Map();
 for(const row of p.cards){const c=row.content,i=c.identity;
  ok(await sha(encode(c))===row.contentSha256,'card-digest');
  ok(i.activation===false&&i.promptKind==='recognition'&&i.proposedCardContentRevision===1&&/^crd_a10600000000[0-9a-f]{4}$/.test(i.provisionalCardId)&&!map.has(i.provisionalCardId),'card-identity');
  map.set(i.provisionalCardId,row);
 }
 ok(new Set([...map.values()].map(r=>r.content.identity.senseId)).size===24&&[...map.values()].reduce((n,r)=>n+r.content.reveal.answerExamplesKo.length,0)===63,'catalog-count');
 const binding=r=>({profile:PROFILE,packageSha256:PACKAGE_SHA256,lexemeId:r.content.identity.lexemeId,senseId:r.content.identity.senseId,cardId:r.content.identity.provisionalCardId,promptKind:r.content.identity.promptKind,contentRevision:r.content.identity.proposedCardContentRevision,lexicalDraftRevision:r.content.identity.lexicalDraftRevision,contentSha256:r.contentSha256,assessment:p.policy.assessment});
 return Object.freeze({
  profile:PROFILE,packageSha256:PACKAGE_SHA256,mode:'internal-non-user-test',
  // Binding list for owner-created isolated test state. NOT an existing synthetic catalog.
  bindings:()=>copy([...map.values()].map(binding)),
  begin(cardId){
   const row=map.get(cardId);ok(row,'unknown-card');
   let phase='RECALL',intent=null;const c=row.content;
   const view=()=>copy({phase,binding:binding(row),cue:c.cue,instructionKo:p.policy.instructionKo,...(phase==='RECALL'?{revealLabelKo:p.policy.revealLabelKo}:{reveal:c.reveal,...(phase==='REVEALED'?{choices:p.policy.choices}:{selfReport:intent.grade})}),recorded:false,automaticGrading:false});
   return Object.freeze({view,reveal(){ok(phase==='RECALL','reveal-phase');phase='REVEALED';return view();},
    selfReport(grade){ok(phase==='REVEALED','self-report-phase');ok(grade==='again'||grade==='good','explicit-choice');intent={kind:'INTERNAL_TRIAL_SELF_REPORT_INTENT',...binding(row),grade,recorded:false};phase='SELF_REPORTED';return copy(intent);}});
  }
 });
}
export function exportProduction(){throw Error('release-activation-HOLD')}
