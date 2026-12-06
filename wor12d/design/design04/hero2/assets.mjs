import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { materials } from './model.mjs';

export function check(value,message) {
  if (!value) throw Error(message);
}
const loader=new GLTFLoader();
export const loadAsset=async url => (await loader.loadAsync(url)).scene;

function standard(name,[color,metalness,roughness,emission]) {
  return new T.MeshStandardMaterial({name,color,metalness,roughness,emissive:color,emissiveIntensity:emission});
}

// One indexed geometry per material; union rectangles keep hard normals.
function makeAsset(id,surface) {
  const group=new T.Group();
  group.name=id;
  group.userData=id==='command'
    ? {id,footprint:[2,2],gridMetres:4,front:'+Z',pivot:'ground-center'}
    : {role:'visual terrain',buildPlane:{metres:[16,16],y:0}};
  for (const [name,pbr] of Object.entries(materials)) {
    const positions=[],indices=[];
    for (const quad of surface.quads) {
      if (quad.mat!==name) continue;
      const start=positions.length/3;
      positions.push(...quad.points.flat());
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    if (!indices.length) continue;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,standard(name,pbr));
    mesh.name=id+'_'+name;
    group.add(mesh);
  }
  return group;
}

// Cross-check the serialized triangles against every audited source rectangle, including
// the fourth vertex and both windings. Material ownership is checked on the loaded draw.
function verifyLoaded(scene,surface) {
  const byMaterial=Map.groupBy(surface.quads,q => q.mat);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const name=mesh.material.name;
    const quads=byMaterial.get(name);
    check(quads,'unexpected or repeated primitive '+name);
    byMaterial.delete(name);
    const geo=mesh.geometry, pos=geo.attributes.position, normals=geo.attributes.normal;
    const index=geo.index;
    check(index.count===6*quads.length,'triangle count '+name);
    const v=new T.Vector3(), ab=new T.Vector3(), ac=new T.Vector3();
    const vertices=Array.from({length:3},()=>new T.Vector3());
    for (let i=0;i<index.count;i+=3) {
      const quad=quads[Math.floor(i/6)];
      const corners=i%6===0?[0,1,2]:[0,2,3];
      for (let j=0;j<3;j++) {
        const p=vertices[j].fromBufferAttribute(pos,index.getX(i+j));
        check(p.equals(v.fromArray(quad.points[corners[j]])),'serialized face/material '+name);
      }
      ab.subVectors(vertices[1],vertices[0]);
      ac.subVectors(vertices[2],vertices[0]);
      const normal=ab.cross(ac);
      check(normal.lengthSq()>0,'degenerate triangle');
      normal.normalize();
      for (let j=0;j<3;j++) check(normal.distanceTo(v.fromBufferAttribute(normals,index.getX(i+j)))<1e-6,'normal');
    }
    const material=mesh.material, reference=standard(name,materials[name]);
    check(['r','g','b'].every(k => Math.abs(material.color[k]-reference.color[k])<1e-5
          && Math.abs(material.emissive[k]*material.emissiveIntensity-reference.emissive[k]*reference.emissiveIntensity)<1e-5)
          && material.roughness===reference.roughness && material.metalness===reference.metalness,'PBR '+name);
    reference.dispose();
  });
  check(byMaterial.size===0,'missing primitive');
}

export async function buildAssets() {
  const surfaces=await (await fetch('../out/hero2/surfaces.json')).json();
  const assets={};
  for (const [id,surface] of Object.entries(surfaces)) {
    const source=makeAsset(id,surface);
    const exportBytes=async () => new Uint8Array(await new GLTFExporter().parseAsync(source,{binary:true}));
    const first=await exportBytes(), second=await exportBytes();
    check(first.length===second.length && first.every((value,i)=>value===second[i]),'nondeterministic GLB '+id);
    await window.saveAsset(id,Array.from(first));
    assets[id]=await loadAsset('../out/hero2/'+id+'.glb');
    const root=assets[id].getObjectByName(id);
    check(root,'missing asset root '+id);
    if (id==='command') {
      const contract=root.userData;
      check(contract.id==='command' && contract.footprint.join(',')==='2,2'
        && contract.gridMetres===4 && contract.front==='+Z' && contract.pivot==='ground-center','placement metadata');
    } else {
      check(root.userData.role==='visual terrain' && root.userData.buildPlane.y===0
        && root.userData.buildPlane.metres.join(',')==='16,16','terrain metadata');
    }
    assets[id].traverse(n=>check(!n.isCamera && !n.isLight,'cinematic rig in game GLB'));
    verifyLoaded(assets[id],surface);
  }
  return assets;
}
export function verifyPlacement(scene,terrain) {
  const v=new T.Vector3();
  const close=(a,b) => a.distanceTo(b)<1e-5;
  const hit=(object,x,y,z,dir) => new T.Raycaster(new T.Vector3(x,y,z),dir).intersectObject(object,true)[0];
  const down=new T.Vector3(0,-1,0), forward=new T.Vector3(0,0,1);
  // Nonzero integer min-cell anchor tests translation as well as rotation around +Y.
  const anchor=[2,3], pivot=new T.Vector3(4*(anchor[0]+1),0,4*(anchor[1]+1));
  scene.position.copy(pivot);
  const turns=[];
  for (let q=0;q<4;q++) {
    scene.rotation.y=q*Math.PI/2;
    scene.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(scene,true);
    const heading=forward.clone().transformDirection(scene.matrixWorld);
    check(close(b.min,v.set(8,0,12)) && close(b.max,v.set(16,9.25,20)),'anchor and bounds');
    check(close(heading,v.fromArray([[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][q])),'positive quarter-turn');
    check(hit(scene,pivot.x,20,pivot.z,down) && !hit(scene,pivot.x+4.1,20,pivot.z,down),'vertical pick');
    // Centre of the open vestibule: first horizontal hit must be behind the canopy lip.
    const entry=hit(scene,pivot.x+heading.x*7,1.7,pivot.z+heading.z*7,heading.clone().negate());
    check(entry && entry.distance>5.5 && entry.distance<7,'recessed door pick');
    turns.push({degrees:q*90,min:b.min.toArray(),max:b.max.toArray(),doorDistance:entry.distance});
  }
  scene.position.set(0,0,0); scene.rotation.y=0; scene.updateMatrixWorld(true);
  for (let x=-7.75;x<8;x+=.5) for (let z=-7.75;z<8;z+=.5) {
    const pick=hit(terrain,x,10,z,down);
    check(pick && Math.abs(pick.point.y)<1e-6,'loaded build plane');
  }
  return turns;
}
