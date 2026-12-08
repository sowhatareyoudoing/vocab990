import catalog from "../lexicon/alpha04-refine-01/catalog.json" with {type:"json"};
const ok=(v,m)=>{if(!v)throw Error(m)};
ok(location.origin==="http://127.0.0.1:18765"&&location.pathname==="/wor12d-alpha03-lex-pilot/"&&isSecureContext,"lex-origin");
ok(catalog.profile==="alpha04-general-lex-refined-v1"&&catalog.mode==="internal-research"&&catalog.externalHosting==="HOLD"&&catalog.releaseEligible===false&&catalog.independentHuman==="NOT_RUN"&&catalog.records.length===24,"catalog-gate");
document.documentElement.dataset.profile=catalog.profile;
document.documentElement.dataset.activation="HOLD";
const list=document.getElementById("entries");const ids=new Set();
for(const r of catalog.records){ok(r.identityStatus==="PERMANENT_RESERVED_INTERNAL"&&r.activation===false&&r.rights==="HOLD"&&r.releaseStatus==="HOLD"&&r.pronunciation===null&&r.cefr===null&&r.frequency===null&&!ids.has(r.senseId),"record-gate");ids.add(r.senseId);const article=document.createElement("article");article.dataset.sense=r.senseId;article.dataset.lexeme=r.lexemeId;for(const [tag,value] of [["h2",r.headword],["p",r.pos],["p",r.meaningKo],["p",r.senseScopeKo],["p",r.example.en],["p",r.example.ko]]){const n=document.createElement(tag);n.textContent=value;article.append(n);}list.append(article);}
document.getElementById("search").oninput=e=>{const q=e.target.value.trim().toLowerCase();for(const n of list.children)n.hidden=!n.textContent.toLowerCase().includes(q);};
