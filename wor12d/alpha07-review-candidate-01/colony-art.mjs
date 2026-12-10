import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

const palette={
  alloy:{color:0xb4bdc6,metalness:.53,roughness:.42},
  porcelain:{color:0xe9dec4,metalness:.21,roughness:.38},
  carbon:{color:0x202c3d,metalness:.33,roughness:.58},
  glass:{color:0x336e88,emissive:0x144861,emissiveIntensity:.57,metalness:.35,roughness:.19},
  beacon:{color:0xffc079,emissive:0xfca34a,emissiveIntensity:.75,roughness:.46},
  rock:{color:0x263246,metalness:.02,roughness:.95},
  gravel:{color:0x43536b,metalness:.04,roughness:.88}
};
function voxelGroup(describe){
  const pieces=new Map();
  describe((material,x,y,z,w,h,d,radius=0)=>{
    const geometry=radius?new RoundedBoxGeometry(w,h,d,1,radius):new T.BoxGeometry(w,h,d).toNonIndexed();
    geometry.translate(x,y+h/2,z);
    const batch=pieces.get(material)??[];
    batch.push(geometry);pieces.set(material,batch);
  });
  const group=new T.Group();
  for(const [name,parts] of pieces){
    const merged=mergeGeometries(parts);
    for(const part of parts)part.dispose();
    const mesh=new T.Mesh(merged,new T.MeshStandardMaterial(palette[name]));
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}

export function colonyFacility(spec){
  const {type,level,bounds}=spec;
  if(!((type==="research" && level<=2)||(type==="command" && level===1)))return null;
  const [x,y,z]=bounds[1];
  const research=type==="research";
  return voxelGroup((box)=>{
    // Dimensions are fractions of the existing blueprint envelope.
    const b=(mat,a,h,c,w,t,d,r=0)=>box(mat,a*x,h*y,c*z,w*x,t*y,d*z,r);
    b("carbon",0,0,0,2,.10,2,.06);
    b("alloy",0,.10,0,1.91,.07,1.9,.055);
    b("carbon",0,.17,-.1,1.59,.33,1.42,.1);
    b("porcelain",-.18,.48,-.18,1.16,.17,research?.99:1.29,.12);
    b("alloy",-.18,.65,-.27,1.17,.07,research?.83:1.07,.065);
    b("carbon",-.14,.72,-.30,.88,.06,research?.64:.84,.04);
    b("porcelain",.59,.17,.14,.51,.30,1.38,.075);
    b("alloy",.59,.47,.14,.53,.075,1.40,.055);
    b("carbon",-.17,.22,.66,1.25,.22,.20,.025);
    for(let i=0;i<5;i++){
      b("glass",-.67+i*.243,.255,.774,.19,.145,.047);
      b("carbon",-.68+i*.243,.775,-.29,.029,.03,.58);
    }
    for(const a of [-.79,.79])for(const c of [-.77,.76]){
      b("alloy",a,.17,c,.13,.21,.17,.025);
      b("beacon",a,.387,c,.06,.027,.09);
    }
    for(let i=0;i<4;i++)b("carbon",.49+i*.064,.545,.38,.035,.05,.45);
    if(research){
      // The observatory's open support and inset receiver read in silhouette.
      b("alloy",.19,.70,-.50,.07,.24,.16,.028);
      b("alloy",-.32,.70,-.50,.07,.24,.16,.028);
      b("carbon",-.065,.91,-.50,.59,.055,.21,.028);
      b("glass",-.065,.96,-.50,.30,.04,.16,.022);
      b("glass",-.11,.55,.31,.75,.135,.055,.022);
      const panels=level===2?3:1;
      for(let i=0;i<panels;i++){
        const c=-.58+i*.43;
        b("carbon",-.78,.66,c,.17,.13,.31,.023);
        b("glass",-.82,.775,c,.25,.07,.33,.02);
        b("alloy",-.82,.844,c,.019,.015,.33);
      }
      b("glass",.50,.28,.85,.26,.15,.055,.02);
    }else{
      b("carbon",.13,.78,-.41,.45,.075,.43,.035);
      b("alloy",.13,.855,-.41,.37,.07,.35,.035);
      b("beacon",.13,.925,-.41,.13,.075,.12,.025);
      b("carbon",.13,.30,.79,.35,.28,.18,.035);
      b("beacon",.13,.41,.899,.22,.045,.031,.012);
      b("glass",.05,.682,-.055,.32,.055,.37,.024);
    }
  });
}

export function lunarRim(w,d,cell){
  return voxelGroup(box=>{
    // Rock supports hang below the board and never occupy a buildable cell.
    box("rock",w/2,-1.43,d/2,w+.9,1.14,d+.9,.12);
    box("gravel",w/2,-.73,d/2,w+.60,.37,d+.60,.08);
    for(let x=0;x<10;x++){
      const a=(x+.5)*w/10;
      const h=.13+(x*7%5)*.066;
      box("gravel",a,-.41,d+.43,.36+h,h,.28+h);
      box("rock",a,-.59,-.36,.34+h,h+.14,.35+h);
    }
    for(let z=0;z<8;z++){
      const a=(z+.5)*d/8;
      const h=(z*5%7)*.076;
      box("rock",-.59,-.70,a,.65+h,.29+h,.57+h);
      box("gravel",w+.33,-.5,a,.25+h,.17+h,.28+h);
    }
    for(let i=0;i<w/cell;i++){
      box("beacon",(i+.5)*cell,-.32,d+.28,.17,.018,.07);
    }
  });
}
