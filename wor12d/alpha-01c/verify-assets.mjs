import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import pin from './asset-pin.json' with {type:'json'};
import {initialProjection,projectWorld,appearance} from './projection.mjs';
import {witness} from './vendor/world-04/catalog.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),git=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(pin.assets.length,19);assert.equal(new Set(pin.assets.map(a=>a.id)).size,19);
const hashes={};for(const a of pin.assets){const b=read('public/models/'+a.id+'.glb');assert.equal(b.length,a.bytes);assert.equal(git(b),a.gitBlobSha);const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.equal(j.nodes[0].extras.appearanceId,a.id);assert.equal(appearance(a.type,a.level),a.id);hashes[a.id]=sha(b);}
for(const [p,h] of Object.entries(pin.worldSources))assert.equal(git(read(p)),h);
const start=initialProjection();assert.equal(start.buildings.length,6);assert.equal(start.width,8);assert.equal(start.depth,7);assert(start.buildings.every(b=>b.level===1&&b.pivot[1]===0));
const max=projectWorld(witness().max);assert.equal(max.buildings.length,12);assert.equal(max.buildings.find(b=>b.type==='fabrication').pivot[1],1);
console.log(JSON.stringify({verifiedAssets:19,initial: start.buildings.map(b=>[b.model,b.pivot]),witnessInstances:max.buildings.length,hashes}));
