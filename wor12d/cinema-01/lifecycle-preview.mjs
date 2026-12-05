import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sample,transition} from './timeline.mjs';
import {pins,placements,validateManifest} from './asset-pins.mjs';
export async function startPreview(boot){
const $=id=>document.getElementById(id),stage=$('stage'),title=$('title'),veil=$('veil'),play=$('play'),skip=$('skip'),status=$('status'),scope=boot.scope;
if(scope.closed)return;
const renderer=scope.renderer(new T.WebGLRenderer({antialias:true,powerPreference:'low-power'}));scope.listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();boot.finish('error');});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x080e19);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;stage.prepend(renderer.domElement);renderer.domElement.style.visibility='hidden';const camera=new T.PerspectiveCamera(48,1,.1,400);
const scene=()=>{const s=new T.Scene();s.background=new T.Color(0x080e19);s.add(new T.HemisphereLight(0xdceaff,0x29394d,1.35));const l=new T.DirectionalLight(0xffe4c4,3);l.position.set(-35,30,28);s.add(l);return s};
const scenes={space:scene(),fleet:scene(),frontier:scene(),landing:scene()};scenes.logo=scenes.landing;scope.defer(()=>{for(const s of new Set(Object.values(scenes)))s.clear();});
const mat=c=>scope.own(new T.MeshStandardMaterial({color:c,roughness:.8}),'material'),navy=mat(0x111c2d),steel=mat(0x64748b),white=mat(0xd3dce8),amber=mat(0xf4ac59),cyan=mat(0x72d6e7),rock=mat(0x454e60);
let seed=733;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function box(parent,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scope.graph(o);parent.add(o);return o;}
function stars(s){const p=[];for(let i=0;i<500;i++){const a=rand()*Math.PI*2,z=rand()*2-1,k=Math.sqrt(1-z*z)*140;p.push(k*Math.cos(a),z*140,k*Math.sin(a));}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));s.add(scope.graph(new T.Points(g,new T.PointsMaterial({color:0xbacde3,size:.24,sizeAttenuation:true}))));}
for(const s of Object.values(scenes).filter((s,i,a)=>a.indexOf(s)===i))stars(s);
function planet(s,r,step,x,y,z){const points=[];for(let i=-r;i<=r;i+=step)for(let j=-r;j<=r;j+=step)for(let k=-r;k<=r;k+=step){const d=Math.hypot(i,j,k);if(d<=r&&d>r-step*1.15)points.push([i,j,k]);}const m=new T.InstancedMesh(new T.BoxGeometry(step,step,step),rock,points.length),o=new T.Object3D();points.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color().setRGB(.72+rand()*.2,.74+rand()*.18,.78+rand()*.17));});m.position.set(x,y,z);scope.graph(m);s.add(m);}
planet(scenes.space,11,1.4,-2,-2,0);planet(scenes.frontier,11,1.25,0,0,0);
function ship(s,x,y,z,scale=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);box(g,0,0,0,4,1.2,12,steel);box(g,0,.9,-1,2,1.1,5,white);box(g,0,0,1,10,.5,4,navy);for(const i of [-1,1]){box(g,i*3,.1,2,1.6,1.8,5,steel);box(g,i*3,.1,4.7,1.3,1.2,.3,cyan);}s.add(g);return g;}
const fleet=[ship(scenes.fleet,0,0,0,1.5),ship(scenes.fleet,-12,-4,-9,.75),ship(scenes.fleet,12,5,-12,.75)];
for(let i=0;i<12;i++){const a=i*Math.PI/6;box(scenes.fleet,20*Math.cos(a),-7,20*Math.sin(a),5,2,5,i%2?steel:navy);}
const land=scenes.landing;box(land,16,-.8,14,42,1.6,38,rock);for(let i=0;i<60;i++){let x=rand()*46-7,z=rand()*42-7;if(x>=0&&x<=32&&z>=0&&z<=28)continue;box(land,x,-.25,z,2,rand()*2+.5,2,rock);}
const root='../design/design02/',loader=new GLTFLoader();
async function localFetch(path){const response=await fetch(root+path,{signal:boot.signal});if(!response.ok)throw Error('asset fetch');return response;}
const manifest=await (await localFetch('blender-v021/asset-manifest.json')).json(),spec=await (await localFetch('modules.json')).json();validateManifest(manifest,spec);if(!crypto.subtle)throw Error('asset integrity unavailable');
await Promise.all(placements.map(async ([id,x,z])=>{const a=pins.find(v=>v.id===id);if(!a)throw Error('unknown asset');const response=await localFetch('blender-v021/glb/'+id+'.glb');const b=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(b.byteLength!==a.bytes||hash!==a.sha256)throw Error('asset integrity');if(scope.closed)return;const result=await loader.parseAsync(b,'');for(const scene of result.scenes||[result.scene])scope.graph(scene);if(scope.closed)return;const g=result.scene;g.position.set(x*4+a.footprint[0]*2,0,z*4+a.footprint[1]*2);land.add(g);}));
if(scope.closed)return;
const shuttle=ship(land,16,12,31,.45);let start=0;const seen=new Set();let frames=0;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
resize();const observer=new ResizeObserver(resize);observer.observe(stage);scope.defer(()=>observer.disconnect());
function draw(t){const p=sample(t);camera.position.set(...p.eye);camera.lookAt(...p.target);shuttle.position.y=12-11*Math.min(1,Math.max(0,(p.t-7.7)/2.2));fleet.forEach((g,i)=>g.position.z=[0,-9,-12][i]+Math.max(0,Math.min(2.8,p.t-2.2))*2);title.style.opacity=p.id==='logo'?String(p.fade):'0';veil.style.opacity=String(p.fade);renderer.render(scenes[p.id],camera);seen.add(p.id);boot.mark(seen.size);frames++;return {shot:p.id,frames,seen:[...seen],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}
function frame(now){if(scope.closed||boot.phase!=='playing')return;try{const t=(now-start)/1000;if(t>=12){boot.finish(seen.size===5?'ended':'deadline',seen.size===5);return;}draw(t);scope.frame(frame);}catch{boot.finish('error');}}
scope.listen(play,'click',()=>{if(!boot.begin())return;renderer.domElement.style.visibility='visible';start=performance.now();scope.frame(frame);});
boot.ready();
}
