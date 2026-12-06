import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildAssets, check, loadAsset, verifyPlacement } from './assets.mjs';

const old = {
  command: await loadAsset('../out/command.glb'),
  terrain: await loadAsset('../out/terrain.glb'),
};
const hero=await buildAssets();
const turns=verifyPlacement(hero.command,hero.terrain);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
document.body.append(renderer.domElement);

const scene=new T.Scene();
scene.background=new T.Color('#141E2B');
const environment=new RoomEnvironment();
const pmrem=new T.PMREMGenerator(renderer);
const probe=pmrem.fromScene(environment,.04);
scene.environment=probe.texture;
scene.environmentIntensity=.43;
environment.dispose(); pmrem.dispose();
const rig=new T.Group(), earlierRig=new T.Group();
scene.add(rig,earlierRig);
rig.add(new T.HemisphereLight(0xc9ddfb,0x787375,.44));
function sun(color,power,xyz,parent=rig) {
  const light=new T.DirectionalLight(color,power);
  light.position.fromArray(xyz);
  parent.add(light,light.target);
  return light;
}
const key=sun(0xffe4be,3.15,[-12,16,10]);
key.castShadow=true;
key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:85});
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias=-.00015;
key.shadow.normalBias=.015;
sun(0xa9d0ff,2.0,[8,11,-13]);
// The original Hero.1 studio, used solely with the final model for a lighting control.
earlierRig.add(new T.HemisphereLight(0xd9e7ff,0x77716a,1.35));
const earlierKey=sun(0xffe8ce,3.5,[-12,23,16],earlierRig);
earlierKey.castShadow=true;
earlierKey.shadow.mapSize.set(2048,2048);
Object.assign(earlierKey.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:85});
earlierKey.shadow.camera.updateProjectionMatrix();
earlierKey.shadow.bias=-.00025;
earlierKey.shadow.normalBias=.035;
sun(0xaccdff,1.1,[17,10,-9],earlierRig);
sun(0xd1e7ff,1.8,[-8,10,-15],earlierRig);
earlierRig.visible=false;
const floor=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshStandardMaterial({
  color:'#232831',metalness:.04,roughness:.95
}));
floor.rotation.x=-Math.PI/2; floor.position.y=-.015; floor.receiveShadow=true;
const variants={hero1:old,hero2:hero};
for (const variant of Object.values(variants)) {
  for (const obj of Object.values(variant)) obj.traverse(mesh => {
    if (mesh.isMesh) mesh.castShadow=mesh.receiveShadow=true;
  });
}

const views={
  front:    {w:900,h:720,dir:[.76,.51,1.3]},
  rear:     {w:900,h:720,dir:[-.68,.45,-1.3]},
  low:      {w:900,h:720,dir:[.45,.105,1.3]},
  mobile:   {w:390,h:420,dir:[.60,.48,1.3]},
  portrait: {w:390,h:844,dir:[.23,.79,1.5],world:true},
};
function visitVertices(object,visit) {
  const v=new T.Vector3();
  object.updateMatrixWorld(true);
  object.traverse(mesh => {
    if (!mesh.isMesh) return;
    const pos=mesh.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) visit(v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld));
  });
}

// Fit the union of both versions' projected silhouettes; each A/B pair shares a matrix.
// The full-terrain portrait looks nearly along the entrance axis and moves the subject
// one legal 4 m cell toward camera. Verify margins again in the actual raster.
function frame({w,h,dir,world},objects) {
  const camera=new T.PerspectiveCamera(world?44:29,w/h,.1,220);
  const target=new T.Vector3(0,world?1.6:4,0);
  const direction=new T.Vector3(...dir).normalize();
  camera.position.copy(target).addScaledVector(direction,60);
  camera.lookAt(target); camera.updateMatrixWorld(true);
  const vertices=[];
  const inverse=camera.quaternion.clone().invert();
  for (const obj of objects) visitVertices(obj,p => vertices.push(p.clone().sub(target).applyQuaternion(inverse)));
  const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
  function extent(distance) {
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for (const v of vertices) {
      const scale=1/(distance-v.z);
      const x=v.x*scale/(tan*camera.aspect),y=v.y*scale/tan;
      x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
    }
    return {x0,x1,y0,y1};
  }
  let near=Math.max(...vertices.map(v=>v.z))+1,far=150;
  const fill=world ? .953 : .875;
  for (let i=0;i<28;i++) {
    const d=(near+far)/2, e=extent(d);
    if (Math.max(e.x1-e.x0,e.y1-e.y0)>2*fill) near=d; else far=d;
  }
  camera.position.copy(target).addScaledVector(direction,far);
  const e=extent(far);
  camera.setViewOffset(w,h,(e.x0+e.x1)*w/4,-(e.y0+e.y1)*h/4,w,h);
  camera.updateMatrixWorld(true);
  return camera;
}

