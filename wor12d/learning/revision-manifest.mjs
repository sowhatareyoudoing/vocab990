// LEARN-03 isolated Node synthetic candidate; not imported by the app.
import {createHash,createPublicKey,verify} from 'node:crypto';
import {buildCatalog} from '../core/domain.mjs';
import {estimatedRetention} from './engine.mjs';
const ok=(p,m)=>{if(!p)throw Error(m)};
const plain=o=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const exact=(o,keys)=>plain(o)&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(o,k);return d?.enumerable&&Object.hasOwn(d,'value')});
const id=(v,p)=>typeof v==='string'&&v.length===p.length+17&&v.startsWith(p+'_')&&/^[0-9a-f]{16}$/.test(v.slice(p.length+1));
const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000&&!Object.is(n,-0);
const digestOk=v=>typeof v==='string'&&v.length===64&&/^[0-9a-f]{64}$/.test(v);
const str=v=>typeof v==='string'&&v.isWellFormed();
const nonempty=v=>str(v)&&v.trim().length>0;
const sort=(a,b)=>a<b?-1:a>b?1:0;
const VERSION='learn03-synthetic-manifest-v1',CONTENT='learn03-card-content-v1';
export const ROLES=Object.freeze(['04','03','01','00']);
// Restricted canonical JSON: UTF-16 key sort, exact Unicode (no normalization),
// ECMAScript JSON number spelling, finite numbers only, no -0/accessors/sparse arrays.
export function canonical(v,depth=0){
 ok(depth<=32,'canonical-depth');
 if(v===null||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'){ok(Number.isFinite(v)&&!Object.is(v,-0),'canonical-number');return JSON.stringify(v);}
 if(typeof v==='string'){ok(str(v),'canonical-unicode');return JSON.stringify(v);}
 if(Array.isArray(v)){
  ok(Reflect.ownKeys(v).length===v.length+1&&v.length<=100000,'canonical-array');
  const a=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));ok(d?.enumerable&&Object.hasOwn(d,'value'),'canonical-array');a.push(canonical(d.value,depth+1));}return '['+a.join(',')+']';
 }
 ok(plain(v),'canonical-object');const keys=Object.keys(v).sort(sort);
 ok(keys.length===Reflect.ownKeys(v).length,'canonical-keys');
 return '{'+keys.map(k=>{const d=Object.getOwnPropertyDescriptor(v,k);ok(str(k)&&Object.hasOwn(d,'value'),'canonical-property');return JSON.stringify(k)+':'+canonical(d.value,depth+1)}).join(',')+'}';
}
export const sha256=bytes=>createHash('sha256').update(bytes,'utf8').digest('hex');
export const hash=v=>sha256(canonical(v));
function freeze(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
const copy=v=>freeze(JSON.parse(canonical(v)));
const equal=(a,b)=>canonical(a)===canonical(b);
export function encodeContent(card,content){
 const o={version:CONTENT,mode:'synthetic-test',card,content};const bytes=canonical(o);decodeContent(bytes);return bytes;
}
export function decodeContent(bytes){
 ok(str(bytes)&&Buffer.byteLength(bytes,'utf8')<=65536,'content-size');
 const o=JSON.parse(bytes);
 ok(canonical(o)===bytes,'noncanonical-content');
 ok(exact(o,['version','mode','card','content'])&&o.version===CONTENT&&o.mode==='synthetic-test','content-version-or-hold');
 buildCatalog([o.card]);
 const c=o.content;
 ok(exact(c,['cue','answer','acceptedAnswers','displayNote'])&&nonempty(c.cue)&&nonempty(c.answer)&&str(c.displayNote)&&Array.isArray(c.acceptedAnswers)&&c.acceptedAnswers.length>0&&c.acceptedAnswers.every(nonempty)&&new Set(c.acceptedAnswers).size===c.acceptedAnswers.length&&c.acceptedAnswers.includes(c.answer),'content-shape');
 return freeze(o);
}
function checkedCards(bytes){
 ok(Array.isArray(bytes)&&bytes.length>0&&bytes.length<=10000,'catalog-size');
 const rows=bytes.map(b=>({bytes:b,...decodeContent(b)}));
 const catalog=buildCatalog(rows.map(x=>x.card));
 return {rows,catalog};
}
function checkedStates(states,catalog,now){
 ok(Array.isArray(states),'states-shape');const result=new Map();
 for(const s of states){
  ok(exact(s,['D','S','last','due','cardId','contentRevision','model','policy','reps','agains','lastEventId','lastGrade']),'state-shape');
  estimatedRetention(s,now);
  ok(s!==null&&catalog.get(s.cardId)?.contentRevision===s.contentRevision&&!result.has(s.cardId),'state-catalog-mismatch');
  result.set(s.cardId,s);
 }
 return result;
}
const sortedBytes=rows=>rows.slice().sort((a,b)=>sort(a.card.cardId,b.card.cardId)).map(x=>x.bytes);
const sortedStates=m=>[...m.values()].sort((a,b)=>sort(a.cardId,b.cardId));
export function initialProjection({cards,states,nowMs}){
 ok(time(nowMs),'invalid-clock');const {rows,catalog}=checkedCards(cards);
 const memory=checkedStates(states,catalog,nowMs);
 return copy({version:VERSION,revision:0,clock:nowMs,cards:sortedBytes(rows),states:sortedStates(memory),usedCardIds:[...catalog.keys()].sort(sort),usedSenseIds:[...new Set(rows.map(x=>x.card.senseId))].sort(sort),history:[]});
}
// Caller must pin trust keys outside manifest and independently protect genesis.
// Signatures prove possession of synthetic role keys, not real human review.
export function approvalMessage(role,manifestDigest,evidence){
 ok(ROLES.includes(role)&&digestOk(manifestDigest)&&nonempty(evidence),'approval-message');
 return canonical({version:VERSION,mode:'synthetic-test',role,manifestDigest,evidence});
}
function approvalsFor(manifest,approvals,trust){
 ok(exact(trust,ROLES)&&Array.isArray(approvals)&&approvals.length===ROLES.length,'approval-count');
 const keys=new Map(),fingerprints=new Set();
 for(const role of ROLES){
  const key=createPublicKey(trust[role]);ok(key.asymmetricKeyType==='ed25519','approval-key-type');
  const fp=key.export({type:'spki',format:'der'}).toString('hex');ok(!fingerprints.has(fp),'approval-key-reuse');fingerprints.add(fp);keys.set(role,key);
 }
 const seen=new Set(),digest=hash(manifest);
 for(const a of approvals){
  ok(exact(a,['role','evidence','signature'])&&ROLES.includes(a.role)&&!seen.has(a.role)&&nonempty(a.evidence)&&typeof a.signature==='string'&&a.signature.length===128&&/^[0-9a-f]{128}$/.test(a.signature),'approval-shape');
  ok(verify(null,Buffer.from(approvalMessage(a.role,digest,a.evidence),'utf8'),keys.get(a.role),Buffer.from(a.signature,'hex')),'approval-signature');seen.add(a.role);
 }
 return copy(approvals.slice().sort((a,b)=>sort(a.role,b.role)));
}
function manifestShape(m){
 ok(exact(m,['version','mode','decisionId','baseRevision','baseDigest','changes'])&&m.version===VERSION&&m.mode==='synthetic-test'&&id(m.decisionId,'rev')&&Number.isSafeInteger(m.baseRevision)&&m.baseRevision>=0&&digestOk(m.baseDigest)&&Array.isArray(m.changes)&&m.changes.length>0&&m.changes.length<=1000,'manifest-shape');
}
function apply(s,m,approvals,trust,now){
 manifestShape(m);ok(time(now)&&now>=s.clock,'revision-clock');
 const signed=approvalsFor(m,approvals,trust);
 const prior=s.history.find(x=>x.manifest.decisionId===m.decisionId);
 if(prior){ok(equal(prior.manifest,m)&&equal(prior.approvals,signed),'decision-id-conflict');return {status:'duplicate',next:s,rewardEvent:null};}
 ok(m.baseRevision===s.revision&&m.baseDigest===hash(s),'stale-baseline');
 const {rows,catalog}=checkedCards(s.cards);
 const memory=checkedStates(s.states,catalog,now),byId=new Map(rows.map(x=>[x.card.cardId,x]));
 const seenOld=new Set(),newCards=new Set(),usedCards=new Set(s.usedCardIds),usedSenses=new Set(s.usedSenseIds);
 const meaningMap=new Map(),newSenseOwners=new Map(),patch=[];
 for(const ch of m.changes){
  ok(exact(ch,['classification','materialKind','beforeBytes','afterBytes','beforeDigest','afterDigest'])&&['UNCHANGED','COMPATIBLE','MATERIAL','UNCERTAIN'].includes(ch.classification),'change-shape');
  ok(ch.classification!=='UNCERTAIN','revision-hold');
  const b=decodeContent(ch.beforeBytes),a=decodeContent(ch.afterBytes),old=b.card,next=a.card;
  ok(digestOk(ch.beforeDigest)&&digestOk(ch.afterDigest)&&sha256(ch.beforeBytes)===ch.beforeDigest&&sha256(ch.afterBytes)===ch.afterDigest,'content-digest-mismatch');
  ok(!seenOld.has(old.cardId)&&byId.get(old.cardId)?.bytes===ch.beforeBytes,'old-card-mismatch');seenOld.add(old.cardId);
  const previous=memory.get(old.cardId)??null;
  if(ch.classification==='UNCHANGED'){
   ok(ch.materialKind===null&&ch.beforeBytes===ch.afterBytes,'unchanged-conflict');continue;
  }
  ok(!equal(b.content,a.content),'no-content-change');
  let state=null;
  if(ch.classification==='COMPATIBLE'){
   ok(ch.materialKind===null&&['lexemeId','senseId','cardId','promptKind'].every(k=>old[k]===next[k])&&next.contentRevision===old.contentRevision+1,'compatible-identity');
   // v1 conservative subset: answer acceptance changes stay blocked even with synthetic signatures.
   ok(equal(b.content.acceptedAnswers,a.content.acceptedAnswers),'compatible-acceptance-change');
   // Semantic equivalence still requires independent lexical/recall review.
   if(previous)state=copy({...previous,contentRevision:next.contentRevision});
  }else{
   ok(['task','meaning'].includes(ch.materialKind)&&next.lexemeId===old.lexemeId&&next.contentRevision===1&&!usedCards.has(next.cardId)&&!newCards.has(next.cardId),'material-card-reuse');
   newCards.add(next.cardId);
   if(ch.materialKind==='task')ok(next.senseId===old.senseId,'task-sense-change');
   else {
    ok(next.promptKind===old.promptKind&&!usedSenses.has(next.senseId),'material-sense-reuse');
    ok(!meaningMap.has(old.senseId)||meaningMap.get(old.senseId)===next.senseId,'meaning-split');
    ok(!newSenseOwners.has(next.senseId)||newSenseOwners.get(next.senseId)===old.senseId,'meaning-merge');
    meaningMap.set(old.senseId,next.senseId);newSenseOwners.set(next.senseId,old.senseId);
   }
  }
  patch.push({ch,b,a,previous,state});
 }
 // All active sibling tasks of a meaning being replaced must move in this batch.
 for(const [oldSense,newSense] of meaningMap)for(const row of rows.filter(x=>x.card.senseId===oldSense)){
  ok(patch.some(p=>p.b.card.cardId===row.card.cardId&&p.ch.materialKind==='meaning'&&p.a.card.senseId===newSense),'incomplete-sense-batch');
 }
 if(!patch.length)return {status:'unchanged',next:s,rewardEvent:null};
 const removed=new Set(patch.map(p=>p.b.card.cardId));
 const active=rows.filter(x=>!removed.has(x.card.cardId)).concat(patch.map(p=>({...p.a,bytes:p.ch.afterBytes})));
 const activeBytes=sortedBytes(active),nextCatalog=checkedCards(activeBytes).catalog;
 for(const p of patch){memory.delete(p.b.card.cardId);if(p.state)memory.set(p.a.card.cardId,p.state);}
 checkedStates(sortedStates(memory),nextCatalog,now);
 for(const x of newCards)usedCards.add(x);for(const x of newSenseOwners.keys())usedSenses.add(x);
 const archive=patch.map(p=>({bytes:p.ch.beforeBytes,digest:p.ch.beforeDigest,state:p.previous})).sort((a,b)=>sort(decodeContent(a.bytes).card.cardId,decodeContent(b.bytes).card.cardId));
 const record={manifest:m,manifestDigest:hash(m),approvals:signed,acceptedAtMs:now,archive};
 const next=copy({version:VERSION,revision:s.revision+1,clock:now,cards:activeBytes,states:sortedStates(memory),usedCardIds:[...usedCards].sort(sort),usedSenseIds:[...usedSenses].sort(sort),history:[...s.history,record]});
 return {status:'staged',next,rewardEvent:null};
}
// Isolated revision-only replay. Actual recall/activation interleaving and DB CAS belong to 01.
export function validateProjection(s,genesis,trust){
 ok(s&&Array.isArray(s.history)&&s.history.length<=100&&s.revision===s.history.length,'projection-shape');
 let n=initialProjection({cards:genesis.cards,states:genesis.states,nowMs:genesis.clock});
 ok(equal(genesis,n),'genesis-invalid');
 for(const row of s.history){const p=apply(n,row.manifest,row.approvals,trust,row.acceptedAtMs);ok(p.status==='staged','history-not-staged');n=p.next;}
 ok(equal(n,s),'projection-mismatch');return n;
}
export function stageManifest({snapshot,genesis,manifest,approvals,trust,expectedRevision,nowMs}){
 const s=validateProjection(snapshot,genesis,trust);
 // Exact committed retry before CAS/time guard (historical accepted clock is used for proof).
 manifestShape(manifest);
 const prior=s.history.find(x=>x.manifest.decisionId===manifest.decisionId);
 if(prior)return apply(s,manifest,approvals,trust,s.clock);
 ok(s.revision===expectedRevision&&s.revision<100,'revision-cas-or-limit');
 return apply(s,manifest,approvals,trust,nowMs);
}
export const MANIFEST_VERSION=VERSION;
