import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {CELL,MODELS,pivot,worldCell,footprint} from "./domain.mjs";
export async function mount(host,onPick,onError,assetDir="integration-assets"){
  const loader=new GLTFLoader(),models=new Map();
  const loaded=await Promise.all(Object.keys(MODELS).map(async id=>{
    const gltf=await loader.loadAsync(import.meta.env.BASE_URL+assetDir+"/"+id+".glb");
    const b=new T.Box3().setFromObject(gltf.scene),[w,d]=MODELS[id].size;
    if(b.isEmpty()||Math.abs(b.min.x+w*CELL/2)>1e-4||Math.abs(b.max.x-w*CELL/2)>1e-4||Math.abs(b.min.z+d*CELL/2)>1e-4||Math.abs(b.max.z-d*CELL/2)>1e-4||Math.abs(b.min.y)>1e-4||!Number.isFinite(b.max.y))throw Error("asset bounds/pivot "+id);
    return [id,gltf.scene];
  }));
  for(const pair of loaded)models.set(...pair);
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x080e19);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000),canvas=renderer.domElement;
  host.append(canvas);canvas.style.touchAction="none";
  const controls=new OrbitControls(camera,canvas);controls.enableRotate=true;controls.minZoom=.35;controls.maxZoom=3;controls.maxPolarAngle=Math.PI/2-.15;
  scene.add(new T.HemisphereLight(0xc9e5ff,0x54445b,2.4));const sun=new T.DirectionalLight(0xffe4c1,3);sun.position.set(25,55,35);scene.add(sun);
  const group=new T.Group();scene.add(group);let board=null,outline=null,state=null,sizeKey="",dead=false,profiling=false,stopProfile=null;
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),qa=new URLSearchParams(location.search).get("qa")==="1";
  function instanceId(o){while(o&&o!==group){if(o.userData.building)return o.userData.building;o=o.parent;}return null;}
  function draw(){
    if(dead||!state)return;renderer.render(scene,camera);
    if(qa&&!profiling){
      const point=(x,y,z)=>{const p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];};
      const points={outside:point(state.width*CELL+2,0,state.depth*2)};
      for(let x=0;x<state.width;x++)for(let z=0;z<state.depth;z++)points[x+","+z]=point((x+.5)*CELL,0,(z+.5)*CELL);
      const picks={};for(const obj of group.children){const id=obj.userData.building,b=state.buildings.find(x=>x.id===id);const p=pivot(b),model=models.get(b.model),box=new T.Box3().setFromObject(model);points[id]=point(p.x,Math.max(.25,box.max.y*.45),p.z);
        // Project actual mesh bounding centers and verify the ray reaches the instance.
        // QA-only coordinates; test still sends a real pointer event.
        obj.traverse(o=>{if(!o.isMesh||picks[id])return;const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3()),xy=point(center.x,center.y,center.z);ray.setFromCamera(new T.Vector2(xy[0]/canvas.clientWidth*2-1,1-xy[1]/canvas.clientHeight*2),camera);if(instanceId(ray.intersectObjects(group.children,true)[0]?.object)===id)picks[id]=xy;});
      }
      canvas.dataset.qa=JSON.stringify({points,picks,camera:"orthographic",loaded:[...models.keys()],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
    }
  }
  function fit(){if(!state||!host.clientWidth||!host.clientHeight)return;const aspect=host.clientWidth/host.clientHeight,span=Math.max(state.width,state.depth)*CELL*1.55;const h=span/Math.min(1,aspect);camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);draw();}
  function disposeBoard(){if(!board)return;scene.remove(board);board.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});}
  function update(s,selected=null,draft=null,valid=false){
    state=s;const key=s.width+","+s.depth;
    if(key!==sizeKey){
      sizeKey=key;disposeBoard();board=new T.Group();
      const w=s.width*CELL,d=s.depth*CELL;
      const floor=new T.Mesh(new T.BoxGeometry(w,.5,d),new T.MeshStandardMaterial({color:0x29394d}));floor.position.set(w/2,-.25,d/2);board.add(floor);
      const lines=[];for(let x=0;x<=s.width;x++)lines.push(x*CELL,.015,0,x*CELL,.015,d);for(let z=0;z<=s.depth;z++)lines.push(0,.015,z*CELL,w,.015,z*CELL);
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(lines,3));board.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x64748b})));scene.add(board);
      controls.target.set(w/2,0,d/2);const dist=Math.max(w,d)*1.5;camera.position.copy(controls.target).add(new T.Vector3(dist,dist,dist));camera.zoom=1;controls.update();fit();
    }
    group.clear();for(const b of s.buildings){const obj=models.get(b.model).clone(true),p=pivot(b);obj.position.set(p.x,0,p.z);obj.rotation.y=p.angle;obj.userData.building=b.id;group.add(obj);}
    if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}
    const b=draft||s.buildings.find(x=>x.id===selected);
    if(b){const [w,d]=footprint(b.model,b.turn),p=pivot(b);const box=new T.BoxGeometry(w*CELL,.12,d*CELL),edges=new T.EdgesGeometry(box);box.dispose();outline=new T.LineSegments(edges,new T.LineBasicMaterial({color:draft?(valid?0x72d6e7:0xff5555):0xf4ac59}));outline.position.set(p.x,.1,p.z);scene.add(outline);}
    draw();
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
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();dead=true;stopProfile?.("context-lost");onError("WebGL context lost; reload required");});
  controls.addEventListener("change",draw);const observer=new ResizeObserver(fit);observer.observe(host);
  function profile(duration=60000){
    if(dead||profiling||!state||document.hidden)return Promise.reject(Error("profile-unavailable"));
    profiling=true;controls.enabled=false;
    const start=performance.now(),origin=camera.position.clone(),target=controls.target.clone(),offset=origin.clone().sub(target),axis=new T.Vector3(0,1,0),frames=[],cpu=[];
    let last=null,raf=0,finished=false;
    return new Promise((resolve,reject)=>{
      function finish(error){
        if(finished)return;finished=true;cancelAnimationFrame(raf);document.removeEventListener("visibilitychange",visibility);
        profiling=false;stopProfile=null;controls.enabled=true;camera.position.copy(origin);controls.target.copy(target);if(!dead){controls.update();draw();}
        if(error){reject(Error(error));return;}
        const p=(xs,q)=>{const a=[...xs].sort((a,b)=>a-b);return a.length?+a[Math.ceil(a.length*q)-1].toFixed(2):null;};
        resolve({durationMs:Math.round(performance.now()-start),frames:frames.length,frameP50Ms:p(frames,.5),frameP95Ms:p(frames,.95),frameMaxMs:p(frames,1),over33ms:frames.filter(x=>x>33.33).length,cpuSubmitP95Ms:p(cpu,.95),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,dpr:renderer.getPixelRatio(),buffer:[canvas.width,canvas.height],models:models.size,board:[state.width,state.depth],note:"RAF intervals and CPU submission only; not GPU timing"});
      }
      function visibility(){if(document.hidden)finish("page-hidden");}
      stopProfile=finish;document.addEventListener("visibilitychange",visibility);
      function tick(t){
        if(finished)return;if(last!==null)frames.push(t-last);last=t;
        camera.position.copy(offset).applyAxisAngle(axis,(t-start)/5000).add(target);camera.lookAt(target);
        const before=performance.now();draw();cpu.push(performance.now()-before);
        if(t-start>=duration)finish();else raf=requestAnimationFrame(tick);
      }
      raf=requestAnimationFrame(tick);
    });
  }
  return {update,profile};
}
