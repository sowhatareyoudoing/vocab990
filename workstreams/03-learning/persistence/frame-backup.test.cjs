'use strict';
const a=require('node:assert/strict'),{createHash}=require('node:crypto'),d=require('./domain.cjs'),p=require('./paged-replay.cjs'),b=require('./frame-backup.cjs'),r=require('./frame-restore.cjs');
const hash=async s=>createHash('sha256').update(s).digest('hex'),copy=structuredClone,T=Date.UTC(2026,0,1),keys={meta:'id',source:'id',cards:'cardId',events:'eventId',sessions:'id',memory:'cardId',daily:'id',claims:'cardId'},names=Object.keys(keys);
function fixture(n=100,cycles=3){
 const words=Array.from({length:n},(_,i)=>({wordId:'v'+String(i+1).padStart(6,'0'),senseIds:['fixture-'+String(i+1).padStart(6,'0')+'-s01'],retired:false}));
 const cards=d.cardCatalog(words,{r:{}}),ids=cards.filter(c=>c.modality==='orthographic_semantic').map(c=>c.cardId),source={id:'source',input:{fixture:true,raw:'test'},catalog:words,legacyData:{session:null}},events=[];
 let k=0;for(let c=0;c<cycles;c++)for(let g=0;g<Math.ceil(n/100);g++){
  const at=T+c*86400000+g*1000,sessionId='s-'+c+'-'+g,cs=ids.slice(g*100,g*100+100);
  const push=payload=>events.push({eventId:payload.eventId,seq:events.length+1,payload});
  push({eventId:'start-'+sessionId,type:'start',sessionId,at,cardIds:cs});
  for(let i=0;i<cs.length;i++)push({eventId:'r-'+k,type:'recall',sessionId,at:at+i,cardId:cs[i],assessment:'objective',responseMode:'typed',correct:k++%7!==0,attempted:true,hintUsed:false,revealedBeforeResponse:false,reason:'review'});
  push({eventId:'close-'+sessionId,type:'close',sessionId,at:at+100});
 }
 const meta={...d.newMeta('a'.repeat(64)),phase:'active',revision:events.length+2,seq:events.length,activationAt:T,lastAt:events.at(-1)?.payload.at??null};
 return {header:{format:b.FORMAT,version:b.VERSION,meta,source,cards},events};
}
// Atomic in-memory adapter only. The real IndexedDB kernel is NOT exercised here.
function backend(f){
 const stores=Object.fromEntries(names.map(n=>[n,new Map()]));let fault=null,drift=false,seqs=new Map();
 const prepare=async()=>({source:f.header.source,cards:f.header.cards,sourceHash:f.header.meta.sourceHash});
 const checkSource=()=>a.equal(drift,false,'source drift');
 async function tx(_names,_mode,fn){
  const overlay=Object.fromEntries(names.map(n=>[n,new Map()]));
  const get=(n,k)=>overlay[n].has(k)?overlay[n].get(k):stores[n].get(k);
  const all=n=>{const m=new Map(stores[n]);for(const [k,v] of overlay[n])if(v===undefined)m.delete(k);else m.set(k,v);return [...m.values()]};
  const count=n=>{let c=stores[n].size;for(const [k,v] of overlay[n])if(v===undefined)c-=Number(stores[n].has(k));else c+=Number(!stores[n].has(k));return c};
  const put=(n,row,add)=>{const key=row[keys[n]];if(add)a.equal(get(n,key),undefined,'duplicate store key');overlay[n].set(key,copy(row))};
  const api={get:async(n,k)=>copy(get(n,k)),add:async(n,row)=>put(n,row,true),put:async(n,row)=>put(n,row,false),del:async(n,k)=>overlay[n].set(k,undefined),all:async n=>copy(all(n)),storeCount:async n=>count(n),eventCount:async()=>count('events'),eventPage:async(after,limit)=>{const out=[];for(let i=after+1;i<=after+limit;i++){const x=seqs.get(i);if(x)out.push(copy(x));else break}return out}};
  const value=await fn(api);
  if(fault==='abort'){fault=null;throw Error('injected abort')}
  for(const n of names)for(const [k,v] of overlay[n]){if(v===undefined)stores[n].delete(k);else stores[n].set(k,v);if(n==='events'&&v!==undefined)seqs.set(v.seq,v)}
  if(fault==='ack'){fault=null;throw Error('injected acknowledgement loss')}
  return value;
 }
 return {stores,sink:()=>r.createSink({tx,names,prepare,checkSource}),fault:x=>{fault=x},drift:()=>{drift=true},tamper:(seq,fn)=>{const row=seqs.get(seq);fn(row)},marker:()=>stores.meta.get(r.MARKER),meta:()=>stores.meta.get('meta')};
}
const stream=f=>b.encode(f.header,{hash,readPage:async(after,n)=>f.events.slice(after,after+n)});
async function collect(it){const out=[];for await(const v of it)out.push(v);return out}
const restore=(frames,store)=>b.decode(frames,{hash,sink:store.sink()});
async function run(){
 const groups=[],t=async(n,fn)=>{await fn();groups.push(n)},f=fixture(),frames=await collect(stream(f)),expected=d.replay(f.header.cards,f.events,T);
 await t('frame roundtrip and complete retry',async()=>{const x=backend(f),m=await restore(frames,x);a.equal(m.phase,'restore-staged');a.equal(x.marker(),undefined);a.equal(x.stores.events.size,306);for(const n of ['sessions','memory','daily','claims'])a.deepEqual(d.ordered([...x.stores[n].values()],keys[n]),expected[n]);a.deepEqual(await restore(frames,x),m)});
 await t('truncation leaves checkpoint and resume verifies existing prefix',async()=>{const x=backend(f);await a.rejects(()=>restore(frames.slice(0,2),x),/incomplete/);a.equal(x.marker().seq,256);a.equal(x.meta(),undefined);a.equal(x.stores.memory.size,0);await restore(frames,x);a.equal(x.stores.events.size,306)});
 await t('footer missing or trailing records never finalize',async()=>{for(const input of [frames.slice(0,-1),[...frames,frames.at(-1)]]){const x=backend(f);await a.rejects(()=>restore(input,x));a.equal(x.marker().seq,306);a.equal(x.meta(),undefined)}});
 await t('duplicate key, bad digest and page reorder rejected',async()=>{for(const input of [[frames[0].replace('"kind":','"kind":"header","kind":')],[frames[0],frames[1].replace(/"digest":"[a-f0-9]{64}"/,'"digest":"'+'0'.repeat(64)+'"')],[frames[0],frames[2],frames[1],frames[3]]]){const x=backend(f);await a.rejects(()=>restore(input,x));a.equal(x.meta(),undefined)}});
 await t('tampered prefix rejected on retry',async()=>{const x=backend(f);await a.rejects(()=>restore(frames.slice(0,2),x));x.tamper(2,row=>{row.payload.correct=!row.payload.correct});await a.rejects(()=>restore(frames,x),/prefix conflict/);a.equal(x.meta(),undefined)});
 await t('checkpoint chain mismatch rejected',async()=>{const x=backend(f);await a.rejects(()=>restore(frames.slice(0,2),x));x.marker().chain='b'.repeat(64);await a.rejects(()=>restore(frames,x),/checkpoint chain/);a.equal(x.meta(),undefined)});
 await t('page commit abort and lost acknowledgement recovery',async()=>{for(const fault of ['abort','ack']){const x=backend(f);async function* broken(){yield frames[0];x.fault(fault);yield frames[1]}await a.rejects(()=>restore(broken(),x));a.equal(x.marker().seq,fault==='abort'?0:256);a.equal(x.stores.events.size,x.marker().seq);a.equal(x.meta(),undefined);await restore(frames,x);a.equal(x.stores.events.size,306)}});
 await t('finalization abort and lost acknowledgement recovery',async()=>{for(const fault of ['abort','ack']){const x=backend(f);async function* broken(){yield* frames;x.fault(fault)}await a.rejects(()=>restore(broken(),x));a.equal(Boolean(x.meta()),fault==='ack');await restore(frames,x);a.equal(x.stores.events.size,306);a.equal(x.stores.memory.size,100)}});
 await t('occupied active target and source drift fail closed',async()=>{const x=backend(f);await restore(frames,x);x.meta().phase='active';await a.rejects(()=>restore(frames,x),/target already active/);a.equal(x.stores.events.size,306);const y=backend(f);async function* drift(){yield frames[0];y.drift();yield* frames.slice(1)}await a.rejects(()=>restore(drift(),y));a.equal(y.marker().seq,0);a.equal(y.meta(),undefined)});
 await t('different stream cannot overwrite partial import',async()=>{const x=backend(f);await a.rejects(()=>restore(frames.slice(0,2),x));const g=fixture(100,4);await a.rejects(()=>restore(stream(g),x));a.equal(x.marker().seq,256);a.equal(x.stores.events.size,256)});
 await t('empty active backup restores without invented events',async()=>{const g=fixture(24,0),x=backend(g);await restore(stream(g),x);a.equal(x.meta().seq,0);a.equal(x.stores.events.size,0);a.equal(x.stores.memory.size,0)});
 let stress;await t('102000 commands streamed through codec with real SHA256',async()=>{const g=fixture(4000,25),start=performance.now();let count=0,total=0,largest=0,done;const sink={begin:async()=>{},page:async f=>{count+=f.events.length},finish:async f=>{done=f;return f}};async function* measure(){for await(const s of stream(g)){const n=Buffer.byteLength(s);total+=n;largest=Math.max(largest,n);yield s}}await b.decode(measure(),{hash,sink});a.equal(count,102000);a.equal(done.projection.memory.length,4000);a.equal(done.projection.daily.reduce((s,x)=>s+x.count,0),100000);stress={commands:count,recalls:100000,pages:done.pages,bytes:total,maxFrameBytes:largest,elapsedMs:performance.now()-start}});
 return {groups,stress};
}
if(require.main===module)run().then(x=>console.log(JSON.stringify({node:process.version,...x},null,2))).catch(e=>{console.error(e);process.exitCode=1});
module.exports={run};
