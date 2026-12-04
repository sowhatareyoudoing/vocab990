'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const {bundle} = require('./fixture-bundle.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
async function server() {
  const assets = {'/':['text/html','<!doctype html><title>Phase 4 synthetic shell</title><script src="/fixture.js"></script>'],
    '/fixture.js':['text/javascript',bundle()]};
  // Independent shell experiment. Embedded bytes are fixed at worker build time.
  // This fallback never serves application data, cross-origin requests or unknown paths.
  const script = 'const assets=' + JSON.stringify(assets) + ';\n' + `const cacheName='phase4-shell-v1';
    self.addEventListener('install', e=>e.waitUntil((async()=>{
      // The two immutable shell responses are embedded; optional cache failures must not disable them.
      try {
        const cache=await caches.open(cacheName);
        await cache.addAll(Object.keys(assets));
      } catch (err) { console.warn('Phase 4 fixture shell cache unavailable',err.name); }
      await self.skipWaiting();
    })()));
    self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
    self.addEventListener('message', e=>e.waitUntil((async()=>{
      const results={}; for(const path of Object.keys(assets)){const r=await caches.match(path,{cacheName});
        results[path]=r?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join(''):null}
      e.ports[0].postMessage(results);
    })()));
    self.addEventListener('fetch', e=>{
      const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==location.origin||url.search||!Object.hasOwn(assets,url.pathname))return;
      const [type,body]=assets[url.pathname]; e.respondWith(new Response(body,{headers:{'Content-Type':type,'X-Phase4-Source':'worker-embedded'}}));
    });`;
  let rejectShell=false, rejected=0;
  const srv=http.createServer((req,res)=>{
    if(rejectShell&&Object.hasOwn(assets,req.url)){rejected++;res.writeHead(503);res.end();return}
    const value=req.url==='/sw.js'?['text/javascript',script]:Object.hasOwn(assets,req.url)?assets[req.url]:null;
    if(!value){res.writeHead(404);res.end();return} res.writeHead(200,{'Content-Type':value[0],'Cache-Control':'no-store'});res.end(value[1]);
  });
  await new Promise((ok,bad)=>{srv.once('error',bad);srv.listen(0,'127.0.0.1',ok)});
  let closed=false;
  return {url:'http://127.0.0.1:'+srv.address().port+'/', hashes:Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,sha(v[1])])),
    rejectShellFetches(){rejectShell=true}, rejected:()=>rejected,
    async close(){if(closed)return;closed=true;await new Promise(ok=>{srv.close(ok);srv.closeAllConnections()})}};
}
module.exports={server};
