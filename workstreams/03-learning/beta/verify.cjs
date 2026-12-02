'use strict';
// Offline Node runner. Run only from a trusted checkout of the pinned beta commit.
// No packages, network, production state, or storage writes. Report to stdout.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),pin='fbfa99d0c8eb8cba18142d375ed443a91b4d57e9';
const check=(x,m)=>{if(!x)throw Error(m)};
const safe=p=>typeof p==='string'&&/^(simulator|tests)\/[A-Za-z0-9._/-]+$/.test(p)&&p.split('/').every(x=>x!=='.'&&x!=='..'&&x!=='');
function read(rel){check(safe(rel),'unsafe lock path '+rel);const p=path.resolve(root,rel);check(p.startsWith(root+path.sep)&&fs.realpathSync(p).startsWith(root+path.sep)&&fs.lstatSync(p).isFile(),'invalid file '+rel);return fs.readFileSync(p)}
function verifyLocks(){
 const names=[['core',18],['experiments',15],['evidence',13]],seen=new Set();
 for(const [name,n] of names){
  const lock=JSON.parse(fs.readFileSync(path.join(__dirname,'lock-'+name+'.json'),'utf8'));
  check(lock.format==='VOCAB990_BETA_GIT_BLOB_LOCK'&&lock.sourceCommit===pin&&Object.keys(lock.entries).length===n,'lock metadata '+name);
  for(const [rel,expected] of Object.entries(lock.entries)){
   check(!seen.has(rel)&&/^[a-f0-9]{40}$/.test(expected),'lock duplicate/hash '+rel);seen.add(rel);
   const raw=read(rel),actual=crypto.createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
   check(actual===expected,'blob mismatch '+rel);
  }
 }
 check(seen.size===46,'lock total');return seen;
}
const tests=Object.freeze(['engine.test.cjs','node-smoke-v2.cjs','reference-v2.test.cjs','study-v2.test.cjs','learning-v3.test.cjs','research-v4.test.cjs','fsrs7-eval.test.cjs','horizon-v4.test.cjs','capacity-v4.test.cjs','balance-v4.test.cjs','guard-v4.test.cjs']);
function main(){
 const seen=verifyLocks(),out=[];
 for(const test of tests){
  const rel='tests/'+test;check(seen.has(rel),'unlocked test');
  const r=cp.spawnSync(process.execPath,[path.join(root,rel)],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:1024*1024,env:{...process.env,NODE_OPTIONS:''}});
  check(!r.error&&r.status===0&&!r.signal,'suite failure '+test+' '+String(r.error||r.stderr||r.signal));
  out.push({test,status:'PASS',stdout:r.stdout.trim()});
 }
 const {auditArchive,reproduce}=require('./checks.cjs'),readJson=name=>JSON.parse(read('simulator/'+name).toString('utf8'));
 const archive=auditArchive(readJson),replay=reproduce(readJson,require('../simulator/guard-study-v4.cjs').simulate);
 return {version:'0.4.0-beta.1',sourceCommit:pin,node:process.version,lockedFiles:seen.size,suites:out,archive,replay,engineeringStatus:'PASS',policyPromotion:'HOLD',productionIntegration:'NOT_AUTHORIZED'};
}
if(require.main===module){try{console.log(JSON.stringify(main(),null,2))}catch(e){console.error(e.message);process.exitCode=1}}
module.exports={main,verifyLocks};
