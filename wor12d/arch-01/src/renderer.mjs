import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {cell,SIZE} from "./world.mjs";
export function mountBase(host,onPick,onError,{qa=false}={}) {
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setClearColor(0x070b18);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,0.1,100);
  camera.position.set(17,16,19);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(6,0,6);controls.minDistance=7;controls.maxDistance=38;controls.maxPolarAngle=Math.PI/2-0.12;controls.update();
  scene.add(new THREE.HemisphereLight(0xb8d6ff,0x423347,2));
  const sun=new THREE.DirectionalLight(0xffe1c0,2.3);sun.position.set(-5,12,8);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.BoxGeometry(SIZE,0.5,SIZE),new THREE.MeshStandardMaterial({color:0x354257}));
  ground.position.set(6,-0.25,6);scene.add(ground);
  const grid=new THREE.GridHelper(SIZE,SIZE,0x6386a4,0x4e6275);grid.position.set(6,0.005,6);scene.add(grid);
  const group=new THREE.Group();scene.add(group);
  const cube=new THREE.BoxGeometry(1,1,1),materials=[0x8da5b9,0x315f87,0x45d7b0,0xe6b76a].map(color=>new THREE.MeshStandardMaterial({color}));
  const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  const canvas=renderer.domElement;canvas.style.touchAction="none";host.append(canvas);
  let selected=null,start=null,disposed=false,profiling=false,lostContext=false,stopProfile=null;
  const pointers=new Set();
  function draw(){
    if(disposed||lostContext)return;
    renderer.render(scene,camera);
    if(qa&&!profiling){
      const project=(x,y,z)=>{
        const p=new THREE.Vector3(x,y,z).project(camera);
        return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];
      };
      const points={outside:project(-.5,0,6.5)};
      for(const mesh of group.children){const id=mesh.userData.id;if(!points[id])points[id]=project(mesh.position.x,mesh.position.y,mesh.position.z);}
      for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++)points[x+","+z]=project(x+.5,0,z+.5);
      canvas.dataset.qa=JSON.stringify({camera:camera.position.toArray(),target:controls.target.toArray(),points,webgl2:renderer.getContext() instanceof WebGL2RenderingContext});
    }
  }
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
  const observer=new ResizeObserver(resize);observer.observe(host);
  controls.addEventListener("change",draw);
  function down(e){pointers.add(e.pointerId);if(pointers.size===1&&e.isPrimary&&e.button===0&&!profiling)start=[e.pointerId,e.clientX,e.clientY];else start=null;}
  function motion(e){if(start&&start[0]===e.pointerId&&Math.hypot(e.clientX-start[1],e.clientY-start[2])>6)start=null;}
  function cancel(e){pointers.delete(e.pointerId);start=null;}
  function up(e){
    pointers.delete(e.pointerId);const s=start;start=null;if(profiling||lostContext||!s||s[0]!==e.pointerId||Math.hypot(e.clientX-s[1],e.clientY-s[2])>6)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
    const hit=ray.intersectObjects(group.children,false)[0];
    if(hit){onPick({id:hit.object.userData.id});return;}
    const p=ray.ray.intersectPlane(plane,new THREE.Vector3());const c=p&&cell(p.x,p.z);onPick(c||null);
  }
  function lost(e){e.preventDefault();lostContext=true;stopProfile?.("context-lost");onError("WebGL context lost. Reload required.");}
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",motion);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",cancel);canvas.addEventListener("webglcontextlost",lost);
  resize();
  return {
    update(state,id){
      selected=id;group.clear();
      for(const b of state.buildings){
        const blocks=b.id==="hub"?[[0,.4,0,.9,.8,.9,0],[0,1,0,.6,.4,.6,2],[0,1.4,0,.15,.4,.15,3]]:b.id==="lab"?[[0,.3,0,.9,.6,.8,0],[0,.7,0,.6,.2,.7,1]]:[[0,.15,0,.25,.3,.25,0],[0,.45,0,.9,.12,.8,1]];
        for(const [x,y,z,sx,sy,sz,m] of blocks){const mesh=new THREE.Mesh(cube,materials[b.id===selected?2:m]);mesh.position.set(b.x+.5+x,y,b.z+.5+z);mesh.scale.set(sx,sy,sz);mesh.userData.id=b.id;group.add(mesh);}
      }
      draw();
    },
    profile(duration=60000){
      if(profiling||disposed||lostContext||document.hidden)return Promise.reject(Error("profile-unavailable"));
      profiling=true;controls.enabled=false;
      const startTime=performance.now(),origin=camera.position.clone(),target=controls.target.clone(),offset=origin.clone().sub(target);
      const frames=[],submits=[];let last=null,raf=0,finished=false;
      return new Promise((resolve,reject)=>{
        const finish=(error)=>{
          if(finished)return;finished=true;cancelAnimationFrame(raf);document.removeEventListener("visibilitychange",visibility);
          profiling=false;stopProfile=null;controls.enabled=true;camera.position.copy(origin);controls.target.copy(target);
          if(!disposed&&!lostContext){controls.update();draw();}
          if(error){reject(Error(error));return;}
          const percentile=(xs,p)=>{const sorted=[...xs].sort((a,b)=>a-b);return sorted.length?+sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*p)-1)].toFixed(2):null;};
          resolve({durationMs:Math.round(performance.now()-startTime),frames:frames.length,frameP50Ms:percentile(frames,.5),frameP95Ms:percentile(frames,.95),frameMaxMs:percentile(frames,1),over33ms:frames.filter(x=>x>33.33).length,cpuSubmitP95Ms:percentile(submits,.95),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,dpr:renderer.getPixelRatio(),buffer:[canvas.width,canvas.height],note:"RAF intervals and CPU submission only; not GPU timing"});
        };
        function visibility(){if(document.hidden)finish("page-hidden");}
        stopProfile=finish;document.addEventListener("visibilitychange",visibility);
        function tick(t){
          if(finished)return;
          if(last!==null)frames.push(t-last);last=t;
          camera.position.copy(offset).applyAxisAngle(new THREE.Vector3(0,1,0),(t-startTime)/5000).add(target);camera.lookAt(target);
          const before=performance.now();draw();submits.push(performance.now()-before);
          if(t-startTime>=duration)finish();else raf=requestAnimationFrame(tick);
        }
        raf=requestAnimationFrame(tick);
      });
    },
    stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
    dispose(){disposed=true;stopProfile?.("disposed");observer.disconnect();controls.dispose();canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointermove",motion);canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",cancel);canvas.removeEventListener("webglcontextlost",lost);cube.dispose();materials.forEach(m=>m.dispose());ground.geometry.dispose();ground.material.dispose();grid.geometry.dispose();grid.material.dispose();renderer.dispose();canvas.remove();}
  };
}
