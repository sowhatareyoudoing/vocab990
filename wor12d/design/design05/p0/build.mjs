import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {solid,checkSurface} from '../../design04/solid.mjs';import {command,power,materials} from './models.mjs';import {makeGLB,verifyModel} from './glb.mjs';
const spec=JSON.parse(fs.readFileSync(new URL('../production-spec.json',import.meta.url),'utf8')),report={};
const out=new URL('out/',import.meta.url);fs.mkdirSync(out,{recursive:true});
for(const [id,fn] of Object.entries({command,power})){
 const boxes=fn(),surface=solid(boxes,.25,[4,0,4]);
 for(const q of surface.quads){const axes=q.points.map((p,i)=>{assert(p.every(x=>Number.isInteger(x*4)));const next=q.points[(i+1)%4],a=[0,1,2].filter(j=>p[j]!==next[j]);assert.equal(a.length,1);return a[0]});assert(axes[0]!==axes[1]&&axes[0]===axes[2]&&axes[1]===axes[3])}
 const checkedUnitFaces=checkSurface(surface,boxes,[4,0,4]),bytes=makeGLB(id,surface,materials),stats=verifyModel(id,boxes,surface,bytes,materials,spec);
 assert.deepEqual(Buffer.from(bytes),fs.readFileSync(new URL('assets/'+id+'.glb',import.meta.url)),'pinned bytes');
 report[id]={...stats,checkedUnitFaces,sha256:createHash('sha256').update(bytes).digest('hex')};
}
fs.writeFileSync(new URL('source.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
