import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sample} from './camera.mjs';
import {pins,placements,validateManifest} from '../cinema-01/asset-pins.mjs';
export async function startPreview(boot){
const $=id=>document.getElementById(id),stage=$('stage'),title=$('title'),veil=$('veil'),play=$('play'),scope=boot.scope;
if(scope.closed)return;
const renderer=scope.renderer(new T.WebGLRenderer({antialias:true,powerPreference:'low-power'}));
scope.listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();boot.finish('error');});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
stage.prepend(renderer.domElement);renderer.domElement.style.visibility='hidden';
const camera=new T.PerspectiveCamera(48,1,.1,500);
function scene(ground=false){const s=new T.Scene();s.background=new T.Color(ground?0x0b1423:0x040812);
 s.add(new T.HemisphereLight(0xc8ddff,0x3a3e4c,0.85));
 const key=new T.DirectionalLight(0xffe5c7,3.0);key.position.set(-45,50,30);s.add(key);
 const rim=new T.DirectionalLight(0x8cc9ff,1.65);rim.position.set(35,12,-45);s.add(rim);
 if(ground){key.position.set(-35,65,35);key.target.position.set(16,0,14);s.add(key.target);key.castShadow=true;Object.assign(key.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:150});key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0005;key.shadow.normalBias=.05;key.shadow.camera.updateProjectionMatrix();scope.defer(()=>key.shadow.dispose());}
 return s;}