const oldMaterials=new Map();
old.command.traverse(n=>{if(n.isMesh) oldMaterials.set(n.material.name,n.material)});
const cameras=new Map();
const maskMaterial=color=>new T.MeshBasicMaterial({color,toneMapped:false,fog:false});
const white=maskMaterial(0xffffff), black=maskMaterial(0x000000);
function readRGB(w,h) {
  const gl=renderer.getContext(),rgba=new Uint8Array(4*w*h);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  return rgba;
}
function mask(camera,subject,w,h,beautyPair) {
  const saved=[],background=scene.background;
  scene.background=new T.Color(0);
  scene.traverse(mesh=>{
    if (!mesh.isMesh) return;
    saved.push([mesh,mesh.material]);
    mesh.material=black;
  });
  subject.traverse(mesh=>{if(mesh.isMesh)mesh.material=white});
  renderer.render(scene,camera);
  const rgba=readRGB(w,h);
  let pixels=0,left=w,top=h,right=-1,bottom=-1,sx=0,sy=0,changedSubjectPixels=0;
  for (let i=0;i<w*h;i++) {
    if (rgba[4*i]<128) continue;
    const x=i%w,y=h-1-Math.floor(i/w);
    pixels++; sx+=x; sy+=y;
    if (beautyPair) {
      const [withSubject,withoutSubject]=beautyPair;
      const delta=[0,1,2].reduce((sum,k)=>sum+Math.abs(withSubject[i*4+k]-withoutSubject[i*4+k]),0);
      if (delta>15) changedSubjectPixels++;
    }
    left=Math.min(x,left); right=Math.max(x,right); top=Math.min(y,top); bottom=Math.max(y,bottom);
  }
  for (const [mesh,mat] of saved) mesh.material=mat;
  scene.background=background;
  return {pixels,changedSubjectPixels:beautyPair ? changedSubjectPixels : undefined,
          fraction:pixels/(w*h),bounds:[left,top,right,bottom],
          centroid:pixels?[sx/pixels,sy/pixels]:null};
}
function acceptSubject(m,view) {
  const [x0,y0,x1,y1]=m.bounds;
  const {w,h,world}=view;
  check(m.fraction>(world ? .025 : .19),'command pixel fraction '+JSON.stringify(m));
  check(x0>3 && y0>3 && x1<w-4 && y1<h-4,'command clipped');
  check(x1-x0>(world?90:w*.35) && y1-y0>(world?110:h*.60),'command pixel span');
  const [cx,cy]=m.centroid;
  check(Math.abs(cx/w-.5)<.20 && Math.abs(cy/h-.5)<.27,'command composition');
}

window.renderEvidence=(version,viewName,pass)=>{
  const variant=variants[version], view=views[viewName], {w,h,world}=view;
  for (const v of Object.values(variants)) {
    scene.remove(v.command,v.terrain);
    v.command.position.z=world?4:0;
  }
  scene.remove(floor);
  floor.position.y=world ? -2.01 : -.015;
  floor.material.color.set(world ? '#575660' : '#232831');
  scene.add(variant.command,floor);
  if (world) scene.add(variant.terrain);
  scene.fog=new T.FogExp2(scene.background,world ? .009 : .010);
  if (!cameras.has(viewName)) {
    const subjects=[old.command,hero.command];
    if (world) subjects.push(old.terrain,hero.terrain);
    cameras.set(viewName,frame(view,subjects));
  }
  const camera=cameras.get(viewName);
  for (const obj of world?[variant.command,variant.terrain]:[variant.command]) {
    visitVertices(obj,p => {
      p.project(camera);
      check(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1,'geometry clipped '+viewName);
    });
  }
  renderer.setSize(w,h,false);
  if (pass==='mask' || pass==='negative') {
    let beautyPair;
    if (pass==='mask') {
      renderer.render(scene,camera);
      const withSubject=readRGB(w,h);
      variant.command.visible=false;
      renderer.render(scene,camera);
      beautyPair=[withSubject,readRGB(w,h)];
    }
    variant.command.visible=pass!=='negative';
    const m=mask(camera,variant.command,w,h,beautyPair);
    if (beautyPair) check(m.changedSubjectPixels>.6*m.pixels,'subject absent from shaded image');
    variant.command.visible=true;
    if (pass==='negative') {
      let rejected=false;
      try {acceptSubject(m,view)} catch {rejected=true}
      check(m.pixels===0 && rejected,'ground-only negative control');
    } else acceptSubject(m,view);
    return m;
  }
  if (pass==='terrain-mask') {
    const m=mask(camera,variant.terrain,w,h);
    const [x0,y0,x1,y1]=m.bounds;
    check(m.pixels>0 && x0>2 && x1<w-3 && y0>2 && y1<h-3,'full terrain clipped');
    return m;
  }
  const saved=[];
  if (pass==='hero1-pbr') variant.command.traverse(mesh=>{
    if (mesh.isMesh) {
      saved.push([mesh,mesh.material]);
      mesh.material=oldMaterials.get(mesh.material.name);
      check(mesh.material,'missing material control');
    }
  });
  if (pass==='hero1-light') {
    rig.visible=false; earlierRig.visible=true; scene.environment=null;
  }
  renderer.render(scene,camera);
  rig.visible=true; earlierRig.visible=false; scene.environment=probe.texture;
  for (const [mesh,mat] of saved) mesh.material=mat;
  return {width:w,height:h,cameraWorld:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),
          drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
};
window.bench={turns,views};

window.originalPortraitMask=()=>{
  scene.remove(hero.command,hero.terrain,floor);
  scene.add(old.command,old.terrain);
  old.command.position.set(0,0,0);
  const box=new T.Box3().setFromObject(old.terrain).union(new T.Box3().setFromObject(old.command));
  const center=box.getCenter(new T.Vector3()), aspect=390/844;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);
  camera.position.copy(center).addScaledVector(new T.Vector3(1,1.2,1.5).normalize(),45);
  camera.lookAt(center); camera.updateMatrixWorld(true);
  let span=0;
  for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) {
    for (const z of [box.min.z,box.max.z]) {
      const p=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
      span=Math.max(span,Math.abs(p.y),Math.abs(p.x)/aspect);
    }
  }
  span*=1.12;
  Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});
  camera.updateProjectionMatrix();
  renderer.setSize(390,844,false);
  return mask(camera,old.command,390,844);
};
