// Independent QA worker only. No shell caching, lifecycle activation, or app data access.
import {ASSETS,assetURL,CACHE,verify,rangeResponse} from './optional-media.mjs';
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const a=ASSETS.find(a=>assetURL(a,self.location.href)===r.url);if(!a)return;
 e.respondWith((async()=>{try{const c=await caches.open(CACHE),hit=await c.match(r.url);if(hit){try{return rangeResponse(await verify(hit,a),r.headers.get('Range'))}catch{try{await c.delete(r.url)}catch{}}}}catch{}try{return await fetch(r)}catch{return new Response(null,{status:503})}})());});
