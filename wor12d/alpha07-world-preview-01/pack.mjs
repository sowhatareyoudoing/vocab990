// Additional immutable review pack in build output only.
import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import pin from '../pwa-preview-integrated-01/asset-pin.json' with {type:'json'};
import {V3_PIN,V3_PACK} from './world-preview.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const dist=new URL('../alpha05-core-01/dist/',import.meta.url),src=new URL('../../.alpha07-art/wor12d/design/alpha06-voxel-prototype/out/refine-v3/research-l1-v3.glb',import.meta.url);
const v3=await fs.readFile(src);assert.equal(v3.length,V3_PIN.bytes);assert.equal(hash(v3),V3_PIN.sha256);assert.equal(blob(v3),V3_PIN.gitBlobSha);
assert.equal(pin.assets.length,19);const out=new URL(V3_PACK+'/',dist);await fs.mkdir(out,{recursive:true});
const rows=[];for(const a of pin.assets){const old=await fs.readFile(new URL('models/'+a.id+'.glb',dist));assert.equal(blob(old),a.gitBlobSha);assert.equal(old.length,a.bytes);const bytes=a.id===V3_PIN.logicalId?v3:old;await fs.writeFile(new URL(a.id+'.glb',out),bytes);rows.push({...a,bytes:bytes.length,gitBlobSha:blob(bytes),sha256:hash(bytes),...(a.id===V3_PIN.logicalId?{sourceCommit:V3_PIN.commit,assetPath:'out/refine-v3/research-l1-v3.glb',triangles:V3_PIN.triangles,materialPrimitives:V3_PIN.materialPrimitives,visualCandidate:'alpha06-research-l1-v3'}:{})});}
await fs.writeFile(new URL('manifest.json',out),JSON.stringify({status:'internal-art-HOLD',pin:V3_PIN,assets:rows},null,2));console.log('ALPHA07_V3_PACK '+JSON.stringify({assets:rows.length,changed:rows.filter((a,i)=>a.gitBlobSha!==pin.assets[i].gitBlobSha).map(a=>a.id),bytes:rows.reduce((n,a)=>n+a.bytes,0),candidate:V3_PIN.sha256}));
