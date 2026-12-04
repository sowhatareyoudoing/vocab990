'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'), out=path.resolve(process.argv[2], 'adr029-private-qa');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'), pins=JSON.parse(sw.match(/^const ASSET_HASHES=(.*);$/m)[1]);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.mkdirSync(out);
const manifest={};for(const f of [...Object.keys(pins),'sw.js','supply.html','supply.js','supply-store.js']){
 const bytes=fs.readFileSync(path.join(f.startsWith('supply')?__dirname:root,f));
 const digest=crypto.createHash('sha256').update(bytes).digest('hex');if(pins[f]&&pins[f]!==digest)throw Error(f);
 fs.writeFileSync(path.join(out,f),bytes);manifest[f]=digest;
}fs.writeFileSync(path.join(out,'SHA256.json'),JSON.stringify(manifest,null,2)+'\n');
