'use strict';
// Offline review helper only; never imported by runtime. Not a grading authority.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const read=n=>fs.readFileSync(path.resolve(__dirname,n));
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const ok=(x,m)=>{if(!x)throw Error(m)};
const fixed={"schemaVersion":1,"baseCommit":"062352a5f801d5b5094e8bbbedd4df34e15f5065","sourceBlobs":{"../alpha04-refine-01/catalog.json":"def47ff0d8f43706ebc1fe3b816a6722278f10c8","../alpha04-refine-01/sense-card-plan.json":"233838a3074c94376d1a95f3ec230c415d59d840","../alpha04-refine-01/review-history.json":"e01e43fed14e7a1f842065b4aeee25fe81e81b06","../alpha03-pilot/id-registry.json":"b46077ba2f24591c84b3db7c9eae05ccfdc84c70"},"files":{"answer-candidates.json":"51ae421d8c7c981481cb9d0849825b6d20cc40ee","qa05-final.txt":"eeb376672d3337156fa3e5a6f467786e7b60fc19","qa05-prior.txt":"73e1a9f499c4c34ea6234019158a7a762162a84d"},"counts":{"senses":24,"questions":24,"candidates":55,"contrasts":48,"reservedIds":48,"runtimeCards":0},"review":{"prior":"https://github.com/sowhatareyoudoing/vocab990/pull/64#issuecomment-7477398643","final":"https://github.com/sowhatareyoudoing/vocab990/pull/67#issuecomment-7486789551","new":"NOT_RUN"},"status":"INTERNAL_INACTIVE_HOLD","engineReference":{"pr":68,"commit":"83e738dcea3814a58421a0b207bd8cf96bd6d33e","contractBlob":"e4c363187f76ded0386f68220e4b113c294ecde2","note":"Shape-only synthetic fa04 gate; real lexical IDs cannot be imported or rebound; no engine modifications."}};
function exactFile(n,h){const b=read(n);ok(gitBlob(b)===h,'byte-pin:'+n);return b}
function normalizeInput(v){
 if(typeof v!=='string'||!v.isWellFormed()||v.length>128||/[\p{Cc}\p{Cf}]/u.test(v))return null;
 const s=v.normalize('NFC').replace(/^ +| +$/g,'');
 return s.length>0&&s.length<=128&&/^[가-힣 ]+$/u.test(s)?s:null;
}
function load(){
 const m=JSON.parse(read('manifest.json'));
 ok(canonical(m)===canonical(fixed),'manifest-pin');
 for(const [n,h] of Object.entries(fixed.sourceBlobs))exactFile(n,h);
 for(const [n,h] of Object.entries(fixed.files))exactFile(n,h);
 const data=JSON.parse(read('answer-candidates.json')),cat=JSON.parse(read('../alpha04-refine-01/catalog.json')),plan=JSON.parse(read('../alpha04-refine-01/sense-card-plan.json')),registry=JSON.parse(read('../alpha03-pilot/id-registry.json'));
 ok(data.mode==='INACTIVE_RESEARCH_ONLY'&&data.activation===false&&data.releaseEligible===false&&data.runtimeCardCount===0&&data.catalogSha256===hash(read('../alpha04-refine-01/catalog.json'))&&data.catalogSha256===plan.catalogSha256,'scope');
 ok(data.records.length===24&&cat.records.length===24&&registry.records.length===24&&plan.records.length===24,'count');
 ok(new Set(data.records.map(r=>r.senseId)).size===24&&new Set(data.records.map(r=>r.lexemeId)).size===24,'duplicate');
 let positives=0,negatives=0;
 for(const r of data.records){
 const c=cat.records.find(x=>x.senseId===r.senseId),p=plan.records.find(x=>x.senseId===r.senseId),i=registry.records.find(x=>x.senseId===r.senseId);
 ok(c&&p&&i&&c.lexemeId===r.lexemeId&&p.lexemeId===r.lexemeId&&i.lexemeId===r.lexemeId&&r.lexicalDraftRevision===c.contentRevision&&r.lexicalDraftRevision===p.lexicalDraftRevision&&r.sourceRecordSha256===c.source.recordSha256&&r.sourceRecordSha256===p.sourceRecordSha256,'identity');
 ok(canonical(r.fieldPins)===canonical(p.fieldPins),'field-pins');
 ok(r.promptKind==='recognition'&&p.promptKind==='recognition'&&p.cardId===null&&p.acceptedAnswers===null&&r.cardId===null&&r.cardContentRevision===null&&r.activation===false&&r.releaseStatus==='HOLD'&&r.rights==='HOLD'&&r.human==='NOT_RUN'&&r.answerReview==='AUTHOR_PROPOSED_INDEPENDENT_AI_NOT_RUN','activation-hold');
 ok(c.activation===false&&c.rights==='HOLD'&&c.releaseStatus==='HOLD','prior-hold');
 const question=r.question,t=question.target;
 ok(Object.keys(question).sort().join(',')==='contextEn,headword,instructionKo,pos,target'&&question.headword===c.headword&&question.pos===c.pos&&question.contextEn===c.example.en&&question.instructionKo==='다음 문장에서 표시된 단어가 나타내는 의미를 한국어 기본형이나 짧은 뜻풀이로 답하세요.','question');
 ok(Number.isSafeInteger(t.start)&&t.start>=0&&t.end===t.start+t.text.length&&/^[a-z]+$/i.test(t.text)&&question.contextEn.slice(t.start,t.end)===t.text&&!/[a-z]/i.test(question.contextEn[t.start-1]||'')&&!/[a-z]/i.test(question.contextEn[t.end]||''),'target-span');
 ok(r.feedback.displayGlossKo===c.meaningKo&&r.feedback.senseScopeKo===c.senseScopeKo&&r.feedback.exampleKo===c.example.ko,'display');
 const pos=r.answerCandidatesKo,neg=r.contrastCandidatesKo;
 ok(pos.length>=1&&neg.length===2&&[...pos,...neg].every(s=>normalizeInput(s)===s)&&new Set([...pos,...neg]).size===pos.length+neg.length,'candidate-shape');
 positives+=pos.length;negatives+=neg.length;
 }
 ok(positives===fixed.counts.candidates&&negatives===fixed.counts.contrasts,'candidate-count');
 return data;
}
// No result maps to Again/Good, reward, time, memory state, or correctness.
// Unknown/invalid responses are never classified as wrong.
function compareOffline(senseId,response){
 const row=load().records.find(r=>r.senseId===senseId);
 if(!row)return 'UNKNOWN_SENSE';
 const s=normalizeInput(response);if(s===null)return 'INVALID_INPUT';
 if(row.answerCandidatesKo.includes(s))return 'CANDIDATE_MATCH';
 if(row.contrastCandidatesKo.includes(s))return 'CONTRAST_MATCH';
 return 'UNLISTED_REVIEW';
}
function exportRuntime(){throw Error('runtime-activation-HOLD')}
module.exports={load,normalizeInput,compareOffline,exportRuntime};
if(require.main===module){load();console.log('ALPHA04_ANSWER_PASS '+JSON.stringify(fixed.counts)+' sha256='+hash(read('answer-candidates.json')));}
