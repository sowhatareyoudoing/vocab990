import assert from 'node:assert/strict';import {test} from 'node:test';import {readFile} from 'node:fs/promises';import {ASSETS,CACHE,assetURL} from './optional-media.mjs';import {primeOptional} from './optional-cache-qa.mjs';
const a=ASSETS[0],base='https://ux02.invalid/mock.html',url=assetURL(a,base),bytes=await readFile(new URL('./assets/'+a.file,import.meta.url));
function fixture({putError=false,badReadback=false,abortOnFetch=false}={}){const data=new Map(),ctrl=new AbortController();let puts=0,fetches=0,deletes=0;
 const c={match:async k=>data.get(k)?.clone(),delete:async k=>{deletes++;return data.delete(k)},put:async(k,r)=>{puts++;if(putError)throw Error('quota');data.set(k,badReadback?new Response(new Uint8Array(a.bytes)):r.clone())}};
 const storage={open:async name=>{assert.equal(name,CACHE);return c}},request=async k=>{assert.equal(k,url);fetches++;if(abortOnFetch)ctrl.abort();return new Response(bytes)};
 return {data,ctrl,options:{base,storage,request,signal:ctrl.signal},stats:()=>({puts,fetches,deletes})}}
test('prime writes only verified full asset and reads it back',async()=>{const f=fixture();assert.deepEqual(await primeOptional(a,f.options),{asset:a.id,bytes:a.bytes,source:'network',verified:true});assert.deepEqual(f.stats(),{puts:1,fetches:1,deletes:0})});
test('prime valid hit uses no network or write',async()=>{const f=fixture();f.data.set(url,new Response(bytes));assert.equal((await primeOptional(a,f.options)).source,'cache');assert.deepEqual(f.stats(),{puts:0,fetches:0,deletes:0})});
test('prime corrupt entry deleted and repaired',async()=>{const f=fixture();f.data.set(url,new Response(new Uint8Array(a.bytes)));assert.equal((await primeOptional(a,f.options)).source,'network');assert.deepEqual(f.stats(),{puts:1,fetches:1,deletes:1})});
test('prime storage write rejection is not reported ready',async()=>{const f=fixture({putError:true});await assert.rejects(primeOptional(a,f.options),/quota/);assert.equal(f.stats().puts,1)});
test('prime corrupt readback is not reported ready',async()=>{const f=fixture({badReadback:true});await assert.rejects(primeOptional(a,f.options),/hash/)});
test('prime aborted fetch never writes',async()=>{const f=fixture({abortOnFetch:true});await assert.rejects(primeOptional(a,f.options),/aborted/);assert.equal(f.stats().puts,0)});
