'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const dest=path.resolve(process.argv[2]||'private-qa-package','adr029-private-qa');
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.mkdirSync(dest);
const root=path.resolve(__dirname,'../../..');
for(const name of ['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg','engram-xv-icon-192.png','engram-xv-icon-512.png','engram-xv-icon-maskable-512.png','engram-xv-apple-touch-icon-180.png']){
 const bytes=fs.readFileSync(path.join(root,name)),pinned=cp.execFileSync('git',['show','07271a74198fec32e1e0aea788a0169b39af5adb:'+name],{cwd:root});if(!bytes.equals(pinned))throw Error(name);
 fs.writeFileSync(path.join(dest,name),bytes)
}
for(const name of ['supply.html','supply.js'])fs.copyFileSync(path.join(__dirname,name),path.join(dest,name));
const hashes=Object.fromEntries(fs.readdirSync(dest).map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(dest,f))).digest('hex')]));
fs.writeFileSync(path.join(dest,'SHA256.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('Runtime 9/9 identical; public package contains no private media.');
