import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const loader=new GLTFLoader(),manifest=await fetch('../design05/p4/asset-manifest.json').then(r=>r.json()),layout=await fetch('out/layout.json').then(r=>r.json());
const paths=Object.fromEntries(manifest.assets.filter(a=>a.level===1&&a.type!=='fabrication').map(a=>[a.type,'/'+a.assetPath.replace(/^wor12d\/design\//,'')]));
const models=new Map(await Promise.all([...Object.entries(paths),['candidate','research-l1-v2.glb'],['v3','out/refine-v3/research-l1-v3.glb'],['v4','out/review-v4/research-l1-v4.glb'],['v5','out/review-v5/research-l1-v5.glb']].map(async([id,path])=>[id,(await loader.loadAsync(path)).scene])));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
// Scene-only experiment: original GLB bytes unchanged; runtime material overrides only.
let refined=false;
const mkTexture=(kind)=>{
 const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),im=ctx.createImageData(size,size);
 const noise=(x,y)=>{let v=Math.imul(x+11,374761393)^Math.imul(y+7,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const n=noise(x,y),broad=Math.sin(x*.08+y*.03)*Math.cos(y*.057-x*.04);
 const multi=16*(noise(x>>5,y>>5)-.5)+14*(noise(x>>3,y>>3)-.5)+8*(noise(x>>1,y>>1)-.5);
 let value=kind==='ground'?194+multi+24*(n-.5):242+5*(n-.5)+4*(noise(x>>5,y>>5)-.5);
 if(kind==='panel'){const seam=Math.min(x,y,size-1-x,size-1-y);if(seam<2)value=201;else if(seam<4)value=230; if((x===12||x===499)&&(y>10&&y<15||y>497&&y<502))value=192;}
 if(kind==='bump'){value=128+4*(n-.5);if(Math.min(x,y,size-1-x,size-1-y)<2)value=112;}
 const i=(y*size+x)*4;im.data.set([value,value,value,255],i);
 }ctx.putImageData(im,0,0);const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(kind!=='bump')t.colorSpace=T.SRGBColorSpace;return t;
};
const panel=mkTexture('panel'),bump=mkTexture('bump'),dust=mkTexture('ground');dust.repeat.set(9,9);
const palette={graphite:[0x343d46,.24,.76],ceramic:[0xa6a8a1,.04,.72],titanium:[0x818c94,.68,.40],glass:[0x192e3a,.28,.22],cyan:[0x6e9b9d,.08,.44],amber:[0xb69159,.12,.60]};
const refinedMaterials=new Map();
function refineLab(o){o.traverse(m=>{if(!m.isMesh)return;const original=m.material;if(!palette[original.name])throw Error('unexpected material '+original.name);if(!refinedMaterials.has(original.name)){
 const v=palette[original.name],q=original.clone();q.color.setHex(v[0]);q.metalness=v[1];q.roughness=v[2];q.envMapIntensity=1;
 if(q.map){q.map=panel;q.bumpMap=bump;q.bumpScale=.009;}q.emissiveIntensity=.06;refinedMaterials.set(original.name,q);}
 m.material=refinedMaterials.get(original.name);
})}
const unifiedMaterials=new Map();let unified=false;
function unify(o){o.traverse(m=>{if(!m.isMesh)return;const a=m.material;if(!unifiedMaterials.has(a)){const q=a.clone(),h={};q.color.getHSL(h);q.color.setHSL(h.h,h.s*.42,h.l*.86);q.roughness=Math.max(.53,q.roughness);q.emissiveIntensity*=.18;unifiedMaterials.set(a,q);}m.material=unifiedMaterials.get(a);})}
const dustMat=new T.MeshStandardMaterial({color:0x858581,roughness:1,map:dust,vertexColors:true});
function lunarGround(scene,context){
 const centerX=context?16:0,centerZ=context?14:0,halfX=context?16:4.15,halfZ=context?14:2.15;
 const g=new T.PlaneGeometry(context?90:36,context?90:36,context?72:60,context?72:60);g.rotateX(-Math.PI/2);const a=g.attributes.position,cols=[];
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),edge=Math.max(Math.abs(x)-halfX,Math.abs(z)-halfZ);
 const mix=T.MathUtils.smoothstep(edge,0,3.2),wave=.18*Math.sin(x*.23+z*.31)+.26*Math.cos(z*.38-x*.17)+.10*Math.sin(x*1.4+z*1.1);
 const crater=(cx,cz,r)=>{const d=Math.hypot(x-cx,z-cz)/r;return -.6*Math.exp(-d*d*3.5)+.25*Math.exp(-Math.pow((d-1)*5,2));};
 const relief=Math.round((-.23+wave+crater(-9,7,3.3)+crater(10,-8,4)+crater(25,-19,6))*12)/12;
 a.setY(i,Math.min(.32,relief)*mix);const t=.87+.07*Math.sin(x*.19+z*.23)*Math.cos(z*.31)+.03*Math.sin(x*2.1+z*1.7);const c=new T.Color().setRGB(t,t*.99,t*.97);cols.push(c.r,c.g,c.b);
 }g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();const m=new T.Mesh(g,dustMat);m.position.set(centerX,-.008,centerZ);m.receiveShadow=true;m.castShadow=false;scene.add(m);
 // Deterministic small angular rocks outside logical flat pad; no occupancy/collision changes.
 const rg=new T.IcosahedronGeometry(1,0),rm=new T.MeshStandardMaterial({color:0x777773,roughness:1}),rocks=new T.InstancedMesh(rg,rm,context?60:30),dummy=new T.Object3D();let seed=45671;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<rocks.count;i++){let x,z;do{x=(rand()-.5)*(context?78:29);z=(rand()-.5)*(context?78:29)}while(Math.abs(x)<halfX+1.8&&Math.abs(z)<halfZ+1.8);const scale=.10+rand()*.27;dummy.position.set(centerX+x,-.12+scale*.4,centerZ+z);dummy.scale.set(scale*(1+rand()),scale*.55,scale);dummy.rotation.set(rand(),rand()*6.28,rand());dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}rocks.castShadow=true;rocks.receiveShadow=true;scene.add(rocks);
}
const expected=[[-4,0,-2],[4,4.5,2]],assert=(v,m)=>{if(!v)throw Error(m)};
function bounds(o){o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()]}
for(const id of ['research','candidate','v3','v4','v5']){assert(JSON.stringify(bounds(models.get(id)))===JSON.stringify(expected),id+' bounds');const e=models.get(id).children[0].userData;assert(e.appearanceId==='std-research-l1'&&e.type==='research'&&e.level===1,id+' identity');if(id==='candidate')assert(e.visualCandidate==='alpha06-research-l1-v2','candidate version');if(id==='v3')assert(e.visualCandidate==='alpha06-research-l1-v3','v3 version');if(id==='v4')assert(e.visualCandidate==='alpha07-research-l1-v4','v4 version');if(id==='v5')assert(e.visualCandidate==='alpha07-research-l1-v5','v5 version')}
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
function makeScene(context){const s=new T.Scene();s.background=new T.Color(0x080b10);s.environment=env;s.environmentIntensity=.58;
 s.add(new T.HemisphereLight(0xaabdd6,0x75726c,.20));const sun=new T.DirectionalLight(0xffefdd,3.5);const center=context?new T.Vector3(16,0,14):new T.Vector3(0,0,0);sun.position.copy(center).add(new T.Vector3(-26,20,14));sun.target.position.copy(center);sun.castShadow=true;sun.shadow.mapSize.set(refined?2048:2048,refined?2048:2048);const radius=context?29:9;Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.5,far:90});sun.shadow.normalBias=.018;sun.shadow.bias=-.00012;sun.shadow.radius=2;s.add(sun,sun.target);
 if(refined)lunarGround(s,context);else if(context)terrain(s);else box(s,0,-.3,0,18,.6,14,terrainMats[0]);
 return s;}
