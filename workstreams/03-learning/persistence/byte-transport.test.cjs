'use strict';
const a=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const t=require('./byte-transport.cjs'),file=require('./node-file-transport.cjs'),b=require('./frame-backup.cjs'),d=require('./domain.cjs');
const hash=async s=>createHash('sha256').update(s).digest('hex');
async function collect(it){const out=[];for await(const x of it)out.push(x);return out}
async function* split(buf,n){for(let i=0;i<buf.length;i+=n)yield buf.subarray(i,i+n)}
async function run(){
 const groups=[],test=async(n,f)=>{await f();groups.push(n)},dir=await fs.mkdtemp(path.join(os.tmpdir(),'adr017-file-'));
 const values=['{"한글":"영어😀"}','{"second":true}'],packed=Buffer.concat(await collect(t.pack(values)));
 try{
  await test('UTF8 and length prefixes survive every small chunk boundary',async()=>{for(let n=1;n<=packed.length;n++)a.deepEqual(await collect(t.unpack(split(packed,n))),values)});
  await test('truncation magic zero and oversized length rejected',async()=>{for(let n=0;n<packed.length;n++)await a.rejects(()=>collect(t.unpack(split(packed.subarray(0,n),5))));const magic=Buffer.from(packed);magic[0]=0;await a.rejects(()=>collect(t.unpack([magic])));for(const size of [0,t.MAX_FRAME+1]){const bad=Buffer.from(packed);bad.writeUInt32BE(size,8);await a.rejects(()=>collect(t.unpack([bad])))}});
  await test('invalid UTF8 and BOM rejected',async()=>{const bad=Buffer.from(packed);bad[12]=255;await a.rejects(()=>collect(t.unpack([bad])));await a.rejects(async()=>collect(t.unpack(t.pack(['\ufeff{}','{}']))))});
  await test('Blob slices and writable adapter roundtrip',async()=>{const chunks=[],w={write:async v=>chunks.push(Buffer.from(v)),close:async()=>{},abort:async()=>{throw Error('unexpected abort')}};const written=await t.writeFrames(values,w),blob=new Blob(chunks);a.equal(written.bytes,blob.size);a.deepEqual(await collect(t.unpack(t.blobChunks(blob))),values)});
  await test('writable failure calls abort and never reports success',async()=>{let aborted=0,closed=0;await a.rejects(()=>t.writeFrames(values,{write:async()=>{throw Error('injected write failure')},close:async()=>{closed++},abort:async()=>{aborted++}}));a.equal(aborted,1);a.equal(closed,0)});
  await test('real exclusive file, no overwrite, readback',async()=>{const dst=path.join(dir,'small.v990');const r=await file.writeNewFile(dst,values);a.equal((await fs.stat(dst)).size,r.bytes);a.deepEqual(await collect(file.readFile(dst)),values);await a.rejects(()=>file.writeNewFile(dst,['{}','{}']),{code:'EEXIST'});a.deepEqual(await collect(file.readFile(dst)),values)});
  await test('producer failure leaves partial file and refuses overwrite',async()=>{const dst=path.join(dir,'partial.v990');async function* broken(){yield values[0];throw Error('producer stopped')}await a.rejects(()=>file.writeNewFile(dst,broken()));await a.rejects(()=>collect(file.readFile(dst)));await a.rejects(()=>file.writeNewFile(dst,values),{code:'EEXIST'})});
  let stress;await test('real file roundtrip 102000 commands with frame SHA256 and replay',async()=>{
   const T=Date.UTC(2026,0,1),words=Array.from({length:4000},(_,i)=>({wordId:'v'+String(i+1).padStart(6,'0'),senseIds:['fixture-'+String(i+1).padStart(6,'0')+'-s01'],retired:false})),cards=d.cardCatalog(words,{r:{}}),ids=cards.filter(c=>c.modality==='orthographic_semantic').map(c=>c.cardId),seq=102000;
   const meta={...d.newMeta('a'.repeat(64)),phase:'active',revision:seq+2,seq,activationAt:T,lastAt:T+24*86400000+39000+100};
   const header={format:b.FORMAT,version:b.VERSION,meta,source:{fixture:true,catalog:words},cards};
   function* commands(){let k=0,s=0;for(let c=0;c<25;c++)for(let g=0;g<40;g++){const sessionId='s-'+c+'-'+g,at=T+c*86400000+g*1000,cs=ids.slice(g*100,g*100+100);let payload={eventId:'start-'+sessionId,type:'start',sessionId,at,cardIds:cs};yield {eventId:payload.eventId,seq:++s,payload};for(let i=0;i<100;i++){payload={eventId:'r-'+k,type:'recall',sessionId,at:at+i,cardId:cs[i],assessment:'objective',responseMode:'typed',correct:k++%7!==0,attempted:true,hintUsed:false,revealedBeforeResponse:false,reason:'review'};yield {eventId:payload.eventId,seq:++s,payload}}payload={eventId:'close-'+sessionId,type:'close',sessionId,at:at+100};yield {eventId:payload.eventId,seq:++s,payload}}}
   const it=commands(),dst=path.join(dir,'large.v990');let served=0;const frames=b.encode(header,{hash,readPage:async(after,n)=>{a.equal(after,served);const page=[];while(page.length<n){const x=it.next();if(x.done)break;page.push(x.value);served++}return page}});
   const w0=performance.now(),written=await file.writeNewFile(dst,frames),writeMs=performance.now()-w0;let done=null,count=0;const sink={begin:async()=>{},page:async f=>{count+=f.events.length},finish:async f=>{done=f;return f}};
   const r0=performance.now();await b.decode(file.readFile(dst),{hash,sink});const readMs=performance.now()-r0;
   a.equal(count,seq);a.equal(done.projection.memory.length,4000);a.equal(done.projection.daily.reduce((s,x)=>s+x.count,0),100000);a.equal(done.pages,399);a.equal((await fs.stat(dst)).size,written.bytes);
   await fs.truncate(dst,written.bytes-1);done=null;await a.rejects(()=>b.decode(file.readFile(dst),{hash,sink}));a.equal(done,null);
   stress={commands:seq,recalls:100000,pages:399,bytes:written.bytes,writeMs,readMs,mode:'native filesystem; counting/replay sink, not IndexedDB'};
  });return {groups,stress};
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
if(require.main===module)run().then(x=>console.log(JSON.stringify({node:process.version,...x},null,2))).catch(e=>{console.error(e);process.exitCode=1});
module.exports={run};
