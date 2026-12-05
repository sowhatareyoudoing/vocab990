// LEX-01: staging only, no release path.
function validateDraft(batch){
 const fail=(x)=>{throw new Error(x)};
 const nonblank=(x)=>typeof x==="string"&&x.trim().length>0;
 if(batch?.schemaVersion!==1||batch.scope!=="RESEARCH_DRAFT_ONLY"||batch.status!=="HOLD"||!Array.isArray(batch.rows)||!batch.rows.length)fail("batch");
 const senses=new Set(),lexemes=new Map(),headwords=new Map(),examples=new Set();
 for(const r of batch.rows){
  if(!/^draft-(legacy|new)-[1-9]\d*$/.test(r.candidateLexemeId)||!r.candidateSenseId?.startsWith(r.candidateLexemeId+"-")||!/^[1-9]\d*$/.test(r.candidateSenseId.slice(r.candidateLexemeId.length+1)))fail("draft-id");
  if(senses.has(r.candidateSenseId))fail("duplicate-sense");senses.add(r.candidateSenseId);
  if(!nonblank(r.headword)||!nonblank(r.meaningKo)||!["noun","verb","adjective","adverb","pronoun","determiner","preposition","conjunction","interjection"].includes(r.pos))fail("lexical-field");
  const head=r.headword.normalize("NFKC").toLowerCase().trim();
  if((lexemes.has(r.candidateLexemeId)&&lexemes.get(r.candidateLexemeId)!==head)||(headwords.has(head)&&headwords.get(head)!==r.candidateLexemeId))fail("lexeme-conflict");lexemes.set(r.candidateLexemeId,head);headwords.set(head,r.candidateLexemeId);
  if(r.status!=="HOLD"||r.rights!=="HOLD"||r.independentReview!=="NOT_RUN"||r.independentReference!=="NOT_RUN"||r.permanentIds!==null)fail("hold-bypass");
  if(r.frequency!==null||r.difficulty!==null||r.cefr!==null||r.priority!=="pilot-only")fail("unsupported-metric");
  if(r.pronunciation?.dialect!=="en-US"||!nonblank(r.pronunciation.ipa)||!/^\/[^/]+\/$/.test(r.pronunciation.ipa)||!nonblank(r.pronunciation.notation)||r.pronunciation.variants!==null)fail("pronunciation");
  if(!r.grammar||!Array.isArray(r.grammar.patterns)||!r.grammar.patterns.length||!r.grammar.patterns.every(nonblank)||(r.pos==="noun"&&!nonblank(r.grammar.countability))||(r.pos==="verb"&&!nonblank(r.grammar.transitivity)))fail("grammar");
  for(const key of ["collocations","examples"]){if(!Array.isArray(r[key])||!r[key].length||!r[key].every(p=>nonblank(p.en)&&nonblank(p.ko)))fail("bilingual-pair");}
  for(const e of r.examples){const k=e.en.trim().normalize("NFKC").toLowerCase();if(examples.has(k))fail("duplicate-example");examples.add(k);}
  if(!["HIGH_PENDING","MEDIUM_PENDING"].includes(r.risk)||r.visual!==null)fail("risk-visual");
  if(r.origin==="LEGACY_B0"){if(!/^draft-legacy-/.test(r.candidateLexemeId)||!nonblank(r.provenance?.wordId)||!nonblank(r.provenance?.slotId)||!/^[a-f0-9]{40}$/.test(r.provenance?.ref)||!/^[a-f0-9]{40}$/.test(r.provenance?.blob)||!nonblank(r.provenance?.path)||r.aiReview!=="HISTORICAL_SAME_AI")fail("legacy-provenance");}
  else if(r.origin==="AI_AUTHORED"){if(!/^draft-new-/.test(r.candidateLexemeId)||r.provenance?.externalTextImported!==false||r.provenance?.author!=="AI"||r.aiReview!=="SAME_AI_REREAD")fail("author-provenance");}
  else fail("origin");
 }
 return {lexemes:lexemes.size,senses:senses.size,releaseReady:0};
}

function releaseProjection(){throw new Error("LEX01: release disabled; independent QC and rights approval required");}

function selfTest(batch){
 const results=[];const clone=()=>JSON.parse(JSON.stringify(batch));
 const run=(name,fn,expected)=>{try{fn();results.push({name,pass:expected===null,actual:"accepted"});}catch(e){results.push({name,pass:e.message===expected,actual:e.message});}};
 run("valid-hold",()=>validateDraft(batch),null);
 const cases=[
 ["duplicate sense",x=>x.rows.push(x.rows[0]),"duplicate-sense"],
 ["fake release",x=>x.rows[0].status="RELEASE","hold-bypass"],
 ["rights promotion",x=>x.rows[0].rights="ALLOW","hold-bypass"],
 ["false independent review",x=>x.rows[0].independentReview="PASS","hold-bypass"],
 ["permanent ID allocation",x=>x.rows[0].permanentIds={lexemeId:"lex_0000000000000001"},"hold-bypass"],
 ["invented CEFR",x=>x.rows[0].cefr="B1","unsupported-metric"],
 ["invented rank",x=>x.rows[0].frequency={rank:1},"unsupported-metric"],
 ["missing translation",x=>x.rows[0].examples[0].ko="","bilingual-pair"],
 ["missing grammar",x=>x.rows[0].grammar=null,"grammar"],
 ["missing source pin",x=>x.rows[0].provenance.blob=null,"legacy-provenance"],
 ["unknown pronunciation variants asserted",x=>x.rows[0].pronunciation.variants=[],"pronunciation"],
 ["same lemma split",x=>{x.rows[x.rows.length-2].candidateLexemeId="draft-new-9";x.rows[x.rows.length-2].candidateSenseId="draft-new-9-1";},"lexeme-conflict"],
 ["duplicate example",x=>x.rows[1].examples[0]=x.rows[0].examples[0],"duplicate-example"],
 ["fake reference",x=>x.rows[0].independentReference="PASS","hold-bypass"]];
 for(const [name,mutate,expected] of cases)run(name,()=>{const x=clone();mutate(x);validateDraft(x);},expected);
 run("release projection refuses",()=>releaseProjection(batch),"LEX01: release disabled; independent QC and rights approval required");
 return results;
}
export {validateDraft,releaseProjection,selfTest};
