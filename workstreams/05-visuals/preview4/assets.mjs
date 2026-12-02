import {validAsset} from './core.mjs';
export const CACHE='vocab990-visual-lab-preview4-only';
const MAX_BYTES=8192, MAX_COUNT=12, MAX_TOTAL=65536;
export async function hashBytes(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
const tags=new Set(['svg','title','desc','g','rect','path','circle','ellipse','line','text','polygon','polyline']);
const attrs=new Set(['xmlns','viewBox','role','aria-labelledby','id','width','height','rx','ry','x','y','x1','x2','y1','y2','cx','cy','r','d','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','font-family','font-weight','font-size','text-anchor']);
export function safeSvg(text){
 if(/<!|<\?|\burl\s*\(|&|javascript:|data:/i.test(text))throw Error('unsafe markup');
 const d=new DOMParser().parseFromString(text,'image/svg+xml');
 if(d.querySelector('parsererror')||d.documentElement.localName!=='svg'||d.documentElement.getAttribute('viewBox')!=='0 0 360 224')throw Error('invalid svg');
 for(const e of d.querySelectorAll('*')){
  if(e.namespaceURI!=='http://www.w3.org/2000/svg'||!tags.has(e.localName))throw Error('element');
  for(const a of e.attributes){
   if(!attrs.has(a.name)||a.name.startsWith('on')||/[<>&]/.test(a.value))throw Error('attribute');
   if(['fill','stroke'].includes(a.name)&&!/^(none|#[0-9a-f]{3,8})$/i.test(a.value))throw Error('paint');
   if(a.name==='xmlns'&&a.value!=='http://www.w3.org/2000/svg')throw Error('namespace');
  }
 }
 return true;
}
export async function verifyResponse(response,a){
 if(!response?.ok||response.redirected||!/^image\/svg\+xml(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('response');
 const reader=response.body?.getReader();if(!reader)throw Error('body');
 const parts=[];let count=0;try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>a.bytes||count>MAX_BYTES)throw Error('oversize');parts.push(value)}}finally{await reader.cancel().catch(()=>{});}
 if(count!==a.bytes)throw Error('size');
 const bytes=new Uint8Array(count);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}
 if(await hashBytes(bytes)!==a.sha256)throw Error('digest');
 safeSvg(new TextDecoder('utf-8',{fatal:true}).decode(bytes));return bytes;
}
export class AssetManager{
 constructor({base=new URL('.',location.href),cacheStorage=globalThis.caches,fetcher=(...args)=>globalThis.fetch(...args),diagnose=()=>{}}={}){this.diagnose=diagnose;this.base=base;this.cacheStorage=cacheStorage;this.fetcher=fetcher;this.queue=Promise.resolve();}
 note(stage,error){try{this.diagnose(stage,error?.name||'Error',String(error?.message||'').slice(0,100))}catch{}}
 url(a){if(!validAsset(a))throw Error('asset metadata');const u=new URL(a.path,this.base);if(u.origin!==this.base.origin||!u.pathname.startsWith(this.base.pathname))throw Error('scope');u.searchParams.set('sha256',a.sha256);return u.href;}
 async load(a,{permitted=false,signal,cache=true}={}){
  if(!permitted)throw Error('not permitted');const url=this.url(a);let store=null;try{if(cache)store=await this.cacheStorage?.open(CACHE)}catch(e){this.note('cache-open',e)}
  if(signal?.aborted)throw Error('aborted');
  if(store){try{const hit=await store.match(url);if(hit){const bytes=await verifyResponse(hit,a);if(signal?.aborted)throw Error('aborted');return {bytes,source:'cache'}}}catch(e){if(signal?.aborted)throw Error('aborted');this.note('cache-read',e);try{await store.delete(url)}catch(e){this.note('cache-delete',e)}}}
  const response=await this.fetcher(url,{signal,redirect:'error',cache:'no-store',credentials:'same-origin'});const bytes=await verifyResponse(response,a);if(signal?.aborted)throw Error('aborted');
  if(store){const write=async()=>{if(signal?.aborted)return;try{
    const keys=await store.keys();let total=0;for(const k of keys){const v=await store.match(k);const size=Number(v?.headers.get('x-visual-bytes'));if(!Number.isInteger(size)||size<1||size>MAX_BYTES){await store.delete(k);continue}total+=size}
    let current=await store.keys();if(current.some(k=>k.url===url))return;
    while(current.length>=MAX_COUNT||total+bytes.length>MAX_TOTAL){const k=current.shift();if(!k)break;const v=await store.match(k);total-=Number(v?.headers.get('x-visual-bytes'))||0;await store.delete(k)}
    await store.put(url,new Response(bytes,{headers:{'content-type':'image/svg+xml','x-visual-bytes':String(bytes.length)}}));
  }catch(e){this.note('cache-write',e)}};this.queue=this.queue.then(write,write);await this.queue;}
  if(signal?.aborted)throw Error('aborted');return {bytes,source:'network'};
 }
}
