'use strict';
// B7-3 offline replay of the exact v0.5.21 counted regression suites.
// No external source-fetch commands, no writes to frozen data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),a=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const mode=process.argv[2],root=path.resolve(process.argv[3]??'.');
const sha=b=>createHash('sha256').update(b).digest('hex');
const run=(args,label,expected=0)=>{
 const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024,timeout:120000,env:{...process.env,NODE_OPTIONS:''}});
 a.ifError(r.error);a.equal(r.signal,null,label);if(r.status!==expected){process.stderr.write(r.stdout??'');process.stderr.write(r.stderr??'');}
 a.equal(r.status,expected,label);return {stdout:r.stdout,stderr:r.stderr};
};
const prefix='workstreams/04-vocab/';
const validators=[],tests=[],gates=[],benchmarks=[];
function validator(name,args=[]){const r=run([prefix+name+'.cjs',...args],name);validators.push({name,args});console.log('B7_3_VALIDATOR '+JSON.stringify({name,args,status:'PASS',output:r.stdout.trim().slice(0,4000)}));}
function suite(name,count){
 const r=run(['--test',prefix+name+'.test.cjs'],name);
 const get=k=>{const m=r.stdout.match(new RegExp('^# '+k+' (\\d+)\\s*$','m'));a.ok(m,'missing TAP '+k);return Number(m[1]);};
 const x={name,tests:get('tests'),pass:get('pass'),fail:get('fail'),skipped:get('skipped')};
 a.deepEqual([x.tests,x.pass,x.fail,x.skipped],[count,count,0,0],name);tests.push(x);console.log('B7_3_SUITE '+JSON.stringify(x));
}
function gate(name,pattern){
 const r=run([prefix+name+'.cjs','--release'],name+' release',1);
 a.match(r.stdout+'\n'+r.stderr,pattern,name+' explicit gate rejection');gates.push(name);
 console.log('B7_3_RELEASE_REJECT '+JSON.stringify({name,exit:1,reason:(r.stdout+'\n'+r.stderr).trim().slice(0,1200)}));
}
function benchmark(name,args=['--expose-gc']){const r=run([...args,prefix+name+'.cjs'],name);benchmarks.push(name);console.log('B7_3_BENCHMARK '+JSON.stringify({name,output:r.stdout.trim().slice(0,3000)}));}
let custom=0;
if(mode==='frozen'){
 validator('validate');
 const r=run([prefix+'validate.test.cjs'],'13 custom');const cases=JSON.parse(r.stdout);
 a.equal(cases.length,13);a.ok(cases.every(c=>c.result==='PASS'));a.equal(new Set(cases.map(c=>c.name)).size,13);custom=13;console.log('B7_3_CUSTOM '+JSON.stringify(cases));
 validator('validate-v02');suite('validate-v02',40);gate('validate-v02',/release\/QC evidence/i);benchmark('benchmark-v02');
 validator('validate-toeic-pilot');suite('validate-toeic-pilot',15);
 validator('validate-toeic-v03');suite('validate-toeic-v03',23);gate('validate-toeic-v03',/release blocked/i);benchmark('benchmark-toeic-v03');
 for(let n=1;n<=4;n++)validator('validate-catalog500',['--batch='+n]);
 suite('validate-catalog500',27);gate('validate-catalog500',/release blocked/i);benchmark('benchmark-catalog500');
 validator('validate-catalog500-artifacts');
 // Three original workflow steps download external corpora/lists; intentionally NOT RUN.
 validator('validate-qc-release');suite('validate-qc-release',27);gate('validate-qc-release',/release gate locked/i);benchmark('benchmark-qc-release');
 suite('validate-qc-batches',7);
 for(const [v,count] of [['051',15],['053',22],['055',20],['056',18],['057',18]]){
  const n='validate-qc-direct-v'+v;validator(n);suite(n,count);gate(n,/release gate remains locked/i);
 }
}else if(mode==='sidecar'){
 const p='release-adr027/';
 for(const [v,count] of [['058',26],['059',18],['0510',21],['0511',18],['0512',22],['0513',28],['0514',24],['0515',15],['0516',19],['0517',19],['0518',19],['0519',19],['0520',20],['0521',21]]){
  if(v==='0510')suite(p+'validate-v0510-preflight',14);
  const n=p+'validate-v'+v;validator(n);suite(n,count);
  if(v==='058'){const r=run([prefix+n+'.cjs','--benchmark'],n+' benchmark');benchmarks.push(n);console.log('B7_3_BENCHMARK '+JSON.stringify({name:n,output:r.stdout.trim().slice(0,3000)}));}
  gate(n,/release gate remains locked/i);
 }
}else throw Error('unknown regression mode');
const tap=tests.reduce((n,t)=>n+t.tests,0),total=tap+custom;
a.equal(tap,mode==='frozen'?232:303);a.equal(total,mode==='frozen'?245:303);
const hashes={};for(const n of ['catalog500.json','catalog500.csv'])hashes[n]=sha(fs.readFileSync(path.join(root,prefix,n)));
a.deepEqual(hashes,{'catalog500.json':'c89e84573543c05b3de18cc7feacb25d3298274c34702ae35f83d50b92edd9c6','catalog500.csv':'cb066eb7e94b45ad432630d76ba5426d9dbe418a1916840d8c9f49139a78533a'});
console.log('B7_3_RESULT '+JSON.stringify({mode,node:process.version,tap,custom,total,tests,validators:validators.length,releaseRejections:gates.length,benchmarks:benchmarks.length,hashes,externalSourceStepsNotRun:mode==='frozen'?['catalog500-lexical-screen.py','catalog500-source-probe.py','qc-source-audit.py']:[],status:'PASS'}));
