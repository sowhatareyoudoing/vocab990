'use strict';
// B3: deterministic triage, not linguistic adjudication. Read only pinned B1 genesis.
const fs=require('node:fs'),a=require('node:assert/strict');
const {replay,canonical,hash}=require('./replay-genesis.cjs');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const norm=v=>typeof v==='string'?v.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' '):'';
const digest=v=>hash(canonical(v));
const finance=new Set('account acquisition advance asset audit balance bankruptcy borrow budget capital cashier charge collateral commission commodity compensation concession credit currency customs debt deduct deficit depreciation discount dividend due economical economy earn exchange expenditure expense export finance fiscal forecast fund growth import income inflation installment insurance interest invest investor invoice lend liability loan loss margin merger mortgage overdue overhead payment portfolio premium proceeds profit projection quote rate rebate receipt recession reimburse remit repay reserve return revenue saving shareholder stock subsidy surplus tax transaction transfer turnover wholesale withdraw'.split(' '));
const legal=new Set('adhere agreement amend attorney authority authorization authorize bankruptcy certificate claim comply confidential consent contract copyright credential disclose discharge dismiss endorse entitle execute exempt expire fine grant impose insurance landlord lease legal liability license litigation negotiate obligation party permit premises property provision recall regulation renew stipulate subject tenant terminate term waive warranty'.split(' '));
// Candidate list for extra POS-specific pronunciation review, not verified pronunciation.
const posPron=new Set('address advocate appropriate associate attribute close conduct conflict contract contrast convert convict decrease delegate digest discount discharge estimate export extract import increase insert insult invalid lead live minute object permit present produce progress project protest purchase read rebel record refund refuse reject resume separate subject suspect survey tear transfer transport use wind wound'.split(' '));
const domainEN={FINANCE:/\b(?:invoice|payment|financial|finance|bankruptcy|mortgage|loan|tax|dividend|revenue|profit|debt|equity|interest rate|insurance|budget|funding|payroll|currency|stock market|shareholder|accounting|expenditure)\b/iu,LEGAL:/\b(?:contract|legal|law|lawsuit|regulation|statute|court|attorney|lease|license|liability|compliance|obligation|consent|copyright|agreement|litigation|tenant|landlord)\b/iu};
const domainKO={FINANCE:/금융|회계|재무|채무|채권|부채|대출|이자|세금|배당|수익|매출|자산|예산|투자|청구서|결제|환율|보험|주식|담보|파산|자본|지출|환불|상환/u,LEGAL:/법률|법적|법원|소송|변호사|계약|규정|규제|면허|허가|임대|임차|법령|의무|책임|동의|저작권|해고|기밀|승인|준수/u};
const high=new Set(['MULTI_SENSE_CANDIDATE','MULTI_POS_CANDIDATE','POS_PRONUNCIATION_CANDIDATE','FINANCE_CANDIDATE','LEGAL_CANDIDATE','MEANING_OVERLAP_CANDIDATE']);
const tierOrder={HIGH:0,ELEVATED:1,STANDARD:2};
const reason=(code,basis,refs)=>({code,basis,refs:[...new Set(refs)].sort(cmp)});
const sortReasons=rs=>rs.sort((x,y)=>cmp(canonical(x),canonical(y)));
const pairText=(o,k)=>{const a=o[k+'s']??(o[k]?[o[k]]:[]);return a.map(x=>typeof x?.en==='string'?x.en:'').join(' ');};
function wordReasons(w,ss,pp){
 const o=w.original,h=norm(o.headword),rs=[],ids=ss.map(x=>x.key);
 const add=(code,basis,refs)=>rs.push(reason(code,basis,refs));
 const pos=new Set([...ss.map(x=>norm(x.payload.original.pos)),...pp.map(x=>norm(x.payload.original.pos))].filter(Boolean));
 if(ss.length>1)add('MULTI_SENSE_CANDIDATE','multiple existing sense slots',ids);
 if(pp.length)add('MULTI_SENSE_CANDIDATE','unresolved sense/context proposals',pp.map(x=>x.key));
 if(pos.size>1)add('MULTI_POS_CANDIDATE','distinct recorded POS across slots/proposals',ids.concat(pp.map(x=>x.key)));
 if(posPron.has(h))add('POS_PRONUNCIATION_CANDIDATE','versioned headword screening list; verify exact POS, stress and variants',[w.disposition.id]);
 const stress=pp.filter(x=>/\bstress\b|강세/iu.test(x.payload.original.pattern??''));
 if(stress.length)add('POS_PRONUNCIATION_CANDIDATE','historical proposal pattern mentions stress',stress.map(x=>x.key));
 if(o.ipa?.variants?.length||o.ipa?.cmu?.variants>1)add('PRONUNCIATION_VARIANT_REVIEW','recorded IPA/CMU variants; not proof of POS contrast',[w.disposition.id]);
 if(!norm(o.ipa?.us??o.ipaUS))add('PRONUNCIATION_MISSING','original US IPA absent',[w.disposition.id]);
 if(o.usageRelation==='distinct-sense-candidate')add('MULTI_SENSE_CANDIDATE','original usageRelation distinct-sense-candidate',[w.disposition.id]);
 if(o.usageRelation==='general-sense-in-toeic-context'&&ss.length>1)add('MEANING_OVERLAP_CANDIDATE','original usageRelation general sense in context; review split versus merge',ids);
 const gloss=new Map();
 for(const x of [...ss,...pp]){
  const p=x.payload.original,m=norm(p.meaningKo),pos=norm(p.pos);
  if(!m||!pos)continue;
  const k=canonical([pos,m]);if(!gloss.has(k))gloss.set(k,[]);gloss.get(k).push(x.key);
 }
 for(const refs of gloss.values())if(refs.length>1)add('MEANING_OVERLAP_CANDIDATE','exact normalized Korean gloss and POS within headword',refs);
 const overlap=pp.filter(x=>/semantic overlap/iu.test(x.payload.disposition.disposition??''));
 if(overlap.length)add('MEANING_OVERLAP_CANDIDATE','historical proposal disposition explicitly leaves overlap unresolved',overlap.map(x=>x.key));
 for(const [code,set,topic] of [['FINANCE',finance,'finance'],['LEGAL',legal,'legal']]){
  if(o.topic===topic)add(code+'_CANDIDATE','original topic '+topic,[w.disposition.id]);
  if(set.has(h))add(code+'_CANDIDATE','versioned headword screening list',[w.disposition.id]);
  for(const x of [...ss,...pp]){
   const p=x.payload.original;
   if(domainKO[code].test(p.meaningKo??'')||domainEN[code].test(pairText(p,'collocation')+' '+pairText(p,'example')))
    add(code+'_CANDIDATE','original Korean gloss or English learning-field domain cue',[x.key]);
  }
 }
 return sortReasons(rs);
}
function slotReasons(p){
 const q=p.queue,o=p.original,rs=[];
 const add=(code,basis)=>rs.push(reason(code,basis,[q.senseId]));
 if(!p.disposition.directFollowupLinked||q.sourceState==='no direct link')add('NO_DIRECT_LINK','historical disposition or queue lacks direct link');
 if(q.sourceState!=='new direct lexical and scoped workplace body')add('EVIDENCE_RECHECK','sourceState: '+q.sourceState);
 if(q.blockers.some(x=>/source|evidence|dictionary|context|lexical|권리/iu.test(x)))add('EVIDENCE_UNRESOLVED','original blocker requires source/field/context review');
 if(q.blockers.length)add('QC_UNRESOLVED','original unresolved blockers retained');
 if(!norm(o.pos)||!norm(o.meaningKo)||!pairText(o,'collocation')||!pairText(o,'example'))add('LEARNING_FIELD_GAP','original POS/meaning/collocation/example incomplete');
 return sortReasons(rs);
}
function tier(rs){return rs.some(x=>high.has(x.code))?'HIGH':rs.length?'ELEVATED':'STANDARD';}
function order(a,b){return tierOrder[a.riskTier]-tierOrder[b.riskTier]||a.originalQueue.priority-b.originalQueue.priority||cmp(a.wordId,b.wordId)||cmp(a.slotId,b.slotId);}
function build(bytes){
 const {state,checkpoint}=replay(bytes);
 const byWord=new Map(state.words.map(x=>[x.key,[]])),byHead=new Map(),props=new Map(state.words.map(x=>[x.key,[]]));
 for(const w of state.words){const h=norm(w.payload.original.headword);a.ok(h&&!byHead.has(h),'duplicate normalized headword');byHead.set(h,w.key);}
 for(const s of state.slots){a.ok(byWord.has(s.payload.wordId));byWord.get(s.payload.wordId).push(s);}
 const proposals=state.proposals.map(x=>{
  const p=x.payload.original,wordId=p.existingWordId??byHead.get(norm(p.headword));
  a.ok(byWord.has(wordId),'unmapped proposal');
  a.equal(byHead.get(norm(p.headword)),wordId,'proposal word mismatch');
  for(const id of p.existingSenseIds??[])a.ok(byWord.get(wordId).some(s=>s.key===id),'proposal slot mismatch');
  props.get(wordId).push(x);
  return {proposalId:x.key,wordId,originalPayloadSha256:digest(x.payload),originalDisposition:x.payload.disposition};
 });
 const words=[],queue=[];
 for(const w of state.words){
  const ss=byWord.get(w.key),pp=props.get(w.key);a.ok(ss.length>0,'word without slot');
  const reasons=wordReasons(w.payload,ss,pp);
  const rows=ss.map(s=>{
   const p=s.payload,q=p.queue;
   a.equal(q.disposition,'HOLD');a.equal(w.payload.disposition.disposition,'HOLD');
   a.equal(q.priorGrade,p.disposition.priorGrade);
   a.ok(Number.isSafeInteger(q.priority)&&q.priority>=0);
   const combined=sortReasons([...reasons,...slotReasons(p)]);
   return {slotId:s.key,wordId:w.key,riskTier:tier(combined),reasons:combined,originalPayloadSha256:digest(p),originalQueue:q,originalDisposition:p.disposition,reviewStatus:'HOLD'};
  });
  queue.push(...rows);
  const all=sortReasons([...new Map(rows.flatMap(x=>x.reasons).map(r=>[canonical(r),r])).values()]);
  words.push({wordId:w.key,headword:w.payload.original.headword,riskTier:tier(all),reasons:all,slotIds:ss.map(s=>s.key).sort(cmp),proposalIds:pp.map(p=>p.key).sort(cmp),originalPayloadSha256:digest(w.payload),originalDisposition:w.payload.disposition,reviewStatus:'HOLD'});
 }
 queue.sort(order);words.sort((a,b)=>cmp(a.wordId,b.wordId));proposals.sort((a,b)=>cmp(a.proposalId,b.proposalId));
 const count=(rows,key)=>Object.fromEntries([...new Set(rows.map(key))].sort(cmp).map(k=>[k,rows.filter(x=>key(x)===k).length]));
 const flags=rows=>Object.fromEntries([...new Set(rows.flatMap(x=>x.reasons.map(r=>r.code)))].sort(cmp).map(k=>[k,rows.filter(x=>x.reasons.some(r=>r.code===k)).length]));
 a.equal(new Set(queue.map(x=>x.slotId)).size,616);a.equal(queue.length,616);a.equal(words.length,500);a.equal(proposals.length,25);
 return {schemaVersion:1,rulesVersion:'b3-risk-v1',parentCheckpointSha256:digest(checkpoint),status:'HOLD',linguisticCertification:false,actualExamFrequency:null,actualExamRank:null,actualExamCoverage:null,words,queue,proposals,metrics:{words:words.length,slots:queue.length,proposals:proposals.length,wordTiers:count(words,x=>x.riskTier),slotTiers:count(queue,x=>x.riskTier),wordFlags:flags(words),slotFlags:flags(queue),originalPriority:count(queue,x=>String(x.originalQueue.priority))}};
}
module.exports={build,wordReasons,slotReasons,tier,order};
if(require.main===module){try{process.stdout.write(canonical(build(fs.readFileSync(process.argv[2])))+'\n');}catch(e){console.error('B3 rejected input: '+e.message);process.exitCode=1;}}
