'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load,normalizeInput,compareOffline,exportRuntime}=require('./answer-review.cjs');
const d=load(),m=JSON.parse(fs.readFileSync(path.resolve(__dirname,'manifest.json')));
test('exact source pins and candidate counts, no active cards',()=>{a.equal(d.records.length,24);a.equal(d.records.reduce((n,r)=>n+r.answerCandidatesKo.length,0),m.counts.candidates);a.equal(d.records.reduce((n,r)=>n+r.contrastCandidatesKo.length,0),48);a(d.records.every(r=>r.cardId===null&&r.cardContentRevision===null&&r.activation===false));});
for(const row of d.records)test('explicit contextual candidates '+row.question.headword,()=>{
 for(const s of row.answerCandidatesKo){a.equal(compareOffline(row.senseId,s),'CANDIDATE_MATCH');a.equal(compareOffline(row.senseId,' '+s+' '),'CANDIDATE_MATCH');}
 for(const s of row.contrastCandidatesKo)a.equal(compareOffline(row.senseId,s),'CONTRAST_MATCH');
 a.equal(compareOffline(row.senseId,'미등록 답변 후보'),'UNLISTED_REVIEW');
 a(!JSON.stringify(row.question).includes(row.feedback.displayGlossKo));
});
const get=w=>d.records.find(r=>r.question.headword===w);
test('display gloss not an accepted-answer list; explicit ambiguity boundaries',()=>{
 const shelter=get('shelter'),nearby=get('nearby'),rarely=get('rarely');
 a.equal(compareOffline(shelter.senseId,shelter.feedback.displayGlossKo),'INVALID_INPUT');
 a.equal(compareOffline(shelter.senseId,'피신처'),'CANDIDATE_MATCH');a.equal(compareOffline(shelter.senseId,'대피소'),'CANDIDATE_MATCH');
 a.equal(compareOffline(nearby.senseId,'근처에'),'UNLISTED_REVIEW');
 a.equal(compareOffline(rarely.senseId,rarely.feedback.displayGlossKo),'INVALID_INPUT');
 a.equal(compareOffline(rarely.senseId,'전혀 하지 않다'),'CONTRAST_MATCH');
 a.equal(compareOffline(get('patient').senseId,'환자'),'CONTRAST_MATCH');
 a.equal(compareOffline(get('narrow').senseId,'가파른'),'CONTRAST_MATCH');
 a.equal(compareOffline(get('curious').senseId,'이상한'),'CONTRAST_MATCH');
 a.equal(compareOffline(get('choice').senseId,'선택지'),'UNLISTED_REVIEW');
});
test('NFC only; no fuzzy, substring, punctuation, internal whitespace or negation rewriting',()=>{
 const id=get('shelter').senseId;
 a.equal(compareOffline(id,'피신처'.normalize('NFD')),'CANDIDATE_MATCH');
 a.equal(compareOffline(id,'피신처가 아니다'),'UNLISTED_REVIEW');
 a.equal(compareOffline(id,'피 신처'),'UNLISTED_REVIEW');
 for(const x of ['피신처.','피신처; 대피소','피신처\u200b','피신처\n','피신처\t','\u00a0피신처',null,123,'',' '.repeat(129),'\ud800'])a.equal(compareOffline(id,x),'INVALID_INPUT');
 a.equal(normalizeInput('  피신처  '),'피신처');
 a.equal(compareOffline('unknown','피신처'),'UNKNOWN_SENSE');
});
test('all runtime exports blocked; new assessment never returns FSRS grade',()=>{
 for(const mode of ['release','production','synthetic-test','internal-research','external-host',undefined])a.throws(()=>exportRuntime(d,mode),/runtime-activation-HOLD/);
 const row=get('shelter');for(const input of [...row.answerCandidatesKo,...row.contrastCandidatesKo,'미등록',''])a(!['again','good','correct','wrong'].includes(compareOffline(row.senseId,input)));
});
test('question targets exact original token, no Korean answers or translation in question',()=>{
 for(const row of d.records){const q=row.question;a.equal(q.contextEn.slice(q.target.start,q.target.end),q.target.text);a(!/[\uac00-\ud7a3]/u.test(q.contextEn));a.equal(Object.keys(q).sort().join(','),'contextEn,headword,instructionKo,pos,target');a(!Object.hasOwn(q,'answerCandidatesKo'));a(!Object.hasOwn(q,'feedback'));}
});
