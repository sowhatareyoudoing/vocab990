'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {run}=require('./engine.cjs');
const pins={'VOC03_SOURCE_INVENTORY.json':'3822df74c9813d7db9097b996e97615e989c66cd','RIGHTS_LEDGER.json':'4d2b8ff26bc89d31be8d1f775facc8d1288a50ec','synthetic-fixture.json':'2572ac2cb3db47ea4eba15c4f837619dbc77518a','synthetic-labels.json':'193183b83313a24506d59757173cca829248e2e9','../catalog500.json':'b1f3f5904f9655f8299f69a2f3e6c3f6f717267e'};
function inputs(){
 return Object.entries(pins).map(([name,expected])=>{const buf=fs.readFileSync(path.join(__dirname,name));const hash=crypto.createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex');if(hash!==expected)throw Error('pinned input mismatch: '+name);return JSON.parse(buf.toString('utf8'))});
}
module.exports={inputs};
if(require.main===module){
 try{if(process.argv.length!==2)throw Error('fixed synthetic inputs only');const result=run(...inputs());const stored=JSON.parse(fs.readFileSync(path.join(__dirname,'SYNTHETIC_RESULTS.json'),'utf8'));const canonical=x=>JSON.stringify(x);if(canonical(stored)!==canonical(result))throw Error('aggregate reproduction mismatch');console.log(JSON.stringify({version:result.version,materialClass:result.materialClass,actual:result.actual,manifest:result.manifest,train:result.train,test:result.test,releaseReady:false}));}catch(e){console.error('VOC03 stopped: '+e.message);process.exitCode=1}
}
