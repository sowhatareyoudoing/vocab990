import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const spec=await (await fetch('../modules.json')).json();
const ground=await (await fetch('./out/terrain.json')).json();
const raw=await (await fetch('../terrain.json')).json();
const palette=new Map(Object.entries(spec.palette).map(([k,v])=>[k,new T.MeshStandardMaterial({name:k,color:v,metalness:spec.materials[k].metallic,roughness:spec.materials[k].roughness,emissive:v,emissiveIntensity:spec.materials[k].emission})]));
const assert=(v,m)=>{if(!v)throw Error(m)};
const close=(a,b)=>Math.abs(a-b)<1e-5;
function grouped(groups,name){
 const o=new T.Group();o.name=name;
 for(const [mat,gs] of groups){
  const geo=mergeGeometries(gs,false);assert(geo,'merge '+name);const mesh=new T.Mesh(geo,palette.get(mat));mesh.name=name+'_'+mat;mesh.castShadow=true;mesh.receiveShadow=true;o.add(mesh);
 }
 return o;
}
function building(model){
 const g=new Map();
 for(const [x,y,z,w,h,d,k] of model.boxes){
  const geo=new T.BoxGeometry(w,h,d).translate(x+w/2-model.size[0]*2,y+h/2,z+d/2-model.size[1]*2);
  geo.deleteAttribute('uv');const a=g.get(k)||[];a.push(geo);g.set(k,a);
 }return grouped(g,model.id);
}
function terrain(data){
 const g=new Map();
 for(const q of data.quads){
  const pos=[0,1,2,0,2,3].flatMap(i=>q.points[i]);const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  const a=g.get(q.mat)||[];a.push(geo);g.set(q.mat,a);
 }return grouped(g,'terrain');
}
function triangles(o){let n=0;o.traverse(x=>{if(x.isMesh)n+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3});return n}
const exporter=new GLTFExporter(),loader=new GLTFLoader();
const report={models:[],viewports:[],checks:0,scope:'direct Three.js source GLBs; not Blender exports or actual iPhone'};
function check(v,m){assert(v,m);report.checks++}
async function roundtrip(o,id){
 const bytes=await exporter.parseAsync(o,{binary:true,onlyVisible:true});
 await window.saveEvidence(id+'.glb',Array.from(new Uint8Array(bytes)));
 const parsed=await loader.parseAsync(bytes,'');
 check(triangles(parsed.scene)===triangles(o),id+' triangles preserved');
 parsed.scene.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;check(n.geometry.attributes.normal!==undefined,id+' normals')}});
 return parsed.scene;
}
const models=new Map();
for(const m of spec.models){
 const input=building(m),out=await roundtrip(input,m.id);
 for(let q=0;q<4;q++){
  out.rotation.y=q*Math.PI/2;out.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(out),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  check(close(s.x,m.size[q%2]*4)&&close(s.z,m.size[1-q%2]*4)&&close(b.min.y,0)&&close(c.x,0)&&close(c.z,0),m.id+' bounds '+q);
 }
 out.rotation.y=0;
 report.models.push({id:m.id,triangles:triangles(out),materials:input.children.length});
 models.set(m.id,out);
}
const groundModel=await roundtrip(terrain(ground),'terrain');
check(triangles(groundModel)===ground.triangles,'optimized terrain count');
const ref=terrain(raw);
const b1=new T.Box3().setFromObject(groundModel),b2=new T.Box3().setFromObject(ref);
check(b1.min.equals(b2.min)&&b1.max.equals(b2.max),'terrain envelope');
const scene=new T.Scene();scene.background=new T.Color(spec.palette.space);
scene.add(new T.HemisphereLight(0xc8dbf5,0x57606a,2));
for(const [name,pos,intensity] of [['key',[25,38,24],3],['fill',[-18,19,17],1.2],['rim',[10,22,-27],2]]){
 const light=new T.DirectionalLight(new T.Color().setRGB(...spec.scene.lighting[name].color),intensity);
 light.position.set(...pos);scene.add(light);light.target.position.set(16,0,14);scene.add(light.target);
}
for(const [id,x,z] of spec.placements){
 const m=spec.models.find(m=>m.id===id),o=models.get(id);
 o.position.set(x*4+m.size[0]*2,0,z*4+m.size[1]*2);scene.add(o);o.updateMatrixWorld(true);
 check(new T.Raycaster(new T.Vector3(o.position.x,30,o.position.z),new T.Vector3(0,-1,0)).intersectObject(o,true).length>0,id+' vertical hit');
}
scene.add(groundModel);
const bounds=new T.Box3().setFromObject(scene),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
const corners=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(new T.Vector3(x,y,z));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;document.body.append(renderer.domElement);
window.renderPreview=(w,h)=>{
 renderer.setSize(w,h,false);
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,500);cam.position.copy(center).add(new T.Vector3(...spec.scene.camera.offset).multiplyScalar(Math.max(...size.toArray())));cam.lookAt(center);cam.updateMatrixWorld(true);
 const projected=corners.map(v=>v.clone().applyMatrix4(cam.matrixWorldInverse)),aspect=w/h;
 const halfH=1.12*Math.max(...projected.map(v=>Math.max(Math.abs(v.y),Math.abs(v.x)/aspect)));
 cam.left=-halfH*aspect;cam.right=halfH*aspect;cam.top=halfH;cam.bottom=-halfH;cam.updateProjectionMatrix();
 check(corners.every(v=>{const p=v.clone().project(cam);return Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1}),'camera fits '+w+'x'+h);
 renderer.render(scene,cam);
 const tri=renderer.info.render.triangles,calls=renderer.info.render.calls;
 check(tri===report.models.reduce((n,x)=>n+x.triangles,0)+ground.triangles,'visible triangle count '+w);
 check(calls>0,'draw calls '+w);
 const gl=renderer.getContext(),pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const bg=pixels.slice(0,3);let changed=0;for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-bg[0])+Math.abs(pixels[i+1]-bg[1])+Math.abs(pixels[i+2]-bg[2])>12)changed++;
 check(changed>w*h*.04,'non-background coverage '+w);
 report.viewports.push({w,h,triangles:tri,drawCalls:calls,nonBackgroundPixels:changed});
 return report;
};
window.previewReady=true;
