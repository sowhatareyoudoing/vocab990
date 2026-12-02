// ADR-019 provisional editorial rules; no production release or permanent IDs.
export const VERSION='visual-05-preview.4';
export const CORE=['id','word','ipa','pos','meaning','collocation','example','translation'];
export const anchor=e=>JSON.stringify([e.id,e.word,e.pos,e.meaning,e.collocation]);
export function classify(r,{priority=9,experimental=6}={}){
 if(!r||!Array.isArray(r.scores)||r.scores.length!==6||r.scores.some(n=>!Number.isInteger(n)||n<0||n>2)||!['illustration','concept','context','text-only'].includes(r.format)||!Object.hasOwn(r,'blocker')||!['pending-04','verified'].includes(r.semanticStatus)||r.conflict||!['provisional-editorial','verified'].includes(r.evidence))return {tier:'text-only',reason:'missing-or-conflicting-evidence',hold:true};
 const total=r.scores.reduce((a,b)=>a+b,0);
 if(r.blocker!==null||r.format==='text-only'||r.scores[3]===0||r.scores[1]===0||total<experimental)return {tier:'text-only',reason:'veto-or-low-score',total,hold:true};
 return {tier:total>=priority?'priority-candidate':'experimental-candidate',reason:'editorial-only',total,hold:true};
}
export function sensitivity(entries){return [8,9,10].map(priority=>({priority,counts:entries.reduce((a,e)=>{const k=classify(e.research,{priority}).tier;a[k]=(a[k]||0)+1;return a},{})}));}
export function agreement(a,b){if(!a||!b||a.reviewer===b.reviewer||!a.independent||!b.independent)return {status:'pending-independent-review'};return {status:a.tier===b.tier?'agreement':'disagreement-hold'};}
export function validAsset(a){
 return Boolean(a&&/^preview:v\d{6}$/.test(a.assetId)&&a.assetId==='preview:'+a.wordId&&a.revision===4&&a.senseId===null&&a.cardId===null&&a.task==='meaning-recall'&&a.modality==='written'&&a.semanticVersion==='legacy24-provisional-v1'&&a.path==='assets/phase4/'+a.wordId+'.svg'&&/^[a-f0-9]{64}$/.test(a.sha256)&&/^[a-f0-9]{64}$/.test(a.semanticHash)&&Number.isInteger(a.bytes)&&a.bytes>0&&a.bytes<=8192&&a.width===360&&a.height===224&&a.status==='candidate'&&a.releaseEligible===false&&typeof a.alt==='string'&&a.alt.length>0&&typeof a.caption==='string'&&a.caption.length>0&&a.provenance?.sourceCommit&&a.provenance?.sourceBlob&&a.provenance?.license);
}
export function indexAssets(manifest){if(manifest?.version!==VERSION||!Array.isArray(manifest.assets))throw Error('manifest version');const out=new Map();for(const a of manifest.assets){if(!validAsset(a)||out.has(a.wordId))throw Error('manifest invalid/duplicate');out.set(a.wordId,a)}return out;}
export function resolvePreview(e,a,semanticHash,{mode='preview',task='meaning-recall',modality='written',senseId=null,cardId=null}={}){
 if(mode!=='preview'||task!=='meaning-recall'||modality!=='written'||senseId!==null||cardId!==null||!validAsset(a)||!e||e.id!==a.wordId||e.asset!==a.path||e.research?.senseAnchor!==e.collocation||e.research?.semanticStatus!=='pending-04'||e.research?.assetQc!=='phase4-candidate'||e.research?.releaseEligible!==false||classify(e.research).tier==='text-only'||semanticHash!==a.semanticHash)return null;
 return a;
}
export class RecallSession{
 constructor(){this.exposed=new Set();this.events=[];this.seq=0;this.current=null}
 select(wordId){this.current={wordId,attempt:null,shown:false};}
 attempt(result){const c=this.current;if(!c||c.shown||c.attempt||!['recalled','not-recalled'].includes(result))return null;
 const assisted=this.exposed.has(c.wordId);c.attempt={type:'attempt',sequence:++this.seq,wordId:c.wordId,senseId:null,cardId:null,task:'meaning-recall',modality:'written',assessmentSource:'self-report',result,assisted,hinted:assisted,revealed:false,eligibleUnhinted:!assisted,synthetic:true,schedulerUpdate:false};this.events.push(c.attempt);return c.attempt;}
 expose(kind='feedback'){const c=this.current;if(!c||c.shown||!['feedback','learning'].includes(kind)||kind==='feedback'&&!c.attempt)return null;c.shown=true;this.exposed.add(c.wordId);const event={type:'exposure',sequence:++this.seq,wordId:c.wordId,kind,attemptSequence:c.attempt?.sequence??null,revealed:true,synthetic:true,schedulerUpdate:false};this.events.push(event);return event;}
 hide(){if(this.current)this.select(this.current.wordId);}
}
export function syntheticScale(count=4000){return Array.from({length:count},(_,i)=>({key:'fixture-only:'+i,semanticVersion:'synthetic-v1',assetRevision:4,bytes:1024+(i%64),hash:'0'.repeat(64)}));}
export function indexSynthetic(rows){const m=new Map();for(const r of rows){if(!r.key.startsWith('fixture-only:')||m.has(r.key))throw Error('synthetic key');m.set(r.key,r)}return m;}
