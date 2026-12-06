import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {solid,checkSurface} from '../../design04/solid.mjs';import {command,power,materialsFor} from './models.mjs';
import {execFileSync} from 'node:child_process';import {makeGLB,verifyModel} from './glb.mjs';
const spec=JSON.parse(fs.readFileSync(new URL('../production-spec.json',import.meta.url),'utf8')),report={};
const out=new URL('out/',import.meta.url);fs.mkdirSync(out,{recursive:true});
for(const [id,fn] of Object.entries({command,power})){
 const boxes=fn(),surface=solid(boxes,.25,[4,0,4]),materials=materialsFor(id);
 for(const q of surface.quads){const axes=q.points.map((p,i)=>{assert(p.every(x=>Number.isInteger(x*4)));const next=q.points[(i+1)%4],a=[0,1,2].filter(j=>p[j]!==next[j]);assert.equal(a.length,1);return a[0]});assert(axes[0]!==axes[1]&&axes[0]===axes[2]&&axes[1]===axes[3])}
 const checkedUnitFaces=checkSurface(surface,boxes,[4,0,4]),bytes=makeGLB(id,surface,materials),stats=verifyModel(id,boxes,surface,bytes,materials,spec);
 assert.deepEqual(Buffer.from(bytes),fs.readFileSync(new URL('assets/'+id+'.glb',import.meta.url)),'pinned bytes');
 report[id]={...stats,checkedUnitFaces,sha256:createHash('sha256').update(bytes).digest('hex')};
}
fs.writeFileSync(new URL('source.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report));

const baseline='0f842bee8e897f67f6c6454deeabda8167389f8b',hashes={command:'be35d2f4ef92ae46d08a59a96d0343fb2edd8311ef67b803a7ad56478ce2c9db',power:'daab146f78a4952c90ba9840dc1ff8a35f3152571bcde8c9b1ee7d5f91bd5b49'};
fs.mkdirSync(new URL('baseline/',out),{recursive:true});
for(const [id,hash] of Object.entries(hashes)){const b=execFileSync('git',['show',baseline+':wor12d/design/design05/p0/assets/'+id+'.glb']);assert.equal(createHash('sha256').update(b).digest('hex'),hash);fs.writeFileSync(new URL('baseline/'+id+'.glb',out),b)}
