import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const check=(ok,m)=>{if(!ok)throw Error(m)};const loader=new GLTFLoader();
const types=['command','power','data','bio','research','hangar','fabrication'];
const newTypes=['command','power','fabrication'],old={},current={};
const dims={command:[2,2,9.25],power:[2,2,6.5],data:[1,2,5],bio:[2,2,4],research:[2,1,4.5],hangar:[3,2,5],fabrication:[3,3,8]};
const ids={command:'std-command-l2',power:'std-power-l2',fabrication:'std-fabrication-l1'};
const layout=await fetch('out/layout.json').then(r=>{if(!r.ok)throw Error('layout');return r.json()});
for(const id of types){
 const oldPath=['command','power'].includes(id)?'../p0/assets/'+id+'.glb':'../p1/assets/'+(id==='fabrication'?'hangar':id)+'.glb';
 old[id]=(await loader.loadAsync(oldPath)).scene;current[id]=newTypes.includes(id)?(await loader.loadAsync('assets/'+ids[id]+'.glb')).scene:old[id];
}
let tests=0;const assert=(ok,m)=>{check(ok,m);tests++};
const stats={};
for(const id of newTypes){
 const o=current[id],[fx,fz,height]=dims[id];
 let tri=0,primitives=0;
 o.traverse(n=>{assert(!n.isCamera&&!n.isLight,'no rig');if(n.isMesh){primitives++;tri+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;assert(!!n.geometry.attributes.normal,'normals')}});
 const contract=o.getObjectByName(ids[id])?.userData;assert(contract?.appearanceId===ids[id]&&contract.type===id&&contract.level===(id==='fabrication'?1:2)&&contract.footprint.join()===[fx,fz].join()&&contract.front==='+Z'&&contract.pivot==='ground-center','metadata');
 for(let turn=0;turn<4;turn++){o.position.set(12,0,16);o.rotation.y=turn*Math.PI/2;o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o,true),wx=2*(turn%2?fz:fx),wz=2*(turn%2?fx:fz);assert(b.min.distanceTo(new T.Vector3(12-wx,0,16-wz))<1e-5&&b.max.distanceTo(new T.Vector3(12+wx,height,16+wz))<1e-5,'bounds/turn');
 const heading=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);assert(heading.distanceTo(new T.Vector3(...[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][turn]))<1e-5,'heading');
 const down=new T.Vector3(0,-1,0);assert(new T.Raycaster(new T.Vector3(12,20,16),down).intersectObject(o,true).length>0,'pick');assert(new T.Raycaster(new T.Vector3(12+wx+.1,20,16),down).intersectObject(o,true).length===0,'outside');}
 o.position.set(0,0,0);o.rotation.y=0;o.updateMatrixWorld(true);stats[id]={triangles:tri,primitives};
}
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#141E2B');const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),probe=pmrem.fromScene(env,.04);scene.environment=probe.texture;scene.environmentIntensity=.43;env.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xc9ddfb,0x787375,.44));
function sun(c,i,pos){const l=new T.DirectionalLight(c,i);l.position.fromArray(pos);scene.add(l,l.target);return l}
const key=sun(0xffe4be,3.15,[-12,16,10]);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:100});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=.015;sun(0xa9d0ff,2,[8,11,-13]);
const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:'#313A45',metalness:.04,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-.015;floor.receiveShadow=true;scene.add(floor);
const board=new T.Mesh(new T.BoxGeometry(48,.5,48),new T.MeshStandardMaterial({color:'#515864',roughness:.96}));board.position.set(24,-.25,24);board.receiveShadow=true;
const fab=layout.find(b=>b.type==='fabrication'),foundation=new T.Mesh(new T.BoxGeometry(12,fab.pivot[1],12),new T.MeshStandardMaterial({color:'#58606A',roughness:.95}));foundation.position.set(fab.pivot[0],fab.pivot[1]/2,fab.pivot[2]);foundation.receiveShadow=true;
for(const o of new Set([...Object.values(old),...Object.values(current)]))o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true});
const directions={front:[.76,.51,1.3],rear:[-.68,.45,-1.3],low:[.45,.105,1.3],mobile:[.60,.48,1.3],overview:[.5,.9,1.35],overviewClose:[.15,1.1,1.4]};
const report={scope:'P2 direct GLB Chromium; foundation proxy and flat reference board, not actual terrain/device/Blender',stats,frames:[]};
let active=[];
const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),black=new T.MeshBasicMaterial({color:0,toneMapped:false});
function pixels(w,h){const p=new Uint8Array(w*h*4),gl=renderer.getContext();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);return p}
function fit(box,w,h,dir,padding=1.12){const center=box.getCenter(new T.Vector3()),camera=new T.OrthographicCamera(-1,1,1,-1,.1,300);camera.position.copy(center).add(new T.Vector3(...dir).normalize().multiplyScalar(80));camera.lookAt(center);camera.updateMatrixWorld(true);let span=0;const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new T.Vector3(x,y,z);corners.push(p);const v=p.clone().applyMatrix4(camera.matrixWorldInverse);span=Math.max(span,Math.abs(v.y),Math.abs(v.x)/(w/h))}
 span*=padding;Object.assign(camera,{left:-span*w/h,right:span*w/h,top:span,bottom:-span});camera.updateProjectionMatrix();
 assert(corners.every(v=>{const p=v.clone().project(camera);return Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1}),'framing');return camera}
