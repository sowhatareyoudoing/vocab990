// Optional idle-time warmup. Never await this in the host-ready or launch path.
import {ASSETS,CACHE,assetURL,verify} from './optional-media.mjs';
const check=signal=>{if(signal?.aborted)throw Error('aborted')};
export async function primeOptional(a,{signal,base=location.href,storage=caches,request=fetch}={}){
 if(!ASSETS.includes(a))throw Error('unknown-asset');
 check(signal);const url=assetURL(a,base),c=await storage.open(CACHE);check(signal);
 const hit=await c.match(url);check(signal);
 if(hit){try{const b=await verify(hit,a);check(signal);return {asset:a.id,bytes:b.byteLength,source:'cache',verified:true}}catch(e){check(signal);await c.delete(url)}}
 check(signal);const b=await verify(await request(url,{signal,cache:'no-store',credentials:'same-origin',redirect:'error'}),a);check(signal);
 await c.put(url,new Response(b,{headers:{'Content-Type':'video/mp4','Content-Length':String(b.byteLength)}}));check(signal);
 const saved=await verify(await c.match(url),a);check(signal);
 return {asset:a.id,bytes:saved.byteLength,source:'network',verified:true};
}
