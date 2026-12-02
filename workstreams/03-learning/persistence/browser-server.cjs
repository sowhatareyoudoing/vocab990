'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const files=['persistence/browser-fixture.cjs','persistence/storage-telemetry.cjs','persistence/database.cjs','persistence/idb-kernel.cjs','persistence/paged-replay.cjs','persistence/frame-backup.cjs','persistence/frame-restore.cjs','persistence/byte-transport.cjs','persistence/domain.cjs','persistence/supplement.cjs','persistence/verified-checkpoint.cjs','persistence/reference/safety-v350.cjs','migration/migration-proof.cjs','migration/reference/safety-v341.cjs','simulator/model-v2.cjs','simulator/research-journal-v4.cjs'];
function source(){
 const entries=files.map(f=>JSON.stringify(f)+':function(module,require){\n'+fs.readFileSync(path.join(root,f),'utf8')+'\n}');
 return '(function(){const files={'+entries.join(',')+'},cache={};function load(p){if(cache[p])return cache[p].exports;if(!files[p])throw Error("module "+p);const m={exports:{}};cache[p]=m;files[p](m,s=>{const out=[];for(const q of (p.split("/").slice(0,-1).join("/")+"/"+s).split("/")){if(q==="..")out.pop();else if(q!==".")out.push(q)}return load(out.join("/"))});return m.exports}window.fixture=load("persistence/browser-fixture.cjs")})()';
}
async function server(){
 const js=source(),html='<!doctype html><meta charset="utf-8"><title>ADR-017 synthetic QA</title><script src="/bundle.js"></script>';
 const srv=http.createServer((req,res)=>{if(req.url==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(js)}else if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}else{res.writeHead(404);res.end()}});
 await new Promise((ok,bad)=>{srv.once('error',bad);srv.listen(0,'127.0.0.1',ok)});return {url:'http://127.0.0.1:'+srv.address().port+'/',close:()=>new Promise(ok=>srv.close(ok))};
}
module.exports={source,server};
