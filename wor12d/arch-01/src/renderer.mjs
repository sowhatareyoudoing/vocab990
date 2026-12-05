import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {cell,SIZE} from "./world.mjs";
export function mountBase(host,onPick,onError) {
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
  let selected=null,start=null,disposed=false;
  function draw(){if(!disposed)renderer.render(scene,camera);}
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
  const observer=new ResizeObserver(resize);observer.observe(host);
  controls.addEventListener("change",draw);
  function down(e){if(e.isPrimary&&e.button===0)start=[e.pointerId,e.clientX,e.clientY];else start=null;}
  function cancel(){start=null;}
  function up(e){
    const s=start;start=null;if(!s||s[0]!==e.pointerId||Math.hypot(e.clientX-s[1],e.clientY-s[2])>6)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
    const hit=ray.intersectObjects(group.children,false)[0];
    if(hit){onPick({id:hit.object.userData.id});return;}
    const p=ray.ray.intersectPlane(plane,new THREE.Vector3());const c=p&&cell(p.x,p.z);if(c)onPick(c);
  }
  function lost(e){e.preventDefault();onError("WebGL context lost. Reload required.");}
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",cancel);canvas.addEventListener("webglcontextlost",lost);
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
    stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
    dispose(){disposed=true;observer.disconnect();controls.dispose();canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",cancel);canvas.removeEventListener("webglcontextlost",lost);cube.dispose();materials.forEach(m=>m.dispose());ground.geometry.dispose();ground.material.dispose();grid.geometry.dispose();grid.material.dispose();renderer.dispose();canvas.remove();}
  };
}
