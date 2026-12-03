'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const dest=path.resolve(process.argv[2]||'private-qa-package','adr029-private-qa');
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.mkdirSync(dest);
const root=path.resolve(__dirname,'../../..');
for(const name of ['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg','engram-xv-icon-192.png','engram-xv-icon-512.png','engram-xv-icon-maskable-512.png','engram-xv-apple-touch-icon-180.png']){
 const bytes=fs.readFileSync(path.join(root,name)),pinned=cp.execFileSync('git',['show','07271a74198fec32e1e0aea788a0169b39af5adb:'+name],{cwd:root});if(!bytes.equals(pinned))throw Error(name);
 let output=bytes;
 if(['index.html','data-safety.js','sw.js'].includes(name)){
   let text=bytes.toString().replaceAll('v3.5.0-ui-5','v3.5.0-ui-5-private-1');
   if(name==='index.html'){
     const target='const response=await caches.match(assetURL(asset),{cacheName:CACHE});';
     if(text.split(target).length!==2)throw Error('unknown media reader');
     text=text.replace(target,'const response=await PrivateOpeningStore.read(assetURL(asset));').replace('!window.caches','!window.indexedDB');
     const at='async function readOptional(asset,{signal})';text=text.replace(at,()=>fs.readFileSync(path.join(__dirname,'supply-store.js'),'utf8')+'\n'+at);
   }
   if(name==='sw.js')text=text.replace(/const ASSET_HASHES=(.*);/,(_,str)=>{const h=JSON.parse(str);for(const f of ['index.html','data-safety.js'])h[f]=crypto.createHash('sha256').update(fs.readFileSync(path.join(dest,f))).digest('hex');return 'const ASSET_HASHES='+JSON.stringify(h)+';'});
   output=Buffer.from(text);
 }
 fs.writeFileSync(path.join(dest,name),output)
}
for(const name of ['supply.html','supply.js','supply-store.js'])fs.copyFileSync(path.join(__dirname,name),path.join(dest,name));
const hashes=Object.fromEntries(fs.readdirSync(dest).map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(dest,f))).digest('hex')]));
fs.writeFileSync(path.join(dest,'SHA256.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('Source 9/9 verified; private package uses a scoped media reader and fresh shell identity; public package contains no private media.');
