import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const loader=new GLTFLoader(),manifest=await fetch('../design05/p4/asset-manifest.json').then(r=>r.json()),layout=await fetch('out/layout.json').then(r=>r.json());
const paths=Object.fromEntries(manifest.assets.filter(a=>a.level===1&&a.type!=='fabrication').map(a=>[a.type,'/'+a.assetPath.replace(/^wor12d\/design\//,'')]));
const models=new Map(await Promise.all([...Object.entries(paths),['candidate','research-l1-v2.glb']].map(async([id,path])=>[id,(await loader.loadAsync(path)).scene])));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
const expected=[[-4,0,-2],[4,4.5,2]],assert=(v,m)=>{if(!v)throw Error(m)};
function bounds(o){o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()]}
for(const id of ['research','candidate']){assert(JSON.stringify(bounds(models.get(id)))===JSON.stringify(expected),id+' bounds');const e=models.get(id).children[0].userData;assert(e.appearanceId==='std-research-l1'&&e.type==='research'&&e.level===1,id+' identity');if(id==='candidate')assert(e.visualCandidate==='alpha06-research-l1-v2','candidate version')}
const mat=(color,roughness=.93)=>new T.MeshStandardMaterial({color,roughness});
const terrainMats=[mat(0x555f6d),mat(0x626c78),mat(0x4a5563),mat(0x68717b)];
function box(scene,x,y,z,w,h,d,material){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;scene.add(m);return m}
function terrain(scene){
 // Board remains exactly level at y=0. Irregular relief is outside logical board.
 box(scene,16,-.35,14,32,.7,28,terrainMats[0]);
 const cells=[];for(let x=-5;x<37;x++)for(let z=-5;z<33;z++){
  if(x>=0&&x<32&&z>=0&&z<28)continue;
  const edge=Math.max(-x,x-31,-z,z-27,0),boundary=3.1+.9*Math.sin(z*.55)+.65*Math.cos(x*.73+z*.31);
  if(edge>boundary)continue;
  const v=.65*Math.sin(x*.37+z*.46)+.45*Math.cos(z*.65-x*.17)+.3*Math.sin(x*1.6+z*.8);
  const height=edge===1?-.125:Math.round((v-.4)*4)/4;
  cells.push({x,z,height:Math.max(-.875,Math.min(.75,height)),m:((x*19+z*11)%4+4)%4})
 }
 // Instancing keeps material groups bounded, no physics or authoritative terrain changes.
 const g=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 for(let i=0;i<4;i++){const subset=cells.filter(c=>c.m===i);if(!subset.length)continue;const mesh=new T.InstancedMesh(g,terrainMats[i],subset.length);subset.forEach((c,j)=>{dummy.position.set(c.x+.5,(c.height-1.1)/2,c.z+.5);dummy.scale.set(1,c.height+1.1,1);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix)});mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);}
}
function makeScene(context){const s=new T.Scene();s.background=new T.Color(0x0b1522);s.environment=env;s.environmentIntensity=.42;
 s.add(new T.HemisphereLight(0xc9ddfa,0x424d61,.56));const sun=new T.DirectionalLight(0xffead5,2.5);const center=context?new T.Vector3(16,0,14):new T.Vector3(0,0,0);sun.position.copy(center).add(new T.Vector3(-18,19,20));sun.target.position.copy(center);sun.castShadow=true;sun.shadow.mapSize.set(context?2048:2048,2048);const radius=context?29:9;Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.5,far:90});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;s.add(sun,sun.target);
 if(context)terrain(s);else box(s,0,-.3,0,18,.6,14,terrainMats[0]);
 return s;}
function addModel(scene,id,pos=[0,0,0],turn=0){const o=models.get(id).clone(true);o.position.set(...pos);o.rotation.y=turn*Math.PI/2;o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});scene.add(o);return o}
let active=null;function clean(){if(!active)return;active.traverse(o=>{if(o.isMesh&&o.geometry?.type==='BoxGeometry')o.geometry.dispose();if(o.isDirectionalLight)o.shadow.dispose()});active=null}
function fitCamera(w,h,view,context){const aspect=w/h,c=new T.PerspectiveCamera(context?37:34,aspect,.1,250),target=context?new T.Vector3(16,2,14):new T.Vector3(0,1.75,0),direction=new T.Vector3(...(view==='rear'?[-.95,.72,-1.4]:context?[.44,.82,1.5]:[.95,.67,1.5])).normalize();const points=context?[0,32,0,28,0,9.25]:[-4,4,-2,2,0,4.5];const corners=[];for(const x of points.slice(0,2))for(const z of points.slice(2,4))for(const y of points.slice(4,6))corners.push(new T.Vector3(x,y,z));let dist=context?53:13;for(let i=0;i<40;i++){c.position.copy(target).addScaledVector(direction,dist);c.lookAt(target);c.updateMatrixWorld();c.updateProjectionMatrix();const span=Math.max(...corners.map(p=>{const v=p.clone().project(c);return Math.max(Math.abs(v.x),Math.abs(v.y))}));if(span<=(context?.94:.91))break;dist*=1.07;}return c}
window.renderCandidate=(version,view,w,h)=>{
 clean();renderer.setSize(w,h,false);const context=view==='context',scene=makeScene(context);active=scene;let lab,subjects=[];
 if(context){for(const b of layout.rows){const o=addModel(scene,b.type==='research'&&version==='new'?'candidate':b.type,b.pivot,b.turn);subjects.push(o);if(b.type==='research')lab=o}}
 else {lab=addModel(scene,version==='new'?'candidate':'research');subjects=[lab]}
 const camera=fitCamera(w,h,view,context);renderer.render(scene,camera);
 // actual GLB subject pixels tested separately from background using opaque ID material.
 const original=[];for(const o of subjects)o.traverse(m=>{if(m.isMesh){original.push([m,m.material]);m.material=maskMaterial}});
 const hidden=[];scene.traverse(o=>{if(o.isMesh&&!original.some(([m])=>m===o)){hidden.push([o,o.visible]);o.visible=false}});
 const bg=scene.background,tm=renderer.toneMapping;scene.background=new T.Color(0);renderer.toneMapping=T.NoToneMapping;renderer.render(scene,camera);
 const gl=renderer.getContext(),pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let count=0,border=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(pixels[i]>200){count++;if(x===0||x===w-1||y===0||y===h-1)border++}}
 assert(count>0&&border===0,'subject blank/clipped '+version+'/'+view);
 for(const [m,material] of original)m.material=material;for(const [m,v] of hidden)m.visible=v;scene.background=bg;renderer.toneMapping=tm;renderer.render(scene,camera);
 const r={version,view,w,h,subjectFraction:count/(w*h),border,sceneCalls:renderer.info.render.calls,sceneTriangles:renderer.info.render.triangles,camera:camera.position.toArray(),projection:camera.projectionMatrix.toArray(),labBounds:bounds(lab),buildings:subjects.length,shadows:renderer.shadowMap.enabled};return r;
};
const maskMaterial=new T.MeshBasicMaterial({color:0xffffff});
window.previewReady=true;