function addModel(scene,id,pos=[0,0,0],turn=0){const o=models.get(id).clone(true);o.position.set(...pos);o.rotation.y=turn*Math.PI/2;o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});if(refined&&(id==='v3'||id==='v4'))refineLab(o);if(unified&&!['v3','v4','v5','candidate','research'].includes(id))unify(o);scene.add(o);return o}
let active=null;function clean(){if(!active)return;active.traverse(o=>{if(o.isMesh&&['BoxGeometry','PlaneGeometry','IcosahedronGeometry'].includes(o.geometry?.type))o.geometry.dispose();if(o.isDirectionalLight)o.shadow.dispose()});active=null}
function fitCamera(w,h,view,context){const aspect=w/h,c=new T.PerspectiveCamera(context?37:34,aspect,.1,250),target=context?new T.Vector3(16,2,14):new T.Vector3(0,1.75,0),direction=new T.Vector3(...(view==='rear'?[-.95,.72,-1.4]:context?[.44,.82,1.5]:[.95,.67,1.5])).normalize();const points=context?[0,32,0,28,0,9.25]:[-4,4,-2,2,0,4.5];const corners=[];for(const x of points.slice(0,2))for(const z of points.slice(2,4))for(const y of points.slice(4,6))corners.push(new T.Vector3(x,y,z));let dist=context?53:13;for(let i=0;i<40;i++){c.position.copy(target).addScaledVector(direction,dist);c.lookAt(target);c.updateMatrixWorld();c.updateProjectionMatrix();const span=Math.max(...corners.map(p=>{const v=p.clone().project(c);return Math.max(Math.abs(v.x),Math.abs(v.y))}));if(span<=(context?.94:.91))break;dist*=1.07;}return c}
window.renderCandidate=(version,view,w,h)=>{
 clean();refined=true;unified=version==='v5-hero';renderer.toneMappingExposure=.94;renderer.setPixelRatio(refined?2:1);renderer.setSize(w,h,false);renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px';const context=view==='context',scene=makeScene(context);active=scene;let lab,subjects=[];
 if(context){for(const b of layout.rows){const o=addModel(scene,b.type==='research'?(version.startsWith('v5')?'v5':'v4'):b.type,b.pivot,b.turn);subjects.push(o);if(b.type==='research')lab=o}}
 else {lab=addModel(scene,version.startsWith('v5')?'v5':'v4');subjects=[lab]}
 const camera=fitCamera(w,h,view,context);
 if(version==='v5-hero'){const cluster=new T.Box3();for(const o of subjects){o.updateMatrixWorld(true);cluster.expandByObject(o)}const target=cluster.getCenter(new T.Vector3()),direction=new T.Vector3(.55,.78,1.45).normalize(),corners=[];for(const x of [cluster.min.x,cluster.max.x])for(const y of [cluster.min.y,cluster.max.y])for(const z of [cluster.min.z,cluster.max.z])corners.push(new T.Vector3(x,y,z));for(let d=20;d<120;d*=1.055){camera.position.copy(target).addScaledVector(direction,d);camera.lookAt(target);camera.updateMatrixWorld();if(Math.max(...corners.map(p=>{const q=p.clone().project(camera);return Math.max(Math.abs(q.x),Math.abs(q.y))}))<=.87)break;}}

 if(version.endsWith('-focus')){const target=context?new T.Vector3(16,2,14):new T.Vector3(0,1.75,0);camera.position.sub(target).multiplyScalar(context?.94:.85).add(target);camera.lookAt(target);camera.updateMatrixWorld();}
 renderer.info.autoReset=false;renderer.info.reset();const begin=performance.now();renderer.render(scene,camera);renderer.getContext().finish();const softwareRenderMs=performance.now()-begin,beautyCalls=renderer.info.render.calls,beautyTriangles=renderer.info.render.triangles;
 // actual GLB subject pixels tested separately from background using opaque ID material.
 const original=[];for(const o of subjects)o.traverse(m=>{if(m.isMesh){original.push([m,m.material]);m.material=maskMaterial}});
 const hidden=[];scene.traverse(o=>{if(o.isMesh&&!original.some(([m])=>m===o)){hidden.push([o,o.visible]);o.visible=false}});
 const bg=scene.background,tm=renderer.toneMapping;scene.background=new T.Color(0);renderer.toneMapping=T.NoToneMapping;renderer.render(scene,camera);
 const gl=renderer.getContext(),pw=gl.drawingBufferWidth,ph=gl.drawingBufferHeight,pixels=new Uint8Array(pw*ph*4);gl.readPixels(0,0,pw,ph,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let count=0,border=0;for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const i=(y*pw+x)*4;if(pixels[i]>200){count++;if(x===0||x===pw-1||y===0||y===ph-1)border++}}
 assert(count>0&&border===0,'subject blank/clipped '+version+'/'+view);
 for(const [m,material] of original)m.material=material;for(const [m,v] of hidden)m.visible=v;scene.background=bg;renderer.toneMapping=tm;renderer.render(scene,camera);
 const r={version,view,w,h,subjectFraction:count/(pw*ph),border,buffer:[pw,ph],beautyCalls,beautyTriangles,softwareRenderMs,camera:camera.position.toArray(),projection:camera.projectionMatrix.toArray(),labBounds:bounds(lab),buildings:subjects.length,shadows:renderer.shadowMap.enabled};return r;
};
const maskMaterial=new T.MeshBasicMaterial({color:0xffffff});
window.previewReady=true;