function mask(o,cam,w,h,hidden=false){const saved=[],bg=scene.background,sh=renderer.shadowMap.enabled;scene.background=new T.Color(0);renderer.shadowMap.enabled=false;scene.traverse(n=>{if(n.isMesh){saved.push([n,n.material]);n.material=black}});o.traverse(n=>{if(n.isMesh)n.material=white});o.visible=!hidden;renderer.render(scene,cam);const rgba=pixels(w,h);let n=0,l=w,t=h,r=-1,b=-1;for(let i=0;i<w*h;i++)if(rgba[4*i]>127){const x=i%w,y=h-1-Math.floor(i/w);n++;l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)}
 for(const [obj,m] of saved)obj.material=m;o.visible=true;scene.background=bg;renderer.shadowMap.enabled=sh;return {pixels:n,fraction:n/(w*h),bounds:[l,t,r,b],rgba}}
window.renderP0=(version,id,view,w,h,gray=false)=>{
 for(const o of active)scene.remove(o);active=[];scene.remove(board);scene.remove(foundation);floor.visible=true;const group=version==='old'?old:current;const world=id==='context';
 const visibleTypes=world?types.filter(t=>version!=='old'||t!=='fabrication'):[id];
 if(world){scene.add(board,foundation);for(const type of visibleTypes){const o=group[type],b=layout.find(x=>x.type===type);o.position.fromArray(b.pivot);scene.add(o);active.push(o)}}else{const o=group[id];o.position.set(0,0,0);scene.add(o);active.push(o)}
 const box=world?new T.Box3(new T.Vector3(0,-.5,0),new T.Vector3(48,9.25,48)):new T.Box3(new T.Vector3(-dims[id][0]*2,0,-dims[id][1]*2),new T.Vector3(dims[id][0]*2,dims[id][2],dims[id][1]*2));
 const cam=fit(box,w,h,directions[view],view==='overviewClose'?1.055:1.12);renderer.setSize(w,h,false);renderer.domElement.style.filter='none';renderer.shadowMap.enabled=w>430;
 renderer.render(scene,cam);const draws=renderer.info.render.calls,triangles=renderer.info.render.triangles,beauty=pixels(w,h),masks={};
 for(const type of visibleTypes){
  const o=group[type];o.visible=false;renderer.render(scene,cam);const without=pixels(w,h);o.visible=true;
  const m=mask(o,cam,w,h),negative=mask(o,cam,w,h,true);let changed=0;
  for(let i=0;i<w*h;i++)if(m.rgba[i*4]>127&&[0,1,2].reduce((s,j)=>s+Math.abs(beauty[i*4+j]-without[i*4+j]),0)>15)changed++;
  assert(m.pixels>0&&negative.pixels===0,'object and hidden control');const [l,t,r,b]=m.bounds;assert(l>=8&&t>=8&&r<=w-9&&b<=h-9,'subject margin');
  if(!world&&!(id==='fabrication'&&version==='old')){assert(m.fraction>=.2,'selected mask '+id+' '+m.fraction);assert(changed>.6*m.pixels,'subject visible in beauty')}
  masks[type]={pixels:m.pixels,fraction:m.fraction,bounds:m.bounds,negative:negative.pixels,changedSubjectPixels:changed};
 }
 renderer.render(scene,cam);renderer.domElement.style.filter=gray?'grayscale(1)':'none';
 report.frames.push({version,id,view,w,h,gray,comparisonType:!world&&id==='fabrication'&&version==='old'?'hangar':id,triangles,draws,masks,camera:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray()});return {...report,checks:tests};
};window.previewReady=true;
