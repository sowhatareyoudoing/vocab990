'use strict';
// Only canonical/hash are reused from the exact historical ADR028 module.
// No old genesis, dictionary, corpus or review records are loaded here.
const {canonical,hash}=require('./vendor/replay-genesis.cjs');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const ok=(x,m)=>{if(!x)throw Error(m)};
const exact=(o,ks)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const digest=x=>hash(canonical(x));
const norm=x=>x.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
const id=n=>(0x2000+n).toString(16).padStart(16,'0');
const word=s=>typeof s==='string'&&s.isWellFormed()&&s.length>0&&s.trim()===s&&!/[\u0000-\u001f\u007f]/u.test(s);
function build(source,rights){
 ok(exact(source,['schemaVersion','sourceKey','authoring','records'])&&source.schemaVersion===1&&word(source.sourceKey),'source-shape');
 ok(source.authoring.actor==='ChatGPT AI, WOR12D 04'&&source.authoring.humanReview==='NOT_RUN'&&Array.isArray(source.authoring.externalInputs)&&source.authoring.externalInputs.length===0,'source-provenance');
 ok(rights.sourceKey===source.sourceKey&&rights.sourceType==='INDEPENDENT_FACTUAL_PAIR_AUTHORING'&&rights.effectiveStatus==='HOLD_EXTERNAL_AND_RELEASE'&&rights.humanReview==='NOT_RUN'&&rights.releaseRights==='HOLD','rights-scope');
 ok(rights.projectApproval.internalAuthoring==='APPROVED_7473333658'&&['externalHostCopy','externalTransmission','commercialRelease'].every(k=>rights.projectApproval[k]==='NOT_APPROVED')&&rights.license.status==='PROPOSED_NOT_EXECUTED'&&rights.license.evidence===null,'approval-scope');
 ok(Object.keys(rights.legalPermissions).sort().join('|')==='acquisition|appDistribution|derivativeProduction|internalResearch'&&Object.values(rights.legalPermissions).every(x=>x==='UNKNOWN'),'unverified-rights');
 ok(Array.isArray(source.records)&&source.records.length===12,'bounded-pilot-size');
 const seen=new Set(),ko=new Set();
 const records=source.records.map((x,i)=>{
 ok(exact(x,['number','headword','meaningKo','pos','scope'])&&x.number===i+1&&x.pos==='numeral'&&x.scope==='standalone-cardinal-number-name'&&word(x.headword)&&word(x.meaningKo)&&/^[a-z]+$/.test(x.headword)&&/^[가-힣]+$/u.test(x.meaningKo),'row-shape');
 const h=norm(x.headword),k=norm(x.meaningKo);ok(!seen.has(h)&&!ko.has(k),'duplicate-normalized-pair');seen.add(h);ko.add(k);
 return {lexemeId:'lex_'+id(x.number),senseId:'sen_'+id(x.number),cardId:'crd_'+id(x.number),promptKind:'recognition',contentRevision:1,prompt:x.headword,answer:x.meaningKo,status:'SYNTHETIC_TEST'};
 });
 const fixture={schemaVersion:1,mode:'synthetic-test',profile:'pwa-preview-numerals-v1',partition:'web-preview01-numerals-memory-v1',usage:'PREVIEW_CANDIDATE_INTERNAL_ONLY',releaseEligible:false,externalHosting:'HOLD',commercialRights:'HOLD',independentHuman:'NOT_RUN',records};
 const rows=source.records.map((x,i)=>({cardId:records[i].cardId,sourceKey:source.sourceKey,locator:'records['+i+']',sourceRecordSha256:digest(x),fields:Object.fromEntries(['headword','meaningKo','pos','scope'].map(k=>[k,{sha256:digest(x[k]),status:'HOLD',human:'NOT_RUN'}])),missingReleaseFields:['ipa','stress','variants','grammar','collocations','examples','translation','frequency','difficulty','media'],status:'HOLD',releaseEligible:false}));
 const packets=Array.from({length:2},(_,i)=>{const body={schemaVersion:1,index:i,sourceKey:source.sourceKey,status:'HOLD',fields:rows.slice(i*6,i*6+6)};return {packetId:'packet-'+digest(body),...body}});
 return {fixture,rows,packets};
}
const wire=x=>Buffer.from(JSON.stringify(x,null,2)+'\n','utf8');
function exportCandidate(source,rights,mode){
 ok(mode==='internal-preview-candidate','release-or-hosting-HOLD');
 return wire(build(source,rights).fixture);
}
function verifyPinned(bytes,meta){ok(Buffer.isBuffer(bytes)&&bytes.length===meta.bytes&&hash(bytes)===meta.sha256,'exact-byte-pin');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
module.exports={build,wire,exportCandidate,verifyPinned};
if(require.main===module){
 const root=__dirname,read=n=>readFileSync(path.join(root,n)),m=JSON.parse(read('manifest.json'));
 const source=verifyPinned(read(m.files.source.file),m.files.source),rights=verifyPinned(read(m.files.rights.file),m.files.rights);
 const x=build(source,rights);const b=exportCandidate(source,rights,'internal-preview-candidate');
 ok(b.equals(read('fixture.json'))&&hash(b)===m.files.fixture.sha256,'fixture-reproduction');
 ok(canonical(x.rows)===canonical(m.rows)&&canonical(x.packets)===canonical(m.packets),'review-reproduction');
 console.log('PREVIEW pipeline reproduced 12 records / 2 review packets / host and release HOLD');
}
