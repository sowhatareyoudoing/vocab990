'use strict';
// Research candidate, finite authored lexicon; NOT a pretrained model or general English tagger.
const VERSION='voc03-0.2.0-alpha.1-rule';
const need=(x,m)=>{if(!x)throw Error(m)};
const functionPOS=new Map(Object.entries({a:'DET',an:'DET',the:'DET',this:'DET',that:'DET',these:'DET',those:'DET',each:'DET',our:'DET',your:'DET',his:'DET',her:'DET',their:'DET',my:'DET',i:'PRON',we:'PRON',you:'PRON',they:'PRON',he:'PRON',she:'PRON',it:'PRON',can:'AUX',will:'AUX',could:'AUX',would:'AUX',must:'AUX',should:'AUX',may:'AUX',might:'AUX',do:'AUX',does:'AUX',did:'AUX',is:'AUX',are:'AUX',was:'AUX',were:'AUX',be:'AUX',been:'AUX',has:'AUX',have:'AUX',had:'AUX',not:'PART',to:'PART',and:'CCONJ',or:'CCONJ',but:'CCONJ',in:'ADP',on:'ADP',at:'ADP',by:'ADP',from:'ADP',for:'ADP',of:'ADP',with:'ADP',before:'ADP',after:'ADP',please:'INTJ',today:'ADV',yesterday:'ADV',soon:'ADV',online:'ADV',early:'ADV',what:'PRON',when:'ADV',where:'ADV',why:'ADV'}));
const nouns=new Set('clerk room reservation manager invoice delivery cost team resource receipt courier package charge customer refund order table record date employee appointment training schedule book hall project shift folder supply issue seal answer response expense payment month week office file cover report board request shipment box department assistant parcel fee handbook desk door meeting client vendor contract agreement document account balance credit bill notice application interview warehouse service inventory equipment budget deadline policy screen label product surface material terminal venue session ticket branch director staff supervisor factory supplier passenger guest accommodation ledger'.split(' '));
const verbs=new Set('confirm review allocate submit deliver request check call include need read order list explain choose remain book record cover approve go meet prepare arrive contain show start open close paint attend leave use re-enter arrange pay file process apply cancel charge balance credit reserve sign discuss ship send receive update enter handle maintain repair provide contact report'.split(' '));
const adj=new Set('quiet small new large green blue red white correct intact available protective missing early final annual monthly outstanding current revised urgent temporary official digital remote eligible mandatory'.split(' '));
const irregular=new Map(Object.entries({went:'go',gone:'go',met:'meet',read:'read',sent:'send',paid:'pay',received:'receive',was:'be',were:'be',is:'be',are:'be',been:'be',had:'have',has:'have',did:'do',does:'do',done:'do',children:'child',men:'man',women:'woman'}));
const known=w=>nouns.has(w)||verbs.has(w)||adj.has(w);
const modal=new Set(['can','will','could','would','must','should','may','might','to','please','do','does','did']);
function normalize(text){
 need(typeof text==='string'&&text.length<=20000,'bounded synthetic text');
 let normalized='',map=[];
 // Map each normalized UTF-16 unit to its source grapheme span. Not a complete Unicode segmentation engine.
 for(const m of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)){
  const piece=m[0].normalize('NFKC').replace(/[’‘]/g,"'").replace(/[‐‑]/g,'-').replace(/[–—]/g,' ');
  normalized+=piece;for(let i=0;i<piece.length;i++)map.push([m.index,m.index+m[0].length]);
 }
 return {normalized,map};
}
function tokenize(text){
 const {normalized,map}=normalize(text),out=[];let sentence=0;
 const emit=(m,word,sub=0)=>{const start=map[m.index][0],end=map[m.index+m[0].length-1][1];out.push({surface:text.slice(start,end),word,start,end,sub,sentence})};
 for(const m of normalized.matchAll(/\p{L}[\p{L}\p{M}]*(?:[-'][\p{L}\p{M}]+)*'?|\p{N}+(?:[.,]\p{N}+)*|[.!?;:]/gu)){
  const w=m[0].toLowerCase();if(/^[.!?;:]$/.test(w)){sentence++;continue}
  const expansions={"can't":['can','not'],"cannot":['can','not'],"won't":['will','not'],"shan't":['shall','not']};
  const ex=Object.hasOwn(expansions,w)?expansions[w]:w.endsWith("n't")&&w.length>3?[w.slice(0,-3),'not']:null;
  if(ex){ex.forEach((part,i)=>emit(m,part,i));continue}
  emit(m,w);
 }
 return out;
}
function lemmaOf(w){
 if(irregular.has(w))return irregular.get(w);
 if(w.endsWith("'s")||w.endsWith("'")){const s=w.replace(/'s$|'$/,'');if(known(s))return s;if(s!==w)return lemmaOf(s)}
 if(known(w)||functionPOS.has(w))return w;
 const candidates=[];
 if(w.endsWith('ies'))candidates.push(w.slice(0,-3)+'y');
 if(w.endsWith('es'))candidates.push(w.slice(0,-2),w.slice(0,-1));
 if(w.endsWith('s'))candidates.push(w.slice(0,-1));
 if(w.endsWith('ed'))candidates.push(w.slice(0,-1),w.slice(0,-2),w.slice(0,-3));
 if(w.endsWith('ing'))candidates.push(w.slice(0,-3)+'e',w.slice(0,-3),w.slice(0,-4));
 return candidates.find(known)||w;
}
function analyze(text){
 const raw=tokenize(text);const rows=raw.map((t,i)=>{
  const w=t.word,l=lemmaOf(w),prev=raw[i-1]?.sentence===t.sentence?raw[i-1].word:'',next=raw[i+1]?.sentence===t.sentence?raw[i+1].word:'';
  let pos='X';
  if(/^\p{N}/u.test(w))pos='NUM';
  else if(functionPOS.has(w))pos=functionPOS.get(w);
  else if(/^zx[a-z]{3}q$/.test(w))pos='X'; // artificial stress vocabulary stays unknown, not a claim about real English.
  else if(nouns.has(l)&&verbs.has(l)){
   if(modal.has(prev)||(/(?:ed|ing)$/.test(w)&&w!==l))pos='VERB';
   else if(functionPOS.get(prev)==='DET'||adj.has(prev)||w.endsWith("'s")||w.endsWith("'"))pos='NOUN';
   else if(i===0&&w.endsWith('s')&&verbs.has(lemmaOf(next)))pos='NOUN';
   else if(['we','they','you','i','he','she','it'].includes(prev)||nouns.has(lemmaOf(prev))&&prev!=='')pos='VERB';
  }else if(adj.has(l))pos='ADJ';else if(nouns.has(l))pos='NOUN';else if(verbs.has(l))pos='VERB';
  const kind=pos==='NUM'?'number':functionPOS.has(w)?'function':'content';
  return {...t,lemma:l,upos:pos,kind,sense:null,senseStatus:'not_in_inventory'};
 });
 for(let i=0;i<rows.length;i++){
  const t=rows[i],l=t.lemma;if(!['book','record','order','cover','charge','file'].includes(l))continue;
  const local=rows.slice(i+1,i+7).filter(u=>u.sentence===t.sentence).map(u=>u.lemma),prior=rows.slice(Math.max(0,i-2),i).filter(u=>u.sentence===t.sentence).map(u=>u.lemma);
  const hits=[];const has=(...xs)=>xs.some(x=>local.includes(x));
  if(l==='book'&&t.upos==='VERB'){if(has('expense','cost','payment','ledger','account'))hits.push('book.account');if(has('room','hall','ticket','venue','accommodation'))hits.push('book.reserve')}
  if(l==='book'&&t.upos==='NOUN'&&!has('account','ledger'))hits.push('book.volume');
  if(l==='record'&&t.upos==='VERB'&&has('payment','meeting','delivery','order','date','interview','transaction','session'))hits.push('record.document');
  if(l==='record'&&t.upos==='NOUN')hits.push('record.entry');
  if(l==='order'&&t.upos==='VERB'){if(has('file','document','label')&&has('date','by'))hits.push('order.arrange');if(has('supply','package','product','equipment','material','item'))hits.push('order.request')}
  if(l==='order'&&t.upos==='NOUN'&&!has('court'))hits.push('order.request_noun');
  if(l==='cover'&&t.upos==='NOUN'&&prior.includes('protective'))hits.push('cover.protection');
  if(l==='cover'&&t.upos==='VERB'){if(has('cost','charge','expense','fee'))hits.push('cover.pay');if(has('table','surface'))hits.push('cover.overlay');if(has('shift'))hits.push('cover.substitute');if(has('issue','topic','policy'))hits.push('cover.discuss')}
  if(l==='charge'&&t.upos==='VERB'){if(has('fee','cost','customer','account'))hits.push('charge.bill');if(has('battery','device'))hits.push('charge.power')}
  if(l==='file'&&t.upos==='VERB'&&has('report','application','claim','document'))hits.push('file.submit');
  if(hits.length===1){t.sense=hits[0];t.senseStatus='rule_match'}else t.senseStatus=hits.length?'conflict_abstain':'insufficient_context';
 }
 return rows;
}
const MWES=[['in','advance'],['credit','card'],['purchase','order'],['due','date'],['customer','service']];
function expressions(rows){const result=[];for(let i=0;i<rows.length;i++){for(const pat of MWES){const slice=rows.slice(i,i+pat.length);if(slice.length===pat.length&&slice.every((x,j)=>x.sentence===rows[i].sentence&&x.lemma===pat[j]))result.push({lemma:pat.join(' '),start:slice[0].start,end:slice.at(-1).end,kind:'authored_phrase_candidate'})}}return result}
module.exports={VERSION,normalize,tokenize,analyze,expressions};
