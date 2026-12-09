'use strict';
// New bounded draft batch. Reuse exact ADR028 canonical/hash and PR59 wire/verifyPinned.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {canonical,hash}=require('../web-preview01/vendor/replay-genesis.cjs');
const {wire,verifyPinned}=require('../web-preview01/pipeline.cjs');
const ok=(v,m)=>{if(!v)throw Error(m)},read=n=>fs.readFileSync(path.resolve(__dirname,n));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={"../alpha03-pilot/authoring.json":"e7cd4f90f276df9bf7ef1c08cb86b04f45523f8b","../alpha01/fixture.json":"bd6e8b67c9549289e2ae09dd311a4ee8127b0490","../web-preview01/fixture.json":"3cbe0f388b0b2884ce46d0a1f30e8902c426e6fd","../pilot-revision-v3.json":"41c9b4ccacb32f2f0ed8459e0302129ba4dcc31c","../alpha06-pilot-content-01/pilot-package.json":"967ca13f1bac7bd095271a5258e95a96a057ab3d","../alpha06-pilot-content-01/card-reservations.json":"6765541d5f2b991f625a2ecb0848c41089fd8775","../alpha06-pilot-content-01/pilot.cjs":"723d09a5b3baa5a55a5a87acc93a568e5133a3fd","../web-preview01/vendor/replay-genesis.cjs":"235844b6246d84e7c309881227ce00d24c8e9309","../web-preview01/pipeline.cjs":"657641040034adeb67e1e0b280dbe6991327442b","../alpha03-pilot/id-registry.json":"b46077ba2f24591c84b3db7c9eae05ccfdc84c70"},sourcePin='8ef7c8f6f3d0154d12ffcb29236f02ffdb589fb1',registryPin='df2039416c9631281c6e561cbec064325fe2ba7f',legacyPin='b1f3f5904f9655f8299f69a2f3e6c3f6f717267e';
const norm=s=>s.normalize('NFKC').toLowerCase().trim();
const digest=x=>hash(canonical(x));
const text=s=>typeof s==='string'&&s.isWellFormed()&&s.length>0&&s.length<=500&&s===s.trim()&&!/[\p{Cc}\p{Cf}]/u.test(s);
const fields=['headword','pos','senseScopeKo','meaningKo','exampleEn','exampleKo','target'];
function load(legacyBytes){
 for(const [n,h] of Object.entries(pins))ok(blob(read(n))===h,'prior-pin:'+n);
 const bytes=read('draft-source.json'),rb=read('id-registry.json');
 ok(blob(bytes)===sourcePin&&blob(rb)===registryPin,'new-source-pin');
 const s=verifyPinned(bytes,{bytes:bytes.length,sha256:hash(bytes)}),reg=JSON.parse(rb);
 ok(legacyBytes instanceof Uint8Array&&blob(legacyBytes)===legacyPin,'legacy-pin');
 const legacy=JSON.parse(legacyBytes);
 const prior=[...legacy.existingEntries,...legacy.newEntries].map(x=>x.headword).concat(JSON.parse(read('../alpha03-pilot/authoring.json')).records.map(x=>x.headword),...['../alpha01/fixture.json','../web-preview01/fixture.json'].map(n=>JSON.parse(read(n)).records.map(x=>x.prompt)),JSON.parse(read('../pilot-revision-v3.json')).rows.map(x=>x.headword));
 const seen=new Set(prior.map(norm)),examples=new Set(),ids=new Set(JSON.parse(read('../alpha03-pilot/id-registry.json')).records.flatMap(x=>[x.lexemeId,x.senseId]));
 ok(s.records.length===48&&reg.records.length===48&&s.authoring.externalInputs.length===0&&s.authoring.rights==='HOLD'&&s.authoring.independentAI==='NOT_RUN'&&s.authoring.human==='NOT_RUN'&&s.authoring.license==='NOT_ESTABLISHED','scope');
 const records=s.records.map(x=>{
  ok(fields.every(k=>text(x[k]))&&text(x.reviewNote)&&/^[a-z]+$/.test(x.headword)&&['noun','verb','adjective','adverb'].includes(x.pos)&&!seen.has(norm(x.headword))&&!examples.has(norm(x.exampleEn)),'draft-shape-duplicate');seen.add(norm(x.headword));examples.add(norm(x.exampleEn));
  ok(x.key===x.headword+'.'+x.pos+'.selected-01'&&/^lex_a10700000000[0-9a-f]{4}$/.test(x.lexemeId)&&/^sen_a10700000000[0-9a-f]{4}$/.test(x.senseId)&&!ids.has(x.lexemeId)&&!ids.has(x.senseId),'id-scope');ids.add(x.lexemeId);ids.add(x.senseId);
  const i=reg.records.find(y=>y.key===x.key);ok(i&&i.lexemeId===x.lexemeId&&i.senseId===x.senseId&&i.headword===x.headword&&i.pos===x.pos&&i.activation===false,'registry-binding');
  ok(x.pronunciation===null&&x.cefr===null&&x.frequency===null&&x.activation===false&&x.releaseStatus==='HOLD','enrichment-hold');
  const start=x.exampleEn.indexOf(x.target),end=start+x.target.length;ok(start>=0&&/^[a-z]+$/i.test(x.target)&&!/[a-z]/i.test(x.exampleEn[start-1]||'')&&!/[a-z]/i.test(x.exampleEn[end]||'')&&/^[A-Z].*[.!?]$/.test(x.exampleEn)&&/[\uac00-\ud7a3]/.test(x.exampleKo),'cue-target');
  const question={instructionKo:'다음 문장에서 표시된 단어의 의미를 떠올리세요.',headword:x.headword,pos:x.pos,contextEn:x.exampleEn,target:{text:x.target,start,end}};
  const reveal={displayGlossKo:x.meaningKo,senseScopeKo:x.senseScopeKo,exampleKo:x.exampleKo};
  return {lexemeId:x.lexemeId,senseId:x.senseId,lexicalDraftRevision:1,headword:x.headword,pos:x.pos,source:{sourceKey:s.sourceKey,locator:x.key,recordSha256:digest(x)},question,reveal,fieldReview:Object.fromEntries(fields.map(k=>[k,{valueSha256:digest(x[k]),sourceKey:s.sourceKey,locator:x.key+'.'+k,ai:'SAME_AUTHOR_SELF_REVIEW_ONLY',human:'NOT_RUN',rights:'HOLD'}])),questionSha256:digest(question),revealSha256:digest(reveal),reviewNote:x.reviewNote,independentAI:'NOT_RUN',rights:'HOLD',releaseStatus:'HOLD',activation:false,cardId:null};
 });
 const packets=[];for(let i=0;i<records.length;i+=6){const body={sourceKey:s.sourceKey,index:i/6,records:records.slice(i,i+6),status:'HOLD'};packets.push({packetId:'packet-'+digest(body),...body});}
 return {schemaVersion:1,mode:'INTERNAL_DRAFT_ONLY',releaseEligible:false,activation:false,records,packets};
}
function exportRuntime(){throw Error('runtime-activation-HOLD')}
module.exports={load,exportRuntime};
if(require.main===module){const x=load(fs.readFileSync(process.env.LEGACY_CATALOG));const b=wire(x);if(process.env.DRAFT_OUTPUT)fs.writeFileSync(process.env.DRAFT_OUTPUT,b);console.log('ALPHA07_DRAFTS '+x.records.length+' rows '+x.packets.length+' packets SHA256='+hash(b));}
