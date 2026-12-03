'use strict';
// B7-1: anchored replay and atomic internal bundle publication. Legacy B6 unchanged.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {canonical}=require('./replay-genesis.cjs'),{read}=require('./synthetic-ledger.cjs'),{make}=require('./export-review.cjs');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const wire=v=>Buffer.from(canonical(v)+'\n');
function readTrusted(g,trial,expected){
 check(expected&&typeof expected==='object','independent expected checkpoint required');
 const v=read(g,trial);check(canonical(v.checkpoint)===canonical(expected),'trusted checkpoint mismatch');return v;
}
function anchoredBundle(g,trial,expected){
 readTrusted(g,trial,expected);const b=make(g,trial);
 check(canonical(b.manifest.syntheticCheckpoint)===canonical(expected),'trusted checkpoint changed during export');return b;
}
function rootDir(dir){
 const p=path.resolve(dir),root=fs.realpathSync(os.tmpdir());
 check(path.dirname(p)===root&&/^lexical-b7-out-[A-Za-z0-9]+$/.test(path.basename(p)),'temporary B7 output root required');
 check(fs.lstatSync(p).isDirectory()&&fs.realpathSync(p)===p,'unsafe output root');
 for(const n of fs.readdirSync(p))check(n==='published'||/^\.stage-[a-f0-9-]+$/.test(n),'unexpected output entry');
 return p;
}
function syncDir(p){const fd=fs.openSync(p,'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function verifyAt(p,b){
 check(fs.existsSync(p),'no published bundle');
 check(fs.lstatSync(p).isDirectory()&&fs.realpathSync(p)===p,'unsafe published bundle');
 a.deepEqual(fs.readdirSync(p).sort(),Object.keys(b.files).sort(),'bundle file set mismatch');
 for(const [n,bytes] of Object.entries(b.files)){const f=path.join(p,n);check(fs.lstatSync(f).isFile(),'unsafe bundle file');check(fs.readFileSync(f).equals(bytes),'bundle bytes mismatch: '+n);}
 return b.manifest;
}
function verifyPublished(g,trial,expected,dir){const root=rootDir(dir);return verifyAt(path.join(root,'published'),anchoredBundle(g,trial,expected));}
function publish(g,trial,expected,dir,hook=()=>{}){
 const root=rootDir(dir),target=path.join(root,'published'),b=anchoredBundle(g,trial,expected);
 if(fs.existsSync(target)){const m=verifyAt(target,b);syncDir(root);return {status:'NOOP',manifest:m};}
 const stage=path.join(root,'.stage-'+randomUUID());fs.mkdirSync(stage,{mode:0o700});
 try{
  const names=Object.keys(b.files).filter(n=>n!=='manifest.json').sort().concat('manifest.json');
  for(let i=0;i<names.length;i++){
   const n=names[i],bytes=b.files[n],fd=fs.openSync(path.join(stage,n),'wx',0o600);
   try{
    if(i===0){const half=Math.floor(bytes.length/2);fs.writeFileSync(fd,bytes.subarray(0,half));hook('partial-file');fs.writeFileSync(fd,bytes.subarray(half));}
    else fs.writeFileSync(fd,bytes);
    fs.fsyncSync(fd);
   }finally{fs.closeSync(fd);}
   if(i===0)hook('first-file');
  }
  verifyAt(stage,b);syncDir(stage);hook('before-publish');
  try{fs.renameSync(stage,target);}catch(e){
   if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;
   const m=verifyAt(target,b);syncDir(root);return {status:'NOOP',manifest:m};
  }
  hook('after-publish');syncDir(root);hook('after-sync');
  return {status:'COMMITTED',manifest:b.manifest};
 }finally{if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});}
}
module.exports={readTrusted,publish,verifyPublished};
if(require.main===module){
 try{
  const args=process.argv.slice(2);check(args.length===5&&['publish','verify','read'].includes(args[3])&&!args.some(x=>x.startsWith('--')),'internal anchored operations only');
  const [genesis,trial,anchor,mode,dir]=args,g=fs.readFileSync(genesis),bytes=fs.readFileSync(anchor),expected=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  check(wire(expected).equals(bytes),'noncanonical anchor');
  const hook=p=>{if(process.env.LEXICAL_B7_KILL===p)process.kill(process.pid,'SIGKILL');};
  const result=mode==='read'?readTrusted(g,trial,expected):mode==='publish'?publish(g,trial,expected,dir,hook):verifyPublished(g,trial,expected,dir);
  process.stdout.write(wire(result));
 }catch(e){console.error('B7-1 rejected: '+e.message);process.exitCode=1;}
}
