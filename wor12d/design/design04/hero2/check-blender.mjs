// Reload the Blender exports independently of Blender's importer and compare with direct GLBs.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import validator from 'gltf-validator';

const folder=path.resolve(process.argv[2]??'evidence/cycles');
const direct=new URL('../out/hero2/',import.meta.url);
const results={};
async function inspect(bytes) {
  const loader=new GLTFLoader();
  const object=(await loader.parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
  object.updateMatrixWorld(true);
  const surfaces=[],pbr={},v=new T.Vector3();
  const vertex=(attr,i,matrix,normal)=>{
    v.fromBufferAttribute(attr,i);
    if (normal) v.applyNormalMatrix(matrix); else v.applyMatrix4(matrix);
    return v.toArray().map(value=>Math.round(value*1e5)).join(',');
  };
  object.traverse(mesh=>{
    if (!mesh.isMesh) return;
    const material=mesh.material;
    const name=material.name.replace(/\.\d{3}$/,'');
    pbr[name]=[...material.color.toArray(),material.metalness,material.roughness,
               ...material.emissive.toArray().map(c=>c*material.emissiveIntensity)];
    const g=mesh.geometry, transform=mesh.matrixWorld;
    const normalMatrix=new T.Matrix3().getNormalMatrix(transform);
    const count=g.index?.count??g.attributes.position.count;
    for (let i=0;i<count;i+=3) {
      const corners=[0,1,2].map(offset=>{
        const j=g.index?g.index.getX(i+offset):i+offset;
        return vertex(g.attributes.position,j,transform,false)+'/'+vertex(g.attributes.normal,j,normalMatrix,true);
      });
      const rotations=[0,1,2].map(k=>[...corners.slice(k),...corners.slice(0,k)].join('|'));
      surfaces.push(name+':'+rotations.sort()[0]);
    }
  });
  return {surfaces:surfaces.sort(),pbr};
}
for (const id of ['command','terrain']) {
  const bytes=await fs.readFile(path.join(folder,id+'-blender.glb'));
  const {issues}=await validator.validateBytes(new Uint8Array(bytes),{uri:id+'-blender.glb'});
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const expected=await inspect(await fs.readFile(new URL(id+'.glb',direct)));
  const actual=await inspect(bytes);
  assert.equal(actual.surfaces.length,expected.surfaces.length);
  assert(actual.surfaces.every((f,i)=>f===expected.surfaces[i]),id+' triangle/winding/material/normal parity');
  assert.deepEqual(Object.keys(actual.pbr).sort(),Object.keys(expected.pbr).sort());
  for (const [name,values] of Object.entries(actual.pbr)) {
    assert(values.every((n,i)=>Math.abs(n-expected.pbr[name][i])<1e-5),id+' material '+name);
  }
  results[id]={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,
               checkedTriangles:actual.surfaces.length,issues};
}
console.log(JSON.stringify(results,null,2));
