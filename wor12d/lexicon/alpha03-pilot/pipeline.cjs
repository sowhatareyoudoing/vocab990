'use strict';
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {wire,verifyPinned}=require('../web-preview01/pipeline.cjs');
const fs=require('node:fs'),path=require('node:path');
const ok=(p,m)=>{if(!p)throw Error(m)};
const exact=(x,k)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const digest=x=>hash(canonical(x));
const F=['headword','pos','senseScopeKo','meaningKo','exampleEn','exampleKo'];
const read=n=>fs.readFileSync(path.resolve(__dirname,n));
// Repository-pinned pilot evidence, not a cryptographic signature or external trust authority.
// Allow selection/reordering only, never a different reservation or a caller-authored review.
const pinnedManifest=JSON.parse(read('manifest.json'));
const pinned=n=>verifyPinned(read(n),pinnedManifest.files[n]);
const ordered=x=>({...x,records:x.records.slice().sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)});
const samePinned=(x,n)=>canonical(ordered(x))===canonical(ordered(pinned(n)));

const text=s=>typeof s==='string'&&s.isWellFormed()&&s.length>0&&s.length<=500&&s===s.trim()&&!/[\u0000-\u001f\u007f]/u.test(s);
const norm=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const unique=(xs,k)=>{const m=new Map();for(const x of xs){ok(!m.has(x[k]),'duplicate-'+k);m.set(x[k],x);}return m;};
function validateRights(s,r){
 ok(r.sourceKey===s.sourceKey&&r.origin==='AI_ORIGINAL_AUTHORING_DECLARATION_NOT_INDEPENDENTLY_CERTIFIED'&&Array.isArray(r.externalSources)&&r.externalSources.length===0,'source-rights');
 ok(r.rightsStatus==='HOLD'&&r.independentHuman==='NOT_RUN'&&r.license.status==='NOT_ESTABLISHED'&&r.license.evidence===null,'rights-hold');
 ok(Object.keys(r.legalPermissions).sort().join('|')==='acquisition|appDistribution|derivativeProduction|internalResearch'&&Object.values(r.legalPermissions).every(x=>x==='UNKNOWN'),'legal-clearance');
 ok(r.projectApproval.internalAuthoring==='APPROVED_7474524869'&&r.projectApproval.internalReview==='APPROVED_7474524869'&&r.projectApproval.externalHosting==='NOT_APPROVED'&&r.projectApproval.commercialRelease==='NOT_APPROVED'&&r.pronunciation.status==='NOT_RUN','approval-scope');
}
function build(s,reg,r,review){
 ok(exact(s,['schemaVersion','sourceKey','authoring','records'])&&s.schemaVersion===1&&s.sourceKey==='alpha03-original-general-english-20261207-v1'&&s.authoring.actor==='ChatGPT AI / WOR12D 04'&&s.authoring.human==='NOT_RUN'&&Array.isArray(s.authoring.externalInputs)&&s.authoring.externalInputs.length===0,'source-scope');
 validateRights(s,r);
 ok(canonical(r)===canonical(pinned('rights.json')),'pinned-rights');
 const {records:ignored,...sourceMeta}=s,{records:priorIgnored,...originalMeta}=pinned('authoring.json');
 ok(canonical(sourceMeta)===canonical(originalMeta),'pinned-source-metadata');
 ok(reg.schemaVersion===1&&reg.namespace==='a10300000000'&&Array.isArray(reg.records)&&reg.records.length===24,'registry-scope');
 ok(samePinned(reg,'id-registry.json'),'immutable-id-reservation');
 const ids=unique(reg.records,'key');unique(reg.records,'lexemeId');unique(reg.records,'senseId');
 for(const i of reg.records)ok(exact(i,['key','lexemeId','senseId','headword','pos','status','activation'])&&/^lex_a10300000000[0-9a-f]{4}$/.test(i.lexemeId)&&/^sen_a10300000000[0-9a-f]{4}$/.test(i.senseId)&&i.status==='PERMANENT_RESERVED_INTERNAL'&&i.activation===false,'id-scope');
 ok(review.sourceKey===s.sourceKey&&review.reviewer==='ChatGPT AI / same author, non-independent self-review'&&review.status==='COMPLETED_SELF_REVIEW_ONLY'&&review.human==='NOT_RUN'&&review.independentAI==='NOT_RUN'&&Array.isArray(review.records)&&review.records.length===24,'review-scope');
 ok(samePinned(review,'ai-self-review.json'),'pinned-review-evidence');
 const rev=unique(review.records,'key');
 ok(Array.isArray(s.records)&&s.records.length>=1&&s.records.length<=24,'bounded-batch-size');
 unique(s.records,'key');const seen=new Set(),examples=new Set();
 const sorted=s.records.slice().sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 const records=sorted.map(x=>{
  ok(exact(x,['key',...F,'pronunciation','cefr','frequency'])&&F.every(k=>text(x[k]))&&/^[a-z]+$/.test(x.headword)&&['noun','verb','adjective','adverb'].includes(x.pos)&&x.key.startsWith(x.headword+'.'+x.pos+'.'),'entry-shape');
  ok(/[\uac00-\ud7a3]/u.test(x.senseScopeKo)&&/[\uac00-\ud7a3]/u.test(x.meaningKo)&&/[\uac00-\ud7a3]/u.test(x.exampleKo)&&/^[A-Z][^!?]*[.!?]$/u.test(x.exampleEn),'language-shape');
  ok(x.pronunciation===null&&x.cefr===null&&x.frequency===null,'unsupported-enrichment');
  ok(!seen.has(norm(x.headword))&&!examples.has(norm(x.exampleEn)),'duplicate-content');seen.add(norm(x.headword));examples.add(norm(x.exampleEn));
  const i=ids.get(x.key),v=rev.get(x.key);
  ok(i&&i.headword===x.headword&&i.pos===x.pos,'identity-binding');
  ok(v&&v.sourceRecordSha256===digest(x)&&v.releaseStatus==='HOLD'&&text(v.note)&&exact(v.fields,F),'stale-review');
  for(const k of F)ok(v.fields[k].sha256===digest(x[k])&&v.fields[k].status==='SELF_REVIEW_ACCEPTED_FOR_INTERNAL_DRAFT','field-review');
  return {lexemeId:i.lexemeId,senseId:i.senseId,identityStatus:i.status,contentRevision:1,headword:x.headword,pos:x.pos,senseScopeKo:x.senseScopeKo,meaningKo:x.meaningKo,example:{en:x.exampleEn,ko:x.exampleKo},pronunciation:null,cefr:null,frequency:null,source:{sourceKey:s.sourceKey,locator:x.key,recordSha256:digest(x)},fieldReview:Object.fromEntries(F.map(k=>[k,{valueSha256:digest(x[k]),sourceKey:s.sourceKey,locator:x.key+'.'+k,rights:'HOLD',automated:'STRUCTURAL_VALIDATION_ONLY',ai:v.fields[k].status,human:'NOT_RUN'}])),rights:'HOLD',releaseStatus:'HOLD',activation:false};
 });
 const catalog={schemaVersion:1,profile:'alpha03-general-lex-pilot-v1',mode:'internal-research',releaseEligible:false,externalHosting:'HOLD',independentHuman:'NOT_RUN',records};
 const packets=[];for(let i=0;i<records.length;i+=6){const body={schemaVersion:1,index:i/6,status:'HOLD',sourceKey:s.sourceKey,records:records.slice(i,i+6).map(x=>({lexemeId:x.lexemeId,senseId:x.senseId,headword:x.headword,pos:x.pos,senseScopeKo:x.senseScopeKo,meaningKo:x.meaningKo,example:x.example,fieldReview:x.fieldReview,source:x.source,status:'HOLD'}))};packets.push({packetId:'packet-'+digest(body),...body});}
 return {catalog,packets};
}
function exportInternal(s,reg,r,review,mode){ok(mode==='internal-research','release-host-activation-HOLD');return wire(build(s,reg,r,review).catalog)}
function load(){const m=JSON.parse(read('manifest.json')),d=Object.fromEntries(Object.entries(m.files).map(([n,p])=>[n,verifyPinned(read(n),p)]));return {m,d}}
module.exports={build,exportInternal,load};
if(require.main===module){const {d}=load(),args=['authoring.json','id-registry.json','rights.json','ai-self-review.json'].map(n=>d[n]),x=build(...args);ok(wire(x.catalog).equals(read('catalog.json'))&&wire(x.packets).equals(read('review-packets.json')),'reproduction');ok(exportInternal(...args,'internal-research').equals(read('catalog.json')),'export');console.log('ALPHA03_LEX_REPRODUCED 24 words / 24 senses / 144 fields / 4 packets / release HOLD');}
