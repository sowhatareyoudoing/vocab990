// Independent QA worker for optional IDB asset experiment.
import {ASSETS,assetURL,rangeResponse} from './optional-media.mjs';import {readIDB} from './idb-asset-qa.mjs';
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const a=ASSETS.find(x=>assetURL(x,self.location.href)===r.url);if(!a)return;e.respondWith((async()=>{try{return rangeResponse(await readIDB(a,{base:self.location.href}),r.headers.get('Range'))}catch{try{return await fetch(r)}catch{return new Response(null,{status:503})}}})())});