const scenes={space:scene(),fleet:scene(),frontier:scene(),landing:scene(true)};scenes.logo=scenes.landing;scope.defer(()=>{for(const s of new Set(Object.values(scenes)))s.clear();});
const mat=(color,metalness=.1,roughness=.75,emissive=0,emissiveIntensity=0)=>scope.own(new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity}),'material');
const navy=mat(0x1a293d,.45,.62),steel=mat(0x657d94,.55,.48),white=mat(0xb9c6cd,.13,.78),dark=mat(0x111b2c,.6,.54),amber=mat(0x9c6437,.2,.6,0xff9a39,.7),cyan=mat(0x386b80,.25,.55,0x59cde6,.55),rock=mat(0x8390a3,0,.95),landMat=mat(0x5c6370,0,.95),pad=mat(0x323e51,.1,.88);
let seed=733;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const unit=scope.own(new T.BoxGeometry(1,1,1),'geometry');
function box(parent,x,y,z,w,h,d,m,shadow=false){const o=new T.Mesh(unit,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=shadow;o.receiveShadow=shadow;parent.add(o);return o;}
function batch(parent,items,m,shadow=false){if(!items.length)return;const mesh=new T.InstancedMesh(unit,m,items.length),o=new T.Object3D();items.forEach((v,i)=>{o.position.set(v[0],v[1],v[2]);o.scale.set(v[3],v[4],v[5]);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(v[6])mesh.setColorAt(i,new T.Color(v[6]));});mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=shadow;mesh.receiveShadow=shadow;scope.graph(mesh);parent.add(mesh);return mesh;}
function stars(s){for(const [n,r,size,color] of [[650,155,.22,0xa9bed5],[85,125,.45,0xe4ecff]]){const p=[];for(let i=0;i<n;i++){const a=rand()*Math.PI*2,z=rand()*2-1,k=Math.sqrt(1-z*z)*r;p.push(k*Math.cos(a),z*r,k*Math.sin(a));}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));s.add(scope.graph(new T.Points(g,new T.PointsMaterial({color,size,sizeAttenuation:true}))));}}
for(const s of new Set(Object.values(scenes)))stars(s);
function planet(s,r,step,x,y,z,style){const g=new T.Group(),cells=[];const noise=(a,b,c)=>Math.sin(a*.57+b*.33)*Math.cos(c*.41-a*.2)+.35*Math.sin(b*.91+c*.47);
const N=Math.ceil((r+step*2)/step),inside=(i,j,k)=>{const a=i*step,b=j*step,c=k*step,d=Math.hypot(a,b,c);return d<=r+noise(a,b,c)*step*.8;};
for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++)for(let k=-N;k<=N;k++){if(!inside(i,j,k)||[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].every(([a,b,c])=>inside(i+a,j+b,k+c)))continue;
const a=i*step,b=j*step,c=k*step,n=noise(a,b,c);const palette=style==='blue'?[0x536c8e,0x728da5,0x9aafbc,0x344d71]:[0x555d69,0x89919a,0xb0aba2,0x646e7b];const col=palette[n<-.35?0:n<.15?1:n<.65?2:3];cells.push([a,b,c,step,step,step,col]);}
batch(g,cells,rock);g.position.set(x,y,z);s.add(g);return g;}
const distant=planet(scenes.space,17,1.15,-11,9,-30,'blue'),frontier=planet(scenes.frontier,12,.8,0,0,0,'rock');
function station(s,scale,x,y,z){const g=new T.Group(),hull=[],trim=[],towers=[],lights=[],core=new T.Group();g.scale.setScalar(scale);g.position.set(x,y,z);
for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){const r=Math.hypot(i,j);if((r>=15.5&&r<=18.7)||(r>=10&&r<=11.2)){hull.push([i*1.15,-1.8,j*1.15,1.15,2,1.15]);if((i+j)%4===0)trim.push([i*1.15,-.55,j*1.15,1.0,.5,1.0]);if(r>15.5&&(i*3+j*7)%13===0){const h=2+Math.abs((i*11+j*5)%7);towers.push([i*1.15,h/2-.75,j*1.15,.9,h,.9]);lights.push([i*1.15,h-.55,j*1.15,.45,.3,.45]);}}}
for(let j=-7;j<=7;j++)for(let k=-7;k<=7;k++){const r=Math.hypot(j,k);if(r>=6.0&&r<=7.4)trim.push([0,j*1.25,k*1.25,2,1.25,1.25]);}
batch(g,hull,navy);batch(g,trim,steel);batch(g,towers,white);batch(g,lights,cyan);
box(core,0,0,0,7.5,9,7.5,dark);for(let i=-3;i<=3;i++){box(core,0,i*1.2,0,8.2,.22,8.2,amber);box(core,i*1.1,0,4.1,.36,8,.25,steel);}
for(const d of [-1,1]){box(g,d*9,-1.8,0,11,1.2,3,steel);box(g,0,-1.8,d*9,3,1.2,11,steel);}
g.add(core);s.add(g);return {g,core};}
const introStation=station(scenes.space,.95,8,-4,1),city=station(scenes.fleet,1,0,0,0);
function ship(s,x,y,z,scale=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);g.rotation.y=-.35;
box(g,0,0,0,3.4,1.3,10,steel);box(g,0,.05,-5.4,2.2,1.05,2,steel);box(g,0,.12,-6.65,1.25,.8,1.2,white);box(g,0,.85,-2.5,2.5,.85,3.5,white);box(g,0,1.16,-3.7,1.7,.35,.8,cyan);
for(const side of [-1,1]){box(g,side*2.7,-.1,.8,2.4,.5,5.2,navy);box(g,side*3.4,.1,2.1,1.15,1.4,4.5,steel);box(g,side*3.4,.1,4.6,.8,.8,.45,cyan);box(g,side*1.8,.55,.5,.4,.35,4.3,dark);for(let i=0;i<4;i++)box(g,side*1.9,.12,-1.8+i*1.1,.16,.18,.45,amber);}
box(g,0,.75,2.8,1.35,.65,2.6,navy);box(g,0,-.55,3.9,1.6,.35,1.7,dark);s.add(g);return g;}
const lead=ship(scenes.fleet,1,3,23,1.1),fleet=[lead,ship(scenes.fleet,-9,1,15,.45),ship(scenes.fleet,11,5,5,.36),ship(scenes.fleet,-7,4,-13,.3)];
const frontierShip=ship(scenes.frontier,-6,-6,17,.36);
const land=scenes.landing;
box(land,16,-.65,14,32,1.3,28,pad,true);
const ground=[];for(let i=-14;i<=29;i++)for(let j=-15;j<=28;j++){const x=i*2+1,z=j*2+1;if(x>=0&&x<32&&z>=0&&z<28)continue;const d=Math.max(0,-x,x-32,-z,z-28),n=Math.sin(x*.18+z*.09)*Math.cos(z*.25-x*.08),h=Math.round((.15+Math.min(2,d*.065)*Math.max(0,n+.6))/.25)*.25;ground.push([x,h/2-.35,z,2,Math.max(.25,h+.7),2,n<-.3?0x525b6c:n>.45?0x969ca4:0x747d8a]);}
batch(land,ground,landMat,true);
for(let i=0;i<80;i++){const x=rand()*68-18,z=rand()*66-19;if(x>-.5&&x<32.5&&z>-.5&&z<28.5)continue;const w=.25+Math.floor(rand()*4)*.25;box(land,x,.1,z,w,w,w,rock,true);}
const root='../design/design02/',loader=new GLTFLoader(),buildings=new Map();
async function localFetch(path){const response=await fetch(root+path,{signal:boot.signal});if(!response.ok)throw Error('asset fetch');return response;}
const manifest=await (await localFetch('blender-v021/asset-manifest.json')).json(),spec=await (await localFetch('modules.json')).json();validateManifest(manifest,spec);if(!crypto.subtle)throw Error('asset integrity unavailable');
await Promise.all(placements.map(async ([id,x,z])=>{const a=pins.find(v=>v.id===id);const response=await localFetch('blender-v021/glb/'+id+'.glb');const b=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(b.byteLength!==a.bytes||hash!==a.sha256)throw Error('asset integrity');if(scope.closed)return;const result=await loader.parseAsync(b,'');for(const scene of result.scenes||[result.scene])scope.graph(scene);if(scope.closed)return;const g=result.scene;g.position.set(x*4+a.footprint[0]*2,0,z*4+a.footprint[1]*2);g.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});land.add(g);buildings.set(id,g);}));
if(scope.closed)return;
const shuttle=ship(land,16,12,33,.38);shuttle.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
let start=0;const seen=new Set();let frames=0;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
resize();const observer=new ResizeObserver(resize);observer.observe(stage);scope.defer(()=>observer.disconnect());
function bounds(objects){const b=new T.Box3();for(const o of objects)b.union(new T.Box3().setFromObject(o));return b;}
function projected(b){let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new T.Vector3(x,y,z).project(camera);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);minZ=Math.min(minZ,v.z);maxZ=Math.max(maxZ,v.z);}return {minX,maxX,minY,maxY,minZ,maxZ};}
function fit(b,target){for(let i=0;i<20;i++){camera.updateMatrixWorld(true);const q=projected(b);if(q.minX>-.88&&q.maxX<.88&&q.minY>-.65&&q.maxY<.85&&q.minZ>-1&&q.maxZ<1)return q;camera.position.sub(target).multiplyScalar(1.065).add(target);camera.lookAt(target);}throw Error('portrait fit');}
const groupBounds=bounds([...buildings.values()]);
function draw(t){const p=sample(t),target=new T.Vector3(...p.target);camera.position.set(...p.eye);camera.lookAt(target);camera.updateMatrixWorld(true);
shuttle.position.y=12-11*Math.min(1,Math.max(0,(p.t-7.7)/2.2));fleet.forEach((g,i)=>{g.position.z=[23,15,5,-13][i]+Math.max(0,Math.min(2.8,p.t-2.2))*1.5;});frontierShip.position.z=17-Math.max(0,Math.min(2.7,p.t-5))*1.5;
if(p.id==='landing'||p.id==='logo')fit(groupBounds,target);
title.style.opacity=p.id==='logo'?String(p.fade):'0';veil.style.opacity=String(p.fade);renderer.render(scenes[p.id],camera);seen.add(p.id);boot.mark(seen.size);frames++;return {shot:p.id,frames,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}
function frame(now){if(scope.closed||boot.phase!=='playing')return;try{const t=(now-start)/1000;if(t>=12){boot.finish(seen.size===5?'ended':'deadline',seen.size===5);return;}draw(t);scope.frame(frame);}catch{boot.finish('error');}}
scope.listen(play,'click',()=>{if(!boot.begin())return;renderer.domElement.style.visibility='visible';start=performance.now();scope.frame(frame);});
if(new URLSearchParams(location.search).get('evidence')==='1'){
 const black=scope.own(new T.MeshBasicMaterial({color:0x000000,toneMapped:false}),'material'),whiteMask=scope.own(new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),'material');
 function mask(scene,objects){const keep=new Set();for(const o of objects)o.traverse(n=>keep.add(n));const saved=[],bg=scene.background,shadow=renderer.shadowMap.enabled;scene.background=new T.Color(0);renderer.shadowMap.enabled=false;
 try{scene.traverse(n=>{if(n.isMesh||n.isPoints){saved.push([n,n.material,n.visible]);if(n.isPoints){n.visible=false;}else n.material=keep.has(n)?whiteMask:black;}});renderer.render(scene,camera);const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pix=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pix);let count=0,minX=w,maxX=-1,minY=h,maxY=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(pix[i]+pix[i+1]+pix[i+2]>80){count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,h-1-y);maxY=Math.max(maxY,h-1-y);}}return {count,width:w,height:h,minX,maxX,minY,maxY};}
 finally{for(const [n,m,v] of saved){n.material=m;n.visible=v;}scene.background=bg;renderer.shadowMap.enabled=shadow;}}
 window.cinemaEvidence={capture(t){if(boot.phase!=='idle'||scope.closed)throw Error('not idle');renderer.domElement.style.visibility='visible';return draw(t);},measure(t){if(boot.phase!=='idle'||scope.closed)throw Error('not idle');const p=sample(t);draw(t);const scene=scenes[p.id],subjects=p.id==='space'?{station:[introStation.g],planet:[distant]}:p.id==='fleet'?{core:[city.core],ship:[lead]}:p.id==='frontier'?{planet:[frontier],ship:[frontierShip]}:p.id==='landing'?Object.fromEntries([...buildings].map(([id,g])=>[id,[g]])):{};const out={};for(const [id,o] of Object.entries(subjects))out[id]=mask(scene,o);const negative=mask(scene,[]),fitBounds=p.id==='landing'?projected(groupBounds):null;draw(t);return {subjects:out,negative,fitBounds};}};scope.defer(()=>{delete window.cinemaEvidence;});
}
boot.ready();
}
