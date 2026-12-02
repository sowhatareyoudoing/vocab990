'use strict';
// Fixed artificial generator; no external file or real exam input.
const VERSION='adr026-stress-1',SCALES=[10000,100000,1000000],N=4000,G=20;
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
function word(i){return 'zx'+String.fromCharCode(97+Math.floor(i/676),97+Math.floor(i/26)%26,97+i%26)+'q'}
function id(w){if(!/^zx[a-z]{3}q$/.test(w))throw Error('non-synthetic token');const i=(w.charCodeAt(2)-97)*676+(w.charCodeAt(3)-97)*26+w.charCodeAt(4)-97;need(i<N,'out of synthetic vocabulary');return i}
function* documents(scale){need(SCALES.includes(scale),'fixed synthetic scale only');let state=990;const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state};for(let d=0;d<scale/100;d++){const ids=Array.from({length:100},(_,i)=>d<40?d*100+i:Math.floor(next()/4294967296*N));yield {id:d,group:d%G,section:d%2?'RC':'LC',ids,text:ids.map(word).join(' ')+'.'}}}
function shingles(ids){const out=new Set();for(let i=0;i+2<ids.length;i++)out.add(ids[i]*N*N+ids[i+1]*N+ids[i+2]);return [...out].sort((a,b)=>a-b)}
function intersection(a,b){let i=0,j=0,n=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){n++;i++;j++}else if(a[i]<b[j])i++;else j++}return n}
function nearIndex(){
 const exact=new Set(),rows=[],postings=new Map();let comparisons=0;
 return {add(ids,group){
  const key=ids.join(',');need(!exact.has(key),'exact duplicate');exact.add(key);
  const x=shingles(ids),prefix=x.slice(0,x.length-Math.ceil(.85*x.length)+1),candidates=new Set();
  for(const k of prefix)for(const i of postings.get(k)||[])candidates.add(i);
  for(const i of candidates){const y=rows[i];if(y.group===group)continue;comparisons++;const n=intersection(x,y.shingles),d=x.length+y.shingles.length-n;need(!d||n/d<.85,'cross-group near duplicate')}
  const i=rows.length;rows.push({group,shingles:x});for(const k of prefix){if(!postings.has(k))postings.set(k,[]);postings.get(k).push(i)}
 },metrics:()=>({documents:rows.length,exactKeys:exact.size,nearComparisons:comparisons,threshold:.85,algorithm:'ordered trigram prefix index; exact cross-group Jaccard verification; same-group near matches not classified'})};
}
function run(analyze,scale,method,clock=()=>Date.now()){
 need(SCALES.includes(scale),'fixed scale');const start=clock(),dedup=nearIndex(),counts=new Uint32Array(N),oracle=new Uint32Array(N),df=new Uint32Array(N),groupCounts=Array.from({length:G},()=>new Uint32Array(N)),groupTotals=new Uint32Array(G),left=new Uint32Array(N),right=new Uint32Array(N),pairs=new Map();let tokens=0,unknown=0,seq=2166136261,docs=0,lc=0,rc=0,pairTotal=0;
 for(const d of documents(scale)){
  dedup.add(d.ids,d.group);docs++;
  const ts=analyze(d.text);need(ts.length===100,'token count mismatch');
  const observed=new Set();
  for(let i=0;i<100;i++){
   const t=ts[i],k=id(t.lemma);need(k===d.ids[i],'lemma or order mismatch');
   oracle[d.ids[i]]++;counts[k]++;groupCounts[d.group][k]++;groupTotals[d.group]++;tokens++;observed.add(k);if((t.upos??t.pos)==='X')unknown++;
   seq=Math.imul(seq^k,16777619)>>>0;
   if(i){const a=id(ts[i-1].lemma),p=a*N+k;pairs.set(p,(pairs.get(p)||0)+1);left[a]++;right[k]++;pairTotal++}
  }
  for(const k of observed)df[k]++;
  if(d.section==='LC')lc+=100;else rc+=100;
 }
 need(tokens===scale&&docs===scale/100&&lc+rc===scale,'denominator');
 need(counts.every((x,i)=>x===oracle[i]&&x>0),'4000 unique and oracle parity');
 need(pairTotal===scale-docs,'pair boundary');
 let sumPairs=0,pmiFinite=0;for(const [k,n] of pairs){sumPairs+=n;const a=Math.floor(k/N),b=k%N;need(Number.isFinite(Math.log2(n*pairTotal/(left[a]*right[b]))),'PMI');pmiFinite++}need(sumPairs===pairTotal,'pair denominator');
 const train=Array.from({length:12},(_,i)=>i),validation=[12,13,14,15],test=[16,17,18,19];
 const trainCounts=Array.from(counts,(_,k)=>train.reduce((a,g)=>a+groupCounts[g][k],0));
 const rank=Array.from({length:N},(_,i)=>i).filter(i=>trainCounts[i]>0).sort((a,b)=>trainCounts[b]-trainCounts[a]||a-b);
 const held=gs=>{const den=gs.reduce((a,g)=>a+groupTotals[g],0);return [100,500,1000,2000,4000].map(k=>{const selected=rank.slice(0,k),hits=selected.reduce((a,x)=>a+gs.reduce((s,g)=>s+groupCounts[g][x],0),0);need(hits<=den,'coverage denominator');return {k,selected:selected.length,hits,den,coverage:hits/den}})};
 let dpSum=0;for(let k=0;k<N;k++){let v=0,overlap=0,n=0;for(let g=0;g<G;g++){const c=groupCounts[g][k];n+=c;v+=Math.abs(c/counts[k]-groupTotals[g]/scale);overlap+=Math.min(c/counts[k],groupTotals[g]/scale)}need(n===counts[k]&&Math.abs(v/2-(1-overlap))<1e-8&&v/2<=1+1e-10,'dispersion parity');dpSum+=v/2}
 const validationMetrics=held(validation),testMetrics=held(test),ms=clock()-start;
 return {version:VERSION,method,scale,documents:docs,unique:N,unknownPOS:unknown,tokenSequenceFNV32:seq.toString(16).padStart(8,'0'),lc,rc,pairTotal,pairTypes:pmiFinite,dfTotal:df.reduce((a,b)=>a+b,0),meanDP:dpSum/N,split:{train,validation,test},validation:validationMetrics,test:testMetrics,dedup:dedup.metrics(),elapsedMs:ms,tokensPerSecond:ms>0?scale*1000/ms:null,peakRSSKiB:typeof process!=='undefined'&&process.resourceUsage?process.resourceUsage().maxRSS:null,actual:{tokens:0,frequency:null,rank:null},releaseReady:false};
}
module.exports={VERSION,SCALES,word,id,documents,nearIndex,run};
if(require.main===module){
 const method=process.argv[2],scale=Number(process.argv[3]);need(process.argv.length===4&&['baseline','candidate'].includes(method)&&SCALES.includes(scale),'fixed synthetic method and scale only');
 const e=method==='baseline'?require('../engine.cjs'):require('./candidate.cjs');
 console.log(JSON.stringify({environment:{node:process.version,platform:process.platform,arch:process.arch,cpu:require('node:os').cpus()[0]?.model,measurement:'fresh process elapsed; cumulative peak RSS includes runtime; no neural model inference'},...run(e.analyze,scale,method)}));
}
