import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {CELL,MODELS,pivot,worldCell,footprint} from "../pwa-preview-integrated-01/projection.mjs";
import {colonyFacility,lunarRim,supportsColonyFacility,motionGeometry,terrainTexture} from "./colony-art.mjs";
// Adapted from pinned ARCH06C managed renderer; no edits to original.
// Mobile opt-in: fail closed for graphics only, leaving domain state untouched.
function probeGL(gl){
  if(!gl||gl.isContextLost())throw Error("context-unavailable");
  let program=null;const shaders=[];
  try{
    for(const [kind,src] of [[gl.VERTEX_SHADER,"#version 300 es\nvoid main(){gl_Position=vec4(0.0,0.0,0.0,1.0);}"],[gl.FRAGMENT_SHADER,"#version 300 es\nprecision mediump float;out vec4 color;void main(){color=vec4(1.0);}"]]){
      const shader=gl.createShader(kind);
      if(!shader)throw Error("createShader returned null; lost="+gl.isContextLost());
      shaders.push(shader);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error("preflight-compile: "+gl.getShaderInfoLog(shader));
    }
    program=gl.createProgram();if(!program)throw Error("createProgram returned null");
    for(const shader of shaders)gl.attachShader(program,shader);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)||gl.isContextLost())throw Error("preflight-link: "+gl.getProgramInfoLog(program));
    return {version:gl.getParameter(gl.VERSION),shading:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
  }finally{if(program)gl.deleteProgram(program);for(const shader of shaders)gl.deleteShader(shader);}
}
export async function mount(host,onPick,onError,assetDir="integration-assets",options={}){
  const managed=options.managed===true,cleanup=[],owned=new Set();let dead=false,disposed=false,stopProfile=null,frames=0,gl=null;
  const diagnostic=(stage,detail)=>options.onDiagnostic?.({stage,detail:String(detail).slice(0,1500)});
  function dispose(){if(disposed)return;disposed=true;dead=true;stopProfile?.("disposed");for(const fn of cleanup.reverse()){try{fn();}catch(e){diagnostic("cleanup",e.message);}}}
  function fail(stage,e){if(dead)return;dead=true;const msg=String(e?.message||e);diagnostic(stage,msg+"; lost="+(gl?gl.isContextLost():"unknown"));onError(stage+": "+msg);queueMicrotask(dispose);}
  function own(root){if(!managed)return;root.traverse(o=>{if(o.geometry)owned.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){owned.add(m);for(const v of Object.values(m))if(v?.isTexture)owned.add(v);}});}
  if(managed)cleanup.push(()=>{for(const resource of owned)resource.dispose();owned.clear();});
  try{
  const loader=new GLTFLoader(),models=new Map();
  const procedural=id=>options.manualColony&&supportsColonyFacility(MODELS[id]);
  const results=await Promise.allSettled(Object.keys(MODELS).filter(id=>!procedural(id)).map(async id=>{
    const gltf=await loader.loadAsync(import.meta.env.BASE_URL+assetDir+"/"+(id==="std-research-l1"?"candidate-research-l1-v3":id)+".glb");
    own(gltf.scene);const b=new T.Box3().setFromObject(gltf.scene),[w,d]=MODELS[id].size;
    if(b.isEmpty()||Math.abs(b.min.x+w*CELL/2)>1e-4||Math.abs(b.max.x-w*CELL/2)>1e-4||Math.abs(b.min.z+d*CELL/2)>1e-4||Math.abs(b.max.z-d*CELL/2)>1e-4||Math.abs(b.min.y)>1e-4||Math.abs(b.max.y-MODELS[id].bounds[1][1])>1e-4)throw Error("asset bounds/pivot "+id);
    return [id,gltf.scene];
  }));
  const rejected=results.find(x=>x.status==="rejected");if(rejected)throw rejected.reason;
  for(const item of results)models.set(...item.value);
  function getModel(id){
    if(!models.has(id)&&procedural(id)){
      const model=colonyFacility(MODELS[id]);
      own(model);
      const bounds=new T.Box3().setFromObject(model),[x,y,z]=MODELS[id].bounds[1];
      const epsilon=.001;
      if(bounds.isEmpty()||bounds.min.x < -x-epsilon||bounds.max.x>x+epsilon||
          bounds.min.z < -z-epsilon||bounds.max.z>z+epsilon||
          bounds.min.y < -epsilon||bounds.max.y>y+epsilon)throw Error("voxel envelope "+id);
      models.set(id,model);
    }
    return models.get(id);
  }
  if(options.signal?.aborted)throw Error("renderer-cancelled");
  let renderer,loss;
  if(managed){
    const surface=document.createElement("canvas");
    loss=e=>{e.preventDefault();fail("context-lost",e.statusMessage||"WebGL context lost");};
    surface.addEventListener("webglcontextlost",loss);
    cleanup.push(()=>{surface.removeEventListener("webglcontextlost",loss);surface.remove();});
    const antialias=options.antialias!==false;
    const preserveDrawingBuffer=!options.manualColony;
    gl=surface.getContext("webgl2",{alpha:false,antialias,depth:true,stencil:false,preserveDrawingBuffer});
    if(!gl)throw Error("webgl2-unavailable");
    cleanup.push(()=>{surface.removeEventListener("webglcontextlost",loss);if(!gl.isContextLost())gl.getExtension("WEBGL_lose_context")?.loseContext();});
    diagnostic("preflight",JSON.stringify(probeGL(gl)));
    renderer=new T.WebGLRenderer({canvas:surface,context:gl,antialias,preserveDrawingBuffer});
    renderer.debug.checkShaderErrors=true;
    renderer.debug.onShaderError=(context,program,vertex,fragment)=>{throw Error("shader-link: "+[context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),context.getShaderInfoLog(fragment)].join(" ").slice(0,1000));};
    cleanup.push(()=>renderer.dispose());
  }else renderer=new T.WebGLRenderer({antialias:true});
  const detailRatio=Math.min(devicePixelRatio||1,options.maxDpr??1.5);
  renderer.setPixelRatio(detailRatio);renderer.setClearColor(options.manualColony?0x060b19:0x0b1019);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000),canvas=renderer.domElement;
  host.append(canvas);canvas.style.touchAction="none";
  const controls=new OrbitControls(camera,canvas);controls.enableRotate=true;controls.enableDamping=false;controls.minZoom=.65;controls.maxZoom=2.8;controls.maxPolarAngle=Math.PI/2-.15;
  scene.add(new T.HemisphereLight(0xc9d8e8,0x77706a,1.15));const sun=new T.DirectionalLight(0xffe8cd,2.8);sun.position.set(25,55,35);scene.add(sun);
  if(options.manualColony){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:8,far:105});
    sun.shadow.normalBias=.025;
    sun.shadow.bias=-.00015;
    sun.shadow.intensity=.68;
    cleanup.push(()=>sun.shadow.dispose());
    const rim=new T.DirectionalLight(0x8ab2ff,2.1);
    rim.position.set(-14,12,-20);
    scene.add(rim);
    const sky=document.createElement("canvas");
    sky.width=512;sky.height=512;
    const ctx=sky.getContext("2d");
    if(ctx){
      const night=ctx.createRadialGradient(255,170,0,255,250,360);
      night.addColorStop(0,"#152345");night.addColorStop(1,"#050916");
      ctx.fillStyle=night;ctx.fillRect(0,0,512,512);
      for(let i=0;i<83;i++){
        const x=(i*173+31)%509,y=(i*i*73+119)%509;
        ctx.fillStyle=i%9===0?"#94a9cd":"#384d73";
        ctx.fillRect(x,y,i%9===0?2:1,i%9===0?2:1);
      }
      const texture=new T.CanvasTexture(sky);
      texture.colorSpace=T.SRGBColorSpace;
      scene.background=texture;
      cleanup.push(()=>texture.dispose());
    }
  }
  const group=new T.Group();scene.add(group);let board=null,outline=null,state=null,sizeKey="",buildingsKey="",profiling=false,updating=false;
  const groundTexture=options.manualColony?terrainTexture():null;
  if(groundTexture)cleanup.push(()=>groundTexture.dispose());
  const motionGroup=new T.Group(),motionModels=new Map();
  const motionMaterial=options.manualColony?new T.MeshLambertMaterial({vertexColors:true}):null;
  // Keep the moving buffer at or below CSS resolution on high-density displays.
  const motionRatio=Math.min(detailRatio*.75,1);
  let requestedRatio=detailRatio,paintFrame=0;
  if(motionMaterial){
    motionGroup.visible=false;scene.add(motionGroup);
    cleanup.push(()=>{motionMaterial.dispose();for(const geometry of motionModels.values())geometry.dispose();});
  }
  let ghost=null;
  const hologram=options.manualColony?new T.MeshBasicMaterial({
    color:0x8bdce7,transparent:true,opacity:.37,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }):null;
  if(hologram)cleanup.push(()=>hologram.dispose());
  if(managed)cleanup.push(()=>{controls.dispose();disposeBoard();if(outline){outline.geometry.dispose();outline.material.dispose();}group.clear();});
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),qa=new URLSearchParams(location.search).get("qa")==="1";
  function instanceId(o){while(o&&o!==group){if(o.userData.building)return o.userData.building;o=o.parent;}return null;}
  function draw(){
    if(dead||!state||updating)return;
    cancelAnimationFrame(paintFrame);paintFrame=0;
    try{
    const moving=requestedRatio<detailRatio&&!renderer.shadowMap.needsUpdate;
    if(motionMaterial){
      motionGroup.visible=moving&&motionGroup.children.length===group.children.length;
      group.visible=!motionGroup.visible;
    }
    const ratio=moving?requestedRatio:detailRatio;
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    if(managed&&gl.isContextLost())throw Error("context-lost before draw");renderer.render(scene,camera);if(managed&&gl.isContextLost())throw Error("context-lost during draw");frames++;
    if(qa&&!profiling){
      const point=(x,y,z)=>{const p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];};
      const points={outside:point(state.width*CELL+2,0,state.depth*2)};
      for(let x=0;x<state.width;x++)for(let z=0;z<state.depth;z++)points[x+","+z]=point((x+.5)*CELL,0,(z+.5)*CELL);
      const picks={};for(const obj of group.children){const id=obj.userData.building,b=state.buildings.find(x=>x.id===id);const p=pivot(b),model=getModel(b.model),box=new T.Box3().setFromObject(model);points[id]=point(p.x,p.y+Math.max(.25,box.max.y*.45),p.z);
        // Project actual mesh bounding centers and verify the ray reaches the instance.
        // QA-only coordinates; test still sends a real pointer event.
        obj.traverse(o=>{if(!o.isMesh||picks[id])return;const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3()),xy=point(center.x,center.y,center.z);ray.setFromCamera(new T.Vector2(xy[0]/canvas.clientWidth*2-1,1-xy[1]/canvas.clientHeight*2),camera);if(instanceId(ray.intersectObjects(group.children,true)[0]?.object)===id)picks[id]=xy;});
      }
      canvas.dataset.qa=JSON.stringify({points,picks,camera:"orthographic",cameraState:{position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,frustum:[camera.left,camera.right,camera.top,camera.bottom,camera.near,camera.far],buffer:[canvas.width,canvas.height],dpr:renderer.getPixelRatio()},transforms:Object.fromEntries(group.children.map(obj=>[obj.userData.building,{position:obj.position.toArray(),rotationY:obj.rotation.y}])),loaded:[...models.keys()],instances:Object.fromEntries(group.children.map(obj=>[obj.userData.building,obj.userData.appearance])),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
    }
    }catch(e){if(!managed)throw e;fail("draw",e);}
  }
  function fit(){if(dead||!state||!host.clientWidth||!host.clientHeight)return;try{const aspect=host.clientWidth/host.clientHeight,w=state.width*CELL,d=state.depth*CELL;
      camera.updateMatrixWorld(true);let span=0;const points=[];
      for(const x of [0,w])for(const z of [0,d])points.push(new T.Vector3(x,0,z));
      for(const b of state.buildings){const p=pivot(b),[fw,fd]=footprint(b.model,b.turn),height=MODELS[b.model].bounds[1][1];for(const x of [-fw*CELL/2,fw*CELL/2])for(const y of [0,height])for(const z of [-fd*CELL/2,fd*CELL/2])points.push(new T.Vector3(p.x+x,p.y+y,p.z+z));}
      const center=controls.target.clone().applyMatrix4(camera.matrixWorldInverse);
      for(const p of points){p.applyMatrix4(camera.matrixWorldInverse);span=Math.max(span,Math.abs(p.y-center.y),Math.abs(p.x-center.x)/aspect);}
      // Local QA comparison uses a fixed conservative board envelope; ordinary camera fitting unchanged.
      if(qa&&options.fixedComparison===true){span=0;const top=Math.max(...Object.values(MODELS).map(m=>m.bounds[1][1]))+4;for(const x of [0,w])for(const z of [0,d])for(const y of [0,top]){const p=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);span=Math.max(span,Math.abs(p.y-center.y),Math.abs(p.x-center.x)/aspect);}}
      const h=span*2*(options.manualColony?1.19:1.08);camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);draw();}catch(e){if(!managed)throw e;fail("resize",e);}}
  function disposeBoard(){if(!board)return;scene.remove(board);board.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});}
  function resetCamera(){if(!state||dead)return;const w=state.width*CELL,d=state.depth*CELL,dist=Math.max(w,d)*1.5;controls.target.set(w/2,2,d/2);camera.position.copy(controls.target).add(new T.Vector3(dist*.48,dist*.85,dist));camera.zoom=1;controls.update();fit();}
  function zoomBy(f){if(dead||!state)return;camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*f));camera.updateProjectionMatrix();draw();}
  function focusFacility(id){
    const building=state?.buildings.find(b=>b.id===id);
    if(dead||!building)return;
    const p=pivot(building),offset=camera.position.clone().sub(controls.target);
    controls.target.set(p.x,p.y+MODELS[building.model].bounds[1][1]*.43,p.z);
    camera.position.copy(controls.target).add(offset);
    camera.zoom=2.05;camera.updateProjectionMatrix();controls.update();draw();
  }
  function rotateBy(a){if(dead||!state)return;camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),a).add(controls.target);controls.update();draw();}
  function update(s,selected=null,draft=null,valid=false){
    if(dead)return;try{updating=managed;state=s;const key=JSON.stringify([s.width,s.depth,s.terrain]);
    if(key!==sizeKey){
      sizeKey=key;disposeBoard();board=new T.Group();
      const w=s.width*CELL,d=s.depth*CELL;
      const mat=new T.MeshStandardMaterial({color:options.manualColony?0x4a5e7d:0x354356,roughness:.95,map:groundTexture});
      // One shared geometry/material per terrain height, merged into instanced groups.
      const expandedColony=options.manualColony&&s.width>8;
      for(const h of new Set(s.terrain.flat().filter(v=>v!==null))){
        const cells=[];
        for(let z=0;z<s.depth;z++)for(let x=0;x<s.width;x++)if(s.terrain[z][x]===h)cells.push([x,z]);
        const tile=new T.InstancedMesh(new T.BoxGeometry(CELL-.045,h*.5+.5,CELL-.045),mat.clone(),cells.length);
        if(expandedColony)tile.material.color.set(0xffffff);
        const transform=new T.Matrix4(),color=new T.Color();
        cells.forEach(([x,z],i)=>{
          tile.setMatrixAt(i,transform.makeTranslation((x+.5)*CELL,h*.25-.25,(z+.5)*CELL));
          if(expandedColony){
            const ground=x<8&&z<7?0x405371:[0x645760,0x796473,0x927d87][h];
            tile.setColorAt(i,color.set(ground).multiplyScalar(.91+((x*43+z*31)%7)*.025));
          }
        });
        board.add(tile);
      }
      mat.dispose();
      scene.add(board);
      if(options.manualColony){
        board.add(lunarRim(w,d,CELL,s.width>8?s.terrain:null));
        board.traverse(mesh=>{if(mesh.isMesh)mesh.receiveShadow=true;});
        sun.target.position.set(w/2,0,d/2);
        scene.add(sun.target);
        const radius=Math.max(w,d)*17/32;
        Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius});
        sun.shadow.camera.updateProjectionMatrix();
        renderer.shadowMap.needsUpdate=true;
      }
      resetCamera();
    }
    const layout=JSON.stringify(s.buildings.map(b=>[b.id,b.model,b.pivot,b.turn]));
    if(layout!==buildingsKey){
      buildingsKey=layout;group.clear();motionGroup.clear();
      for(const b of s.buildings){const obj=getModel(b.model).clone(true),p=pivot(b);obj.position.set(p.x,p.y,p.z);obj.rotation.y=p.angle;obj.userData.building=b.id;obj.userData.appearance=b.model;
      if(options.manualColony)obj.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=true;mesh.receiveShadow=true;}});
      group.add(obj);
      if(motionMaterial&&procedural(b.model)){
        if(!motionModels.has(b.model))motionModels.set(b.model,motionGeometry(getModel(b.model)));
        const mesh=new T.Mesh(motionModels.get(b.model),motionMaterial);
        mesh.position.copy(obj.position);mesh.rotation.copy(obj.rotation);mesh.receiveShadow=true;
        motionGroup.add(mesh);
      }
      }
      if(options.manualColony)renderer.shadowMap.needsUpdate=true;
    }
    if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}
    if(ghost){scene.remove(ghost);ghost=null;}
    if(hologram&&draft&&valid){
      ghost=getModel(draft.model).clone(true);
      const p=pivot(draft);
      ghost.position.set(p.x,p.y+.03,p.z);ghost.rotation.y=p.angle;
      ghost.traverse(mesh=>{
        if(mesh.isMesh){mesh.material=hologram;mesh.castShadow=false;mesh.receiveShadow=false;}
      });
      scene.add(ghost);
    }
    const b=draft||s.buildings.find(x=>x.id===selected);
    if(b){const [w,d]=footprint(b.model,b.turn),p=pivot(b);const box=new T.BoxGeometry(w*CELL,.12,d*CELL),edges=new T.EdgesGeometry(box);box.dispose();outline=new T.LineSegments(edges,new T.LineBasicMaterial({color:draft?(valid?0x72d6e7:0xff5555):0xf4ac59}));outline.position.set(p.x,p.y+.1,p.z);scene.add(outline);}
    updating=false;draw();
    }catch(e){updating=false;if(!managed)throw e;fail("update",e);}
  }
  let start=null;const active=new Set();
  canvas.addEventListener("pointerdown",e=>{active.add(e.pointerId);start=active.size===1&&e.isPrimary&&e.button===0?[e.pointerId,e.clientX,e.clientY]:null;});
  canvas.addEventListener("pointermove",e=>{if(start&&Math.hypot(e.clientX-start[1],e.clientY-start[2])>6)start=null;});
  canvas.addEventListener("pointercancel",e=>{active.delete(e.pointerId);start=null;});
  canvas.addEventListener("pointerup",e=>{
    active.delete(e.pointerId);const a=start;start=null;if(dead||profiling||!state||!a||a[0]!==e.pointerId||Math.hypot(e.clientX-a[1],e.clientY-a[2])>6)return;
    const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
    const hit=ray.intersectObjects(group.children,true).find(h=>instanceId(h.object)),p=ray.ray.intersectPlane(plane,new T.Vector3());
    onPick(instanceId(hit?.object),p?worldCell(p.x,p.z,state.width,state.depth):null);
  });
  if(!managed)canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();dead=true;stopProfile?.("context-lost");onError("WebGL context lost; reload required");});
  function scheduleDraw(){
    if(!paintFrame)paintFrame=requestAnimationFrame(draw);
  }
  if(options.manualColony){
    const coarse=matchMedia("(pointer: coarse)");
    let touching=false;
    controls.addEventListener("start",()=>{touching=coarse.matches;});
    controls.addEventListener("change",()=>{
      if(touching&&requestedRatio===detailRatio)requestedRatio=motionRatio;
      scheduleDraw();
    });
    controls.addEventListener("end",()=>{
      touching=false;
      if(requestedRatio<detailRatio){requestedRatio=detailRatio;scheduleDraw();}
    });
    cleanup.push(()=>cancelAnimationFrame(paintFrame));
  }else controls.addEventListener("change",draw);
  const observer=new ResizeObserver(fit);observer.observe(host);if(managed)cleanup.push(()=>observer.disconnect());
  function profile(duration=60000,radiansPerMs=1/5000,adaptive=false,subject=null){
    if(dead||profiling||!state||document.hidden)return Promise.reject(Error("profile-unavailable"));
    profiling=true;controls.enabled=false;
    const start=performance.now(),origin=camera.position.clone(),target=controls.target.clone(),offset=origin.clone().sub(target),axis=new T.Vector3(0,1,0),frames=[],cpu=[];
    const zoom=camera.zoom,look=target.clone();
    let last=null,raf=0,finished=false;
    return new Promise((resolve,reject)=>{
      function finish(error){
        if(finished)return;finished=true;cancelAnimationFrame(raf);document.removeEventListener("visibilitychange",visibility);
        const renderRatio=renderer.getPixelRatio(),renderBuffer=[canvas.width,canvas.height];
        const {calls,triangles}=renderer.info.render;
        profiling=false;stopProfile=null;controls.enabled=true;camera.position.copy(origin);controls.target.copy(target);
        camera.zoom=zoom;camera.updateProjectionMatrix();
        if(!dead){requestedRatio=detailRatio;controls.update();draw();}
        if(error){reject(Error(error));return;}
        const p=(xs,q)=>{const a=[...xs].sort((a,b)=>a-b);return a.length?+a[Math.ceil(a.length*q)-1].toFixed(2):null;};
        resolve({durationMs:Math.round(performance.now()-start),frames:frames.length,frameP50Ms:p(frames,.5),frameP95Ms:p(frames,.95),frameMaxMs:p(frames,1),over33ms:frames.filter(x=>x>33.33).length,cpuSubmitP95Ms:p(cpu,.95),drawCalls:calls,triangles,dpr:renderRatio,buffer:renderBuffer,models:models.size,board:[state.width,state.depth],note:"RAF intervals and CPU submission only; not GPU timing"});
      }
      function visibility(){if(document.hidden)finish("page-hidden");}
      stopProfile=finish;document.addEventListener("visibilitychange",visibility);
      function tick(t){
        if(finished)return;
        if(last!==null)frames.push(t-last);
        if(adaptive&&frames.length>=3&&frames.slice(-3).every(ms=>ms>42))requestedRatio=motionRatio;
        last=t;
        const elapsed=Math.max(0,t-start);
        if(subject){
          const progress=Math.min(1,elapsed/duration);
          const approach=Math.sin(Math.PI*progress)**2;
          look.copy(target).lerp(subject,.7*approach);
          camera.zoom=zoom+(Math.max(zoom,1.55)-zoom)*approach;
          camera.updateProjectionMatrix();
        }
        camera.position.copy(offset).applyAxisAngle(axis,elapsed*radiansPerMs).add(look);camera.lookAt(look);
        const before=performance.now();draw();cpu.push(performance.now()-before);
        if(t-start>=duration)finish();else raf=requestAnimationFrame(tick);
      }
      raf=requestAnimationFrame(tick);
    });
  }
  function tour(selected){
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){
      rotateBy(Math.PI/6);
      return Promise.resolve();
    }
    const building=state?.buildings.find(item=>item.id===selected)??state?.buildings.find(item=>item.model.startsWith("std-command-"));
    const subject=building?new T.Vector3(...building.pivot).add(new T.Vector3(0,MODELS[building.model].bounds[1][1]*.4,0)):null;
    return profile(3200,Math.PI/9600,true,subject);
  }
  return {update,resetCamera,zoomBy,rotateBy,focusFacility,profile,tour,
    stopTour:()=>stopProfile?.("tour-skipped"),dispose,
    health:()=>({ready:!dead&&!disposed&&(!gl||!gl.isContextLost())&&frames>0,frames,models:models.size})};
  }catch(e){if(managed){diagnostic("startup",e.message+"; lost="+(gl?gl.isContextLost():"unknown"));dispose();}throw e;}
}
