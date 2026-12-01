'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {files}=JSON.parse(fs.readFileSync(path.join(__dirname,'asset-hashes.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.candidate.json'),'utf8'));
const digest=(alg,b)=>crypto.createHash(alg).update(b).digest('hex');
for(const [name,v] of Object.entries(files)){
 const b=fs.readFileSync(path.join(__dirname,name));
 assert.equal(digest('sha256',b),v.sha256,name);
 assert.equal(digest('sha1',Buffer.concat([Buffer.from('blob '+b.length),Buffer.from([0]),b])),v.blob,name);
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(b.toString('ascii',12,16),'IHDR');
 assert.equal(b.readUInt32BE(16),v.size); assert.equal(b.readUInt32BE(20),v.size);
 assert.equal(b[24],8);assert.equal(b[25],2);
 console.log('PASS',name,v.size+'x'+v.size,v.sha256);
}
for(const i of manifest.icons){assert.ok(files[i.src]);assert.equal(i.sizes,files[i.src].size+'x'+files[i.src].size);assert.equal(i.type,'image/png')}
assert.deepEqual(manifest.icons.map(x=>x.purpose),['any','any','maskable']);
console.log('PASS manifest candidate references');
