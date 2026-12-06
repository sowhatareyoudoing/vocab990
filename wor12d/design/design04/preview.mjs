import * as T from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const spec=await (await fetch('hero.json')).json(),data=await (await fetch('out/geometry.json')).json();
const mat=(name,c,m,r,e)=>new T.MeshStandardMaterial({name,color:c,metalness:m,roughness:r,emissive:c,emissiveIntensity:e});
const newM=new Map(Object.entries(spec.materials).map(([k,v])=>[k,mat(k,...v)]));
const oldM=new Map(Object.entries(data.oldMaterials).map(([k,v])=>[k,mat(k,data.oldPalette[k],v.metallic,v.roughness,v.emission)]));
const report={checks:0,frames:[],assets:[],scope:'direct Three.js GLBs and Chromium comparison; not Blender/device'};
const check=(v,m)=>{if(!v)throw Error(m);report.checks++};
function grouped(g,m,name){const group=new T.Group();group.name=name;for(const [k,gs] of g){const geo=mergeGeometries(gs,false);check(geo,'merge');const o=new T.Mesh(geo,m.get(k));o.name=name+'_'+k;o.castShadow=o.receiveShadow=true;group.add(o)}return group}
function surface(d,m,name){const g=new Map();for(const q of d.quads){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>q.points[i]),3));geo.computeVertexNormals();const a=g.get(q.mat)||[];a.push(geo);g.set(q.mat,a)}return grouped(g,m,name)}
function raw(){const g=new Map();for(const [x,y,z,w,h,d,k] of data.oldBoxes){const geo=new T.BoxGeometry(w,h,d).translate(x+w/2-4,y+h/2,z+d/2-4);geo.deleteAttribute('uv');const a=g.get(k)||[];a.push(geo);g.set(k,a)}return grouped(g,oldM,'legacy_raw')}
const tris=o=>{let n=0;o.traverse(x=>{if(x.isMesh)n+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3});return n};
const exp=new GLTFExporter(),loader=new GLTFLoader();
async function round(o,id,expected){const bytes=await exp.parseAsync(o,{binary:true});await window.saveEvidence(id+'.glb',Array.from(new Uint8Array(bytes)));const parsed=(await loader.parseAsync(bytes,'')).scene;parsed.traverse(n=>{if(n.isMesh){n.castShadow=n.receiveShadow=true;check(!!n.geometry.attributes.normal,'normals')}});check(tris(parsed)===expected,'triangle parity');report.assets.push({id,triangles:tris(parsed),bytes:bytes.byteLength});return parsed}
const legacy=raw(),clean=surface(data.legacy,oldM,'legacy_union'),hero=await round(surface(data.hero,newM,'command'), 'command',data.hero.triangles),terrain=await round(surface(data.terrain,newM,'terrain'),'terrain',data.terrain.triangles);
const close=(a,b)=>Math.abs(a-b)<1e-5;
for(let q=0;q<4;q++){hero.rotation.y=q*Math.PI/2;hero.updateMatrixWorld(true);const b=new T.Box3().setFromObject(hero),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());check(close(s.x,8)&&close(s.z,8)&&close(s.y,9.25)&&close(b.min.y,0)&&close(c.x,0)&&close(c.z,0),'footprint/pivot');check(new T.Raycaster(new T.Vector3(0,20,0),new T.Vector3(0,-1,0)).intersectObject(hero,true).length>0,'pick')}
hero.rotation.y=0;
const scene=new T.Scene();scene.background=new T.Color('#26384B');
const hemi=new T.HemisphereLight(0xd9e7ff,0x77716a,1.35);scene.add(hemi);
const light=new T.DirectionalLight(0xffe8ce,3.5);light.position.set(-12,23,16);scene.add(light,light.target);
light.castShadow=true;Object.assign(light.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:85});light.shadow.camera.updateProjectionMatrix();light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00025;light.shadow.normalBias=.035;
const fill=new T.DirectionalLight(0xaccdff,1.1);fill.position.set(17,10,-9);scene.add(fill);
const rim=new T.DirectionalLight(0xd1e7ff,1.8);rim.position.set(-8,10,-15);scene.add(rim);
const floor=new T.Mesh(new T.BoxGeometry(18,.5,18),newM.get('pad'));floor.position.y=-.25;floor.receiveShadow=true;scene.add(floor);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
let active=null;
window.renderFrame=(mode,w,h,view,shadows)=>{
 if(active)scene.remove(active);scene.remove(terrain);scene.add(floor);floor.visible=true;
 active=({legacy,clean,hero})[mode]||hero;scene.add(active);
 const world=mode==='terrain';if(world){floor.visible=false;scene.add(terrain)}
 renderer.shadowMap.enabled=shadows;renderer.setSize(w,h,false);
 const b=world?new T.Box3().setFromObject(terrain).union(new T.Box3().setFromObject(active)):new T.Box3(new T.Vector3(-4,0,-4),new T.Vector3(4,9.25,4));
 const center=b.getCenter(new T.Vector3());const cam=new T.OrthographicCamera(-1,1,1,-1,.1,150);cam.position.copy(center).add(new T.Vector3(...view).normalize().multiplyScalar(45));cam.lookAt(center);cam.updateMatrixWorld(true);
 const corners=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])corners.push(new T.Vector3(x,y,z));
 const a=w/h,span=1.12*Math.max(...corners.map(v=>{const p=v.clone().applyMatrix4(cam.matrixWorldInverse);return Math.max(Math.abs(p.y),Math.abs(p.x)/a)}));
 Object.assign(cam,{left:-span*a,right:span*a,top:span,bottom:-span});cam.updateProjectionMatrix();check(corners.every(v=>{const p=v.clone().project(cam);return Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1}),'framing');
 renderer.render(scene,cam);const gl=renderer.getContext(),p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);const bg=p.slice(0,3);let changed=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-bg[0])+Math.abs(p[i+1]-bg[1])+Math.abs(p[i+2]-bg[2])>12)changed++;
 check(changed>w*h*.04,'nonbackground');report.frames.push({mode,w,h,view,shadows,changed,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});return report;
};
window.previewReady=true;
