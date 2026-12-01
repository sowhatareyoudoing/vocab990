"use strict";
const fs=require("node:fs"),path=require("node:path");
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const txt=x=>typeof x==="string"&&x.trim().length>0;
const norm=x=>x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function parseStrict(raw){
 must(typeof raw==="string"&&Buffer.byteLength(raw)<=32*1024*1024,"input size/type");
 const token=/[\x20\t\r\n]*(?:"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:])/y;
 let pos=0,n=0;function next(){token.lastIndex=pos;const m=token.exec(raw);must(m&&++n<=3000000,"invalid JSON/token limit");pos=token.lastIndex;return m[0].trim()}
 let t=next();function consume(expected){must(t===expected,"unexpected token");t=next()}
 function value(depth){must(depth<=64,"depth limit");if(t==="{"||t==="["){const isObj=t==="{",end=isObj?"}":"]",keys=new Set();t=next();if(t===end)return;while(true){if(isObj){must(t[0]==='"',"expected key");const k=JSON.parse(t);must(!["__proto__","constructor","prototype"].includes(k)&&!keys.has(k),"duplicate/unsafe property");keys.add(k);t=next();consume(":")}value(depth+1);t=next();if(t===end)return;consume(",")}}must(t[0]==='"'||/^(true|false|null|-?\d)/.test(t),"expected value")}
 value(0);must(/^[\x20\t\r\n]*$/.test(raw.slice(pos)),"trailing input");return JSON.parse(raw)
}
const urls={"American Heritage":w=>"https://www.ahdictionary.com/word/search.html?q="+w,Collins:w=>"https://www.collinsdictionary.com/us/dictionary/english/"+w,"Merriam-Webster":w=>"https://www.merriam-webster.com/dictionary/"+w,Oxford:w=>"https://www.oxfordlearnersdictionaries.com/definition/english/"+w};
function validate(d,m,legacy,{release=false}={}){
 try{
 must(obj(d)&&obj(m)&&obj(legacy),"root");
 must(d.format==="VOCAB990_CATALOG_CANDIDATE"&&d.catalogSchemaVersion===2&&m.format==="VOCAB990_CANDIDATE_MANIFEST","format");
 must(["real-candidate","synthetic"].includes(m.kind)&&txt(m.catalogVersion)&&d.catalogVersion===m.catalogVersion&&d.status==="staging-not-approved","version");
 must(!release||m.kind==="real-candidate","synthetic release");
 must(Array.isArray(legacy.rows)&&legacy.rows.length===24&&legacy.indexBlob===m.legacySourceBlob&&d.source?.indexBlob===legacy.indexBlob,"legacy source");
 must(Array.isArray(d.entries)&&Number.isSafeInteger(m.count)&&m.count>=24&&m.count===d.entries.length&&obj(m.ledger)&&Object.keys(m.ledger).length===m.count,"count");
 const old=new Map(legacy.rows.map((r,i)=>[r[9],{headword:r[0],legacyId:i}])),ids=new Set(),words=new Set(),sids=new Set();
 for(const r of d.entries){
 must(obj(r)&&typeof r.id==="string"&&/^v\d{6}$/.test(r.id)&&r.id!=="v000000"&&!ids.has(r.id),"id/duplicate");ids.add(r.id);
 must(txt(r.headword)&&norm(r.headword)===r.headword&&/^[a-z]+(?:[- ][a-z]+)*$/.test(r.headword)&&!words.has(norm(r.headword)),"headword/duplicate");words.add(norm(r.headword));
 const l=m.ledger[r.id],o=old.get(r.id);must(obj(l)&&l.headword===r.headword&&l.legacyId===(r.legacyId??null)&&Array.isArray(l.senses)&&new Set(l.senses).size===l.senses.length,"ledger");
 if(o)must(r.origin==="legacy"&&r.headword===o.headword&&r.legacyId===o.legacyId&&r.visual?.type==="legacy-reference"&&r.visual.id===r.id,"legacy mapping");else must(r.origin==="new"&&!Object.hasOwn(r,"legacyId")&&Number(r.id.slice(1))>=25&&r.visual?.type==="none","new ID");
 must(["active","retired"].includes(r.lifecycle)&&r.frequency===null&&["basic","intermediate","advanced"].includes(r.difficulty?.level)&&r.difficulty.method==="editorial-v1"&&txt(r.topic),"entry fields");
 must(obj(r.ipa)&&/^\/[a-zɐ-ʯˈˌːθðŋəɛæɑɔʊɪʃʒɡɹɝɚ]+\/$/u.test(r.ipa.us)&&txt(r.ipa.notation)&&txt(r.ipa.variantReview)&&Array.isArray(r.ipa.variants)&&r.ipa.variants.every(v=>obj(v)&&/^\/[^/\n]+\/$/.test(v.value)&&txt(v.status)&&txt(v.source)),"IPA");
 if(m.kind==="real-candidate"){const p=r.ipa.cmu;must(obj(p)&&p.name==="CMU Pronouncing Dictionary"&&p.url==="https://github.com/cmusphinx/cmudict"&&p.localPackageVersion==="1.1.3"&&date(p.accessed)&&p.status==="headword-entry-observed"&&Number.isSafeInteger(p.variants)&&p.variants>0&&txt(p.note),"CMU evidence")}
 must(obj(r.qc)&&["verified","review-needed","unreviewed"].includes(r.qc.status)&&date(r.qc.editorialReviewDate)&&txt(r.qc.note)&&obj(r.qc.fields)&&["ipa","pos","meaning","collocations","examples","translations"].every(k=>txt(r.qc.fields[k]))&&typeof r.qc.humanReview==="boolean"&&txt(r.qc.externalReview),"QC");
 if(release||r.qc.status==="verified")must(r.qc.status==="verified"&&r.qc.humanReview===true&&r.qc.externalReview==="complete"&&txt(r.qc.reviewerId)&&date(r.qc.humanReviewDate),"release/QC evidence");
 must(obj(r.rights)&&["examples","translations","dictionary"].every(k=>txt(r.rights[k])),"rights");
 if(release)must(r.rights.examples==="original-written-for-project"&&r.rights.translations==="original-written-for-project","release rights");
 must(Array.isArray(r.senses)&&r.senses.length>0&&r.senses.length===l.senses.length,"sense count");
 for(const s of r.senses){
 must(obj(s)&&typeof s.id==="string"&&s.id.startsWith(r.id+":")&&/^s\d{2,6}$/.test(s.id.split(":")[1])&&l.senses.includes(s.id)&&!sids.has(s.id),"sense identity");sids.add(s.id);
 must(["active","retired"].includes(s.lifecycle)&&["noun","verb","adjective","adverb"].includes(s.pos)&&txt(s.meaningKo)&&txt(s.rights),"sense fields");
 for(const k of ["collocations","examples"])must(Array.isArray(s[k])&&s[k].length&&s[k].every(a=>obj(a)&&txt(a.en)&&txt(a.ko)),k);
 must(Array.isArray(s.sources)&&s.sources.length,"sources");const direct=new Set();
 for(const x of s.sources){
 must(obj(x)&&txt(x.name)&&txt(x.scope)&&txt(x.evidence),"source fields");
 if(m.kind==="synthetic"&&x.status==="synthetic"){must(x.name==="fixture"&&x.url===null&&x.accessed===null&&x.level==="none","synthetic source");continue}
 must(Object.hasOwn(urls,x.name)&&x.url===urls[x.name](r.headword),"source whitelist");
 must(["lookup-pending","search-excerpt","direct-verified"].includes(x.status),"source status");
 if(x.status==="lookup-pending")must(x.accessed===null&&x.level==="none","pending source");
 else must(date(x.accessed)&&x.level===(x.status==="direct-verified"?"dictionary-entry":"partial"),"source evidence");
 if(x.status==="direct-verified")direct.add(x.name);
 }
 if(release||r.qc.status==="verified")must(direct.size>=2,"dual source");
 }
 }
 for(const id of old.keys())must(ids.has(id),"missing legacy");
 return [];
 }catch(e){return [String(e.message||e)]}
}
function rows(d){return [["id","headword","senseId","pos","ipaUS","meaningKo","collocations","examples","qc","lifecycle","senseLifecycle","sources"],...d.entries.flatMap(r=>r.senses.map(s=>[r.id,r.headword,s.id,s.pos,r.ipa.us,s.meaningKo,JSON.stringify(s.collocations),JSON.stringify(s.examples),r.qc.status,r.lifecycle,s.lifecycle,JSON.stringify(s.sources)]))]}
function toCSV(d){return rows(d).map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(",")).join("\r\n")+"\r\n"}
function parseCSV(s){must(typeof s==="string","CSV type");let out=[],row=[],i=0;while(i<s.length){must(s[i++]==='"',"CSV quote");let field="",closed=false;while(i<s.length){const c=s[i++];if(c==='"'){if(s[i]==='"'){i++;field+='"'}else{closed=true;break}}else field+=c}must(closed,"CSV unterminated");row.push(field);if(s[i]===","){i++;continue}must(s.slice(i,i+2)==="\r\n","CSV newline");i+=2;out.push(row);row=[]}must(row.length===0,"CSV incomplete");return out}
function checkCSV(d,s){try{const e=rows(d),a=parseCSV(s);must(JSON.stringify(e[0])===JSON.stringify(a[0]),"CSV header");const sort=r=>r.slice(1).sort((x,y)=>x[2].localeCompare(y[2]));must(JSON.stringify(sort(e))===JSON.stringify(sort(a)),"CSV mismatch");return []}catch(e){return [e.message]}}
function load(){return ["catalog-candidate-v02.json","catalog-manifest-v02.json","legacy-original.json"].map(n=>parseStrict(fs.readFileSync(path.join(__dirname,n),"utf8")))}
module.exports={validate,parseStrict,toCSV,checkCSV,load};
if(require.main===module){try{const [d,m,l]=load(),errors=[...validate(d,m,l,{release:process.argv.includes("--release")}),...checkCSV(d,fs.readFileSync(path.join(__dirname,"catalog-candidate-v02.csv"),"utf8"))];console.log(JSON.stringify({count:d.entries.length,errors}));process.exitCode=errors.length?1:0}catch(e){console.error(e.message);process.exitCode=1}}
