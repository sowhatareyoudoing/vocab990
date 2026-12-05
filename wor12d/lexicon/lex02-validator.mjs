import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual as equal} from 'node:util';
import {validateDraft} from './draft-validator.mjs';
const pins={"pilot":"737a691d62f7857247cd87c0b4bfbee1d5c05383","b0":"34fc3f5aa1483d3ba92eac8c403257d7b08c33c1","b0Ref":"6f21288af91b927ac36398232749e92e794c00a1","b0Path":"workstreams/04-vocab/lexical-engine/production-policy/first-batch-b0/first-batch-drafts-v1.json","catalog":"b1f3f5904f9655f8299f69a2f3e6c3f6f717267e","catalogRef":"31ef6c6563be2b7298d4454601081d5c1897c554","catalogPath":"workstreams/04-vocab/catalog500.json","ngsl":{"version":"1.2","url":"https://www.newgeneralservicelist.com/s/NGSL_12_stats.csv","sha256":"2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44","bytes":62566,"license":"CC BY-SA 4.0"},"cmu":{"version":"cmudict 1.1.3","sha256":"81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22","licenseSha256":"bd4ce8e44170a5f9f481310ca85c51de3c4f851a65e679b40e603b143bd3542a"}};
const expected=[{"id":"draft-legacy-1-1","headword":"confirm","lineNumbers":[24331],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-2-1","headword":"attend","lineNumbers":[6659],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-3-1","headword":"deliver","lineNumbers":[30155],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-4-1","headword":"reservation","lineNumbers":[101359],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-5-1","headword":"customer","lineNumbers":[27820],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-6-1","headword":"meeting","lineNumbers":[77476],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-7-1","headword":"submit","lineNumbers":[117348],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-legacy-8-1","headword":"deadline","lineNumbers":[29050],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":false,"jointMatch":false,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-new-1-1","headword":"water","lineNumbers":[129840],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-new-2-1","headword":"open","lineNumbers":[87178],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-new-3-1","headword":"book","lineNumbers":[13550],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-new-3-2","headword":"book","lineNumbers":[13550],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"},{"id":"draft-new-4-1","headword":"help","lineNumbers":[54346],"segmentMatch":true,"primaryStressMatch":true,"fullStressMatch":true,"jointMatch":true,"variants":"UNKNOWN","posSpecific":"NOT_RUN"}];
const fields=['pos','meaningKo','ipa','stress','variants','grammar','collocations','examples','translation'];
const insist=(ok,reason)=>{if(!ok)throw Error(reason)};
const blob=(bytes)=>createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
function validateMappings(batch,b0){
 const counts=validateDraft(batch);
 insist(equal(counts,{lexemes:12,senses:13,releaseReady:0}),'fixed-count');
 const source=new Map(b0.rows.map(r=>[r.slotId,r]));const used=new Set();
 for(const r of batch.rows.filter(r=>r.origin==='LEGACY_B0')){
  const p=r.provenance; insist(p.ref===pins.b0Ref&&p.path===pins.b0Path&&p.blob===pins.b0,'source-pin');
  insist(!used.has(p.slotId),'duplicate-legacy-slot');used.add(p.slotId);
  const x=source.get(p.slotId);insist(x&&x.wordId===p.wordId&&x.headword===r.headword,'source-identity');
  const d=x.draft;insist(equal([r.pos,r.meaningKo,r.pronunciation.ipa,r.pronunciation.notation,r.grammar,r.collocations,r.examples],[d.pos,d.meaningKo,d.ipaUS,d.ipaNotation,d.grammar,d.collocations,d.examples]),'source-content');
 }
 insist(used.size===8&&source.size===8,'legacy-count');
 return counts;
}
function validateFrozen(pilotBytes,b0Bytes){
 insist(blob(pilotBytes)===pins.pilot,'pilot-blob');
 insist(blob(b0Bytes)===pins.b0,'b0-blob');
 const batch=JSON.parse(pilotBytes),b0=JSON.parse(b0Bytes);validateMappings(batch,b0);return {batch,b0};
}
function validateEvidence(batch,ledger,observations){
 insist(ledger.schemaVersion===1&&ledger.batchBlob===pins.pilot&&equal(ledger.source,pins.cmu),'ledger-pin');
 insist(equal(observations.source,pins.cmu)&&equal(observations.rows,expected),'observation-mismatch');
 insist(Array.isArray(ledger.rows)&&ledger.rows.length===batch.rows.length,'evidence-count');
 for(let i=0;i<batch.rows.length;i++){
  const row=ledger.rows[i],o=expected[i];insist(row.id===batch.rows[i].candidateSenseId&&row.id===o.id&&row.status==='HOLD','evidence-id-status');
  insist(equal(Object.keys(row.fields).sort(),[...fields].sort()),'evidence-fields');
  for(const k of fields){
   const ref=['ipa','stress','variants'].includes(k);
   const status=k==='ipa'?'MECHANICAL_MATCH':k==='stress'?(o.fullStressMatch?'MECHANICAL_MATCH':'MECHANICAL_MISMATCH'):'HOLD';
   insist(equal(row.fields[k],{status,source:ref?'cmudict-1.1.3':null,locator:ref?'cmudict.dict:'+o.lineNumbers[0]:null,independent:'NOT_RUN'}),'field-evidence');
  }
 }
 return {fields:fields.length*batch.rows.length,releaseReady:0};
}
// Research-only package boundary. Not a positive release path; app integration must call this on the lexical payload directory.
function verifyEmptyReleaseDirectory(root){
 insist(lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink(),'payload-directory');
 insist(equal(readdirSync(root),['manifest.json']),'unexpected-payload');
 const p=join(root,'manifest.json');insist(lstatSync(p).isFile()&&!lstatSync(p).isSymbolicLink(),'manifest-type');
 insist(equal(JSON.parse(readFileSync(p,'utf8')),{schemaVersion:1,entries:[]}),'release-not-authorized');
}
export {pins,validateMappings,validateFrozen,validateEvidence,verifyEmptyReleaseDirectory};
