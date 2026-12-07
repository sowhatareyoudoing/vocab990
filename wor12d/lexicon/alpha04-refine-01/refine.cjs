'use strict';
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {wire,verifyPinned}=require('../web-preview01/pipeline.cjs');
const prior=require('../alpha03-pilot/pipeline.cjs');
const fs=require('node:fs'),path=require('node:path');
const ok=(x,m)=>{if(!x)throw Error(m)};
const digest=x=>hash(canonical(x));
const cp=x=>structuredClone(x);
const read=n=>fs.readFileSync(path.resolve(__dirname,n));
const F=['headword','pos','senseScopeKo','meaningKo','exampleEn','exampleKo'];
const EXPECTED=[{"key":"shelter.noun.place-protection","field":"meaningKo","before":"대피소","after":"피신처; 대피소","reason":"05 recommends broaden gloss within existing protection-place sense; does not create another sense."},{"key":"gentle.adjective.not-rough","field":"exampleKo","before":"화면을 닦을 때는 부드럽게 손을 대세요.","after":"화면을 닦을 때는 힘을 주지 말고 살살 닦으세요.","reason":"05 recommends explicit low pressure and cleaning action."},{"key":"narrow.adjective.small-width","field":"exampleKo","before":"좁은 길이 호수 쪽으로 이어져 있었다.","after":"좁은 길을 따라 내려가면 호수가 나왔다.","reason":"05 recommends preserve down/to in natural Korean."}];
const cfg={"schemaVersion":1,"approval":"https://github.com/sowhatareyoudoing/vocab990/issues/9#issuecomment-7479443858","reviewUrl":"https://github.com/sowhatareyoudoing/vocab990/pull/64#issuecomment-7477398643","reviewBodySha256":"1540c97ab5964a00f09aa0668ffa55ce81917bcf04ae2e98b47032e878c66d4f","baseCommit":"f207271fa3009f0d7e3b5fd866151400bd1b1552","sourceKey":"alpha04-refine-20261207-v1","editor":"04 ChatGPT","date":"2026-12-07 KST","edits":[{"key":"shelter.noun.place-protection","field":"meaningKo","before":"대피소","after":"피신처; 대피소","reason":"05 recommends broaden gloss within existing protection-place sense; does not create another sense."},{"key":"gentle.adjective.not-rough","field":"exampleKo","before":"화면을 닦을 때는 부드럽게 손을 대세요.","after":"화면을 닦을 때는 힘을 주지 말고 살살 닦으세요.","reason":"05 recommends explicit low pressure and cleaning action."},{"key":"narrow.adjective.small-width","field":"exampleKo","before":"좁은 길이 호수 쪽으로 이어져 있었다.","after":"좁은 길을 따라 내려가면 호수가 나왔다.","reason":"05 recommends preserve down/to in natural Korean."}]};
const priorPins={"authoring.json":"1c695396395a71cc4036ee527ea20151c09f0a2b1f00750fcf7013a407a2674a","catalog.json":"bf6bdb0f3990420dbbb93b2c310143e6d66c5537ba765031c7a375554ca768c9","id-registry.json":"73cd45ecec316f518842e9f288d21b8f7061d760f9a9409c9d02e03af3f5a1f1","ai-self-review.json":"52cd83c24cdd316b4c237b8a5a9d9f1c4a28d37c7ffa9c1878d0768e0f560911","rights.json":"84acd94f5eaed55a2fec281780d18ee92d7d7e98d701d9928f8eb0099a5481c8","manifest.json":"624c732e98090def8b5c76d79e6b17774e73787a0980e7df03674c0ffd40430e","review-packets.json":"10ef5ba6141522accceb4fe75f885f5e9dc586963aef4ca645fcc395704b6e36","pipeline.cjs":"478a56b2d0f35f89ae73f274b6ff9ff6d31697f50f0d99da5692c984aacc8eeb"};
function checkedBase(){
 for(const [file,h] of Object.entries(priorPins))ok(hash(read('../alpha03-pilot/'+file))===h,'prior-pin:'+file);
 const {d}=prior.load(),args=['authoring.json','id-registry.json','rights.json','ai-self-review.json'].map(n=>d[n]);
 const x=prior.build(...args);
 ok(wire(x.catalog).equals(read('../alpha03-pilot/catalog.json'))&&wire(x.packets).equals(read('../alpha03-pilot/review-packets.json')),'prior-reproduction');
 return {d,base:x.catalog};
}
function refine(delta,reviewBody){
 ok(canonical(delta)===canonical(cfg)&&canonical(delta.edits)===canonical(EXPECTED),'exact-approved-edit-scope');
 ok(hash(reviewBody)===cfg.reviewBodySha256,'review-source-pin');
 const {d,base}=checkedBase();
 const source=cp(d['authoring.json']),c=cp(base);
 c.profile='alpha04-general-lex-refined-v1';
 const changeByKey=new Map(delta.edits.map(e=>[e.key,e]));
 const history=[];
 for(const e of delta.edits){
  const oldSrc=d['authoring.json'].records.find(x=>x.key===e.key),src=source.records.find(x=>x.key===e.key);
  const oldRow=base.records.find(x=>x.source.locator===e.key),row=c.records.find(x=>x.source.locator===e.key);
  ok(oldSrc&&src&&oldRow&&row&&src[e.field]===e.before&&oldRow.fieldReview[e.field].valueSha256===digest(e.before),'stale-before');
  src[e.field]=e.after;
  if(e.field==='meaningKo')row.meaningKo=e.after;else row.example.ko=e.after;
  row.contentRevision=2; // lexical draft revision, NOT learning card contentRevision
  row.source={sourceKey:cfg.sourceKey,locator:e.key,recordSha256:digest(src)};
  row.fieldReview[e.field]={...row.fieldReview[e.field],valueSha256:digest(e.after),sourceKey:cfg.sourceKey,ai:'EDITOR_REVISED_PENDING_05_RECHECK'};
  history.push({key:e.key,lexemeId:row.lexemeId,senseId:row.senseId,field:e.field,before:e.before,after:e.after,beforeValueSha256:digest(e.before),afterValueSha256:digest(e.after),beforeRecordSha256:digest(oldSrc),afterRecordSha256:digest(src),beforeCatalogRowSha256:digest(oldRow),afterCatalogRowSha256:digest(row),priorFieldReview:oldRow.fieldReview[e.field],newFieldReview:row.fieldReview[e.field],priorIndependentAI:'RECOMMENDED_REFINEMENT',newIndependentAI:'NOT_RUN_CHANGED_VALUE',human:'NOT_RUN',rights:'HOLD',lexicalRevisionBefore:1,lexicalRevisionAfter:2,reason:e.reason,reviewUrl:cfg.reviewUrl});
 }
 const authoring={schemaVersion:1,sourceKey:cfg.sourceKey,baseCommit:cfg.baseCommit,editor:cfg.editor,date:cfg.date,method:'Three approved 05 recommendations only. Unchanged field provenance remains original PR64. No new lexical entry or external source.',records:source.records};
 const ledger={schemaVersion:1,sourceKey:cfg.sourceKey,baseCommit:cfg.baseCommit,reviewUrl:cfg.reviewUrl,reviewBodySha256:cfg.reviewBodySha256,counts:{priorReviewed:144,priorAcceptedAsIs:141,priorRefine:3,unchangedFields:141,changedFields:3,currentExactUnchangedRowsFields:126,unchangedFieldsInChangedRows:15,newIndependentAI:0,humanReviewed:0,releaseEligible:0},changes:history,fields:c.records.map(row=>{
  const key=row.source.locator,e=changeByKey.get(key),prev=base.records.find(x=>x.source.locator===key);
  return {key,lexemeId:row.lexemeId,senseId:row.senseId,fields:Object.fromEntries(F.map(f=>[f,{priorValueSha256:prev.fieldReview[f].valueSha256,currentValueSha256:row.fieldReview[f].valueSha256,priorIndependentAI:e?.field===f?'RECOMMENDED_REFINEMENT':'ACCEPTED_AS_IS_AT_PR64',currentEvidence:e?.field===f?'NOT_RUN_CHANGED_VALUE':e?'UNCHANGED_VALUE_PRIOR_CONTEXT_RECHECK_PENDING':'UNCHANGED_ROW_PRIOR_REVIEW_RETAINED',human:'NOT_RUN',rights:'HOLD'}]))};
 })};
 const packets=[];for(let i=0;i<c.records.length;i+=6){const body={schemaVersion:2,index:i/6,status:'HOLD',sourceKey:cfg.sourceKey,records:c.records.slice(i,i+6).map(row=>({lexemeId:row.lexemeId,senseId:row.senseId,headword:row.headword,pos:row.pos,senseScopeKo:row.senseScopeKo,meaningKo:row.meaningKo,example:row.example,fieldReview:row.fieldReview,source:row.source,lexicalDraftRevision:row.contentRevision,independentAI:ledger.fields.find(x=>x.senseId===row.senseId).fields,status:'HOLD'}))};packets.push({packetId:'packet-'+digest(body),...body});}
 const mapping={schemaVersion:1,version:'alpha04-sense-card-plan-v1',mode:'INACTIVE_RESEARCH_PLAN',profile:'alpha04-general-lex-refined-v1',catalogSha256:hash(wire(c)),activation:false,releaseEligible:false,cardCount:0,assessmentProposal:'binary-self-report-v1',recallMediaProposal:'none',cueProposal:'headword + explicit POS + selected English example; no answer leakage; homonym/multisense cue ambiguity requires separate approval',answerProposal:'selected Korean meaning as display only; accepted-answer set requires explicit review, never split semicolons or infer aliases',records:c.records.map(row=>({lexemeId:row.lexemeId,senseId:row.senseId,lexicalDraftRevision:row.contentRevision,promptKind:'recognition',cardId:null,cardContentRevision:null,acceptedAnswers:null,sourceRecordSha256:row.source.recordSha256,fieldPins:{headword:row.fieldReview.headword.valueSha256,pos:row.fieldReview.pos.valueSha256,senseScopeKo:row.fieldReview.senseScopeKo.valueSha256,meaningKo:row.fieldReview.meaningKo.valueSha256,exampleEn:row.fieldReview.exampleEn.valueSha256,exampleKo:row.fieldReview.exampleKo.valueSha256},eligibility:'HOLD',activation:false}))};
 return {authoring,catalog:c,ledger,packets,mapping};
}
function verifyPlan(plan,catalog){
 const expected=refine(cfg,read('qa05-review.txt'));
 ok(canonical(catalog)===canonical(expected.catalog),'catalog-pin');
 ok(canonical(plan)===canonical(expected.mapping),'plan-pin');
 return true;
}
function exportRuntime(){throw Error('runtime-activation-HOLD');}
module.exports={refine,verifyPlan,exportRuntime};
if(require.main===module){
 const m=JSON.parse(read('manifest.json'));for(const [n,p] of Object.entries(m.files)){if(n==='qa05-review.txt')ok(read(n).length===p.bytes&&hash(read(n))===p.sha256,'review-byte-pin');else verifyPinned(read(n),p);}
 const x=refine(JSON.parse(read('delta.json')),read('qa05-review.txt'));
 for(const [name,k] of Object.entries({'authoring-v2.json':'authoring','catalog.json':'catalog','review-history.json':'ledger','review-packets.json':'packets','sense-card-plan.json':'mapping'}))ok(wire(x[k]).equals(read(name)),'reproduction:'+name);
 verifyPlan(x.mapping,x.catalog);
 console.log('ALPHA04_LEX_REFINE_PASS 24 senses / 3 changed fields / 141 unchanged / 48 reserved IDs / 0 runtime cards');
}
