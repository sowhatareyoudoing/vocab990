'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{test}=require('node:test');
const {hash}=require('./replay-genesis.cjs');
const phases=['generate','normalize','queue','packets','commit','replay','export','verify','negative'];
function files(dir,prefix=''){
 return fs.readdirSync(dir).sort().flatMap(n=>{const rel=prefix+n,p=path.join(dir,n);return fs.lstatSync(p).isDirectory()?files(p,rel+'/'):[rel];});
}
for(const n of [500,1000,2000,4000])test('synthetic end-to-end '+n,()=>{
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'lexical-b7-scale-'));
 try{
  const runs=[];
  for(const tag of ['a','b']){
   const dir=path.join(root,'run-'+tag);fs.mkdirSync(dir);const metrics=[];
   for(const phase of phases){
    const r=spawnSync(process.execPath,[path.join(__dirname,'synthetic-scale.cjs'),String(n),dir,phase],{timeout:120000,maxBuffer:4*1024*1024});
    a.ifError(r.error);a.equal(r.status,0,r.stderr.toString());const m=JSON.parse(r.stdout);a.equal(m.phase,phase);a.ok(m.elapsedMs>0&&m.maxRssKiB>0&&m.units>0);metrics.push(m);
   }
   runs.push({dir,metrics});
  }
  const [x,y]=runs,fx=files(x.dir),fy=files(y.dir);a.deepEqual(fx,fy);let bytes=0;
  for(const f of fx){const b=fs.readFileSync(path.join(x.dir,f)),c=fs.readFileSync(path.join(y.dir,f));a.ok(b.equals(c),f);bytes+=b.length;}
  const v=x.metrics.find(m=>m.phase==='verify'),c=x.metrics.find(m=>m.phase==='commit'),e=x.metrics.find(m=>m.phase==='export');
  a.equal(v.counts.words,n);a.equal(v.activeFields,v.counts.eligible*2);a.equal(c.faults,2);a.equal(v.manifestSha256,e.manifestSha256);a.equal(x.metrics.at(-1).negatives,14);
  console.log('B7_2_RESULT '+JSON.stringify({n,counts:v.counts,packets:v.packets,events:c.events,activeFields:v.activeFields,bundleBytes:e.bundleBytes,allPersistentBytes:bytes,fileCount:fx.length,manifestSha256:v.manifestSha256,checkpoint:v.checkpoint,identical:true,negativeCases:14,recoveryCases:3,runs:runs.map(r=>r.metrics.map(({phase,elapsedMs,maxRssKiB,readBytes,writeBytes,units,unit,unitsPerSecond})=>({phase,elapsedMs:Math.round(elapsedMs*100)/100,maxRssKiB,readBytes,writeBytes,units,unit,unitsPerSecond:Math.round(unitsPerSecond*100)/100})))}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
