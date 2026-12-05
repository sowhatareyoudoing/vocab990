// Wire golden vectors only. Not a storage or authorization implementation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPublicKey,verify,webcrypto} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {canonical,hash,sha256,encodeContent,initialProjection,stageManifest,approvalMessage,ROLES,MANIFEST_VERSION} from './revision-manifest.mjs';
import {sharedCanonical} from './revision-joint.mjs';
import {classifySynthetic} from '../../.learn04-pin/wor12d/lexicon/synthetic-revision-evidence.mjs';
const f=JSON.parse(readFileSync(new URL('./arch05-revision-vectors.json',import.meta.url),'utf8'));
const publicDer={"04":"302a300506032b65700321008a88e3dd7409f195fd52db2d3cba5d72ca6709bf1d94121bf3748801b40f6f5c","03":"302a300506032b65700321008139770ea87d175f56a35466c34c7ecccb8d8a91b4ee37a25df60f5b8fc9b394","01":"302a300506032b6570032100ed4928c628d1c2c6eae90338905995612959273a5c63f93636c14614ac8737d1","00":"302a300506032b6570032100ca93ac1705187071d67b83c7ff0efe8108e8ec4530575d7726879333dbdabe7c"};
const key=role=>createPublicKey({key:Buffer.from(publicDer[role],'hex'),format:'der',type:'spki'});
const trust=Object.fromEntries(ROLES.map(role=>[role,key(role).export({type:'spki',format:'pem'})]));
const old=encodeContent(f.card,f.content),base=initialProjection({cards:[old],states:[],nowMs:f.clock});
const sorted=a=>a.slice().sort((x,y)=>x.role<y.role?-1:1);
function vector(v,i){
 const compatible=v.classification==='COMPATIBLE',after=compatible?encodeContent({...f.card,contentRevision:2},{...f.content,displayNote:f.compatibleNote}):old;
 const ch={classification:v.classification,materialKind:null,beforeBytes:old,afterBytes:after,beforeDigest:sha256(old),afterDigest:sha256(after)};
 const manifest={version:MANIFEST_VERSION,mode:f.mode,decisionId:'rev_'+(i+1).toString(16).padStart(16,'0'),baseRevision:0,baseDigest:hash(base),changes:[ch]};
 const row=classifySynthetic({beforeBytes:old,afterBytes:after,decision:v.classification,reason:f.reason,...f.profile});
 const evidence={version:'arch05-synthetic-evidence-v1',mode:f.mode,aggregateRevision:0,aggregateDigest:hash({pin:f.pin,commands:f.commands}),manifestDigest:hash(manifest),previousReceiptBoundary:f.previousReceiptBoundary,priorJournalBoundary:f.priorJournalBoundary,profile:f.profile,evidence:[row]};
 const evidenceBytes=sharedCanonical(evidence),label='arch05-evidence-sha256:'+sha256(evidenceBytes);
 const approvals=ROLES.map(role=>({role,evidence:label,signature:v.signatures[role]}));
 return {compatible,after,manifest,evidence,evidenceBytes,label,approvals};
}
test('pinned 04 classifier and independent Python canonical/hash/signature fixtures match actual Node and WebCrypto',async()=>{
 assert.equal(execFileSync('git',['-C','.learn04-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),'33dfe7b8aa342158bf979f27b4440be89356923d');
 for(const [i,v] of f.vectors.entries()){
  const x=vector(v,i),{manifest,evidenceBytes,approvals}=x;
  assert.equal(manifest.baseDigest,v.baseDigest);assert.equal(hash(manifest),v.manifestDigest);assert.equal(sha256(evidenceBytes),v.evidenceDigest);
  assert.equal(hash(sorted(approvals)),v.approvalDigest);
  assert.equal(Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(evidenceBytes))).toString('hex'),v.evidenceDigest);
  for(const a of approvals){
   const msg=Buffer.from(approvalMessage(a.role,v.manifestDigest,a.evidence)),sig=Buffer.from(a.signature,'hex');
   assert.equal(verify(null,msg,key(a.role),sig),true);
   const k=await webcrypto.subtle.importKey('spki',Buffer.from(publicDer[a.role],'hex'),'Ed25519',false,['verify']);
   assert.equal(await webcrypto.subtle.verify('Ed25519',k,sig,msg),true);
  }
  const p=stageManifest({snapshot:base,genesis:base,manifest,approvals,trust,expectedRevision:0,nowMs:f.clock+1});
  assert.equal(p.status,x.compatible?'staged':'unchanged');assert.equal(p.rewardEvent,null);
  const nextContent={cards:p.next.cards,states:p.next.states,usedCardIds:p.next.usedCardIds,usedSenseIds:p.next.usedSenseIds};
  const archive=x.compatible?p.next.history[0].archive:[];
  assert.equal(hash(nextContent),v.nextContentDigest);assert.equal(hash(archive),v.archiveDigest);
  const receipt={version:'arch05-revision-receipt-v1',decisionId:manifest.decisionId,status:p.status,aggregateRevision:1,baseAggregateDigest:x.evidence.aggregateDigest,previousReceiptBoundary:f.previousReceiptBoundary,priorJournalBoundary:f.priorJournalBoundary,manifestDigest:v.manifestDigest,evidenceDigest:v.evidenceDigest,approvalDigest:v.approvalDigest,acceptedAtMs:f.clock+1,nextContentDigest:v.nextContentDigest,archiveDigest:v.archiveDigest};
  assert.equal(hash(receipt),v.receiptBoundary);
  assert.notEqual(hash({...receipt,acceptedAtMs:f.clock+2}),v.receiptBoundary);
  assert.notEqual(hash({...receipt,previousReceiptBoundary:'b'.repeat(64)}),v.receiptBoundary);
  assert.notEqual(hash({...receipt,priorJournalBoundary:'b'.repeat(64)}),v.receiptBoundary);
  if(!x.compatible)assert.deepEqual(p.next,base);
  console.log('ARCH05_GOLDEN '+v.classification+' '+v.receiptBoundary);
 }
});
test('both prior boundaries, role, manifest and evidence are cryptographically bound; old evidence labels cannot be reused',()=>{
 for(const [i,v] of f.vectors.entries()){
  const x=vector(v,i);
  const a=x.approvals[0],sig=Buffer.from(a.signature,'hex'),badLabel=e=>'arch05-evidence-sha256:'+hash(e);
  for(const e of [{...x.evidence,previousReceiptBoundary:'b'.repeat(64)},{...x.evidence,priorJournalBoundary:'b'.repeat(64)},{...x.evidence,aggregateRevision:1},{...x.evidence,aggregateDigest:'c'.repeat(64)},{...x.evidence,profile:{...f.profile,gradeRuleAfter:'other'}}]){
   assert.equal(verify(null,Buffer.from(approvalMessage(a.role,v.manifestDigest,badLabel(e))),key(a.role),sig),false);
  }
  for(const [role,manifestDigest,label] of [['03',v.manifestDigest,a.evidence],[a.role,'f'.repeat(64),a.evidence],[a.role,v.manifestDigest,'arch04-evidence-sha256:'+v.evidenceDigest]]){
   assert.equal(verify(null,Buffer.from(approvalMessage(role,manifestDigest,label)),key(a.role),sig),false);
  }
  assert.throws(()=>sharedCanonical({...x.evidence,aggregateRevision:1.5}),/shared-integer/);
 }
});
