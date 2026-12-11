import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

export function terrainTexture(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  ctx.fillStyle="#e4e4e4";
  ctx.fillRect(0,0,64,64);
  for(let i=0;i<88;i++){
    const x=(i*37+Math.floor(i/7)*13)%64;
    const y=(i*19+Math.floor(i/11)*7)%64;
    ctx.fillStyle=i%7===0?"#c1c1c1":i%3===0?"#efefef":"#dadada";
    ctx.fillRect(x,y,1+i%3,1+(i%13===0?1:0));
  }
  ctx.fillStyle="#d3d3d3";
  ctx.fillRect(0,62,64,2);
  ctx.fillRect(62,0,2,64);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

const palette={
  alloy:{color:0xb4bdc6,metalness:.53,roughness:.42},
  porcelain:{color:0xe9dec4,metalness:.21,roughness:.38},
  carbon:{color:0x202c3d,metalness:.33,roughness:.58},
  glass:{color:0x336e88,emissive:0x144861,emissiveIntensity:.57,metalness:.35,roughness:.19},
  beacon:{color:0xffc079,emissive:0xfca34a,emissiveIntensity:.75,roughness:.46},
  rock:{color:0x263246,metalness:.02,roughness:.95},
  gravel:{color:0x43536b,metalness:.04,roughness:.88},
  solar:{color:0x24478d,metalness:.48,roughness:.24},
  foliage:{color:0x407a51,roughness:.88},
  warning:{color:0xb07831,roughness:.62}
};
function voxelGroup(describe){
  const pieces=new Map();
  describe((material,x,y,z,w,h,d,radius=0)=>{
    const bevel=radius && Math.min(w,h,d)>=.35;
    let geometry;
    if(bevel)geometry=new RoundedBoxGeometry(w,h,d,1,radius);
    else{
      const block=new T.BoxGeometry(w,h,d);
      geometry=block.toNonIndexed();
      block.dispose();
    }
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

export function supportsColonyFacility({type}){
  return ["command","research","power","bio","data","hangar"].includes(type);
}

// Every source mesh is authored in the same facility coordinates.
export function motionGeometry(model){
  const parts=model.children.map(mesh=>{
    const geometry=mesh.geometry.clone();
    const count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3);
    const {r,g,b}=mesh.material.color;
    for(let i=0;i<colors.length;i+=3){colors[i]=r;colors[i+1]=g;colors[i+2]=b;}
    geometry.setAttribute("color",new T.BufferAttribute(colors,3));
    return geometry;
  });
  const merged=mergeGeometries(parts);
  for(const geometry of parts)geometry.dispose();
  return merged;
}

export function colonyFacility(spec){
  const {type,level,bounds}=spec;
  if(["power","bio","data","hangar"].includes(type))return fieldFacility(type,level,bounds);
  if(!supportsColonyFacility(spec))return null;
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
      const panels=2*level-1;
      for(let i=0;i<panels;i++){
        const c=-.58+i*(level===3?.30:.43);
        b("carbon",-.78,.66,c,.17,.13,.31,.023);
        b("glass",-.82,.775,c,.25,.07,.33,.02);
        b("alloy",-.82,.844,c,.019,.015,.33);
      }
      if(level===3)b("glass",.58,.56,-.07,.33,.20,.76,.05);
      b("glass",.50,.28,.85,.26,.15,.055,.02);
    }else{
      b("carbon",.13,.78,-.41,.45,.075,.43,.035);
      b("alloy",.13,.855,-.41,.37,.07,.35,.035);
      b("beacon",.13,.925,-.41,.13,.075,.12,.025);
      b("carbon",.13,.30,.79,.35,.28,.18,.035);
      b("beacon",.13,.41,.899,.22,.045,.031,.012);
      b("glass",.05,.682,-.055,.32,.055,.37,.024);
      if(level>=2)b("glass",-.26,.78,.11,.50,.13,.30,.035);
      if(level===3){
        b("alloy",-.65,.58,-.39,.16,.34,.16,.035);
        b("beacon",-.65,.92,-.39,.16,.075,.16,.025);
      }
    }
  });
}

function fieldFacility(type,level,bounds){
  const [x,y,z]=bounds[1];
  return voxelGroup(box=>{
    const b=(mat,a,h,c,w,t,d,r=0)=>box(mat,a*x,h*y,c*z,w*x,t*y,d*z,r);
    b("carbon",0,0,0,2,.13,2,.07);
    b("alloy",0,.13,0,1.9,.07,1.9,.06);
    if(type==="power"){
      // Solar table and open gap around the transformer.
      for(const a of [-.64,.64]){
        b("carbon",a,.20,-.11,.12,.38,1.02);
        b("alloy",a,.56,-.10,.52,.09,1.46,.035);
        for(let i=0;i<5;i++)b("solar",a,.65,-.66+i*.28,.47,.065,.247);
      }
      b("porcelain",0,.20,.10,.42,.39,.86,.045);
      b("carbon",0,.59,-.02,.43,.13,.63,.04);
      b("beacon",0,.72,-.02,.15,.20,.29,.025);
      b("alloy",0,.92,-.02,.22,.08,.37,.025);
      if(level>=2)b("glass",0,.48,.66,.51,.25,.24,.035);
      if(level===3)b("solar",0,.79,-.65,.39,.17,.32,.035);
    }else if(type==="bio"){
      // Terraced growing beds under architectural ribs.
      b("carbon",0,.20,-.07,1.54,.12,1.56);
      for(const a of [-.49,0,.49]){
        b("foliage",a,.32,-.07,.34,.22,1.37,.04);
        for(let i=0;i<4;i++)b("foliage",a+(i%2?.04:-.04),.54,-.58+i*.34,.27,.12,.25,.045);
      }
      for(const c of [-.70,.06,.70]){
        b("porcelain",-.75,.22,c,.09,.62,.09,.023);
        b("porcelain",.75,.22,c,.09,.62,.09,.023);
        b("alloy",0,.82,c,1.59,.07,.10,.035);
      }
      b("glass",0,.88,-.04,1.49,.12,.76,.055);
      if(level>=2)b("glass",0,.73,-.68,1.32,.09,.23,.035);
      if(level===3)b("foliage",0,.61,.56,1.17,.15,.36,.04);
    }else if(type==="data"){
      // Rack modules and exposed cooling fins.
      for(const a of [-.47,.47]){
        b("carbon",a,.20,-.11,.69,.57,1.45,.06);
        b("porcelain",a,.77,-.11,.70,.13,1.49,.055);
        for(let i=0;i<4;i++)b("glass",a-.24+i*.16,.35,.64,.096,.33,.06);
        for(let i=0;i<5;i++)b("alloy",a-.25+i*.12,.90,-.22,.054,.10,.97);
      }
      b("beacon",0,.25,.72,.11,.075,.31);
      if(level>=2)b("glass",0,.61,-.65,.23,.19,.29,.035);
      if(level===3)b("alloy",0,.85,-.45,.28,.13,.49,.025);
    }else{
      // A wide bay, recessed door and marked service apron.
      b("carbon",0,.20,-.31,1.65,.61,1.03,.09);
      b("porcelain",0,.78,-.28,1.73,.20,1.15,.12);
      b("carbon",0,.29,.269,1.23,.42,.054,.02);
      for(let i=0;i<4;i++)b("alloy",0,.33+i*.087,.31,1.18,.036,.075);
      for(const a of [-.75,.75]){
        b("beacon",a,.52,.33,.066,.08,.062);
        b("warning",a,.20,.67,.093,.02,.53);
      }
      b("alloy",0,.98,-.43,.88,.02,.51,.01);
      if(level>=2)b("glass",-.51,.84,.17,.42,.11,.13,.025);
      if(level===3)b("warning",.50,.89,-.24,.52,.08,.51,.025);
    }
  });
}

export function lunarRim(w,d,cell,terrain){
  return voxelGroup(box=>{
    if(terrain){
      for(let z=0;z<terrain.length;z++){
        const row=terrain[z];
        const left=row.findIndex(value=>value!==null);
        const right=row.findLastIndex(value=>value!==null)+1;
        if(left<0)continue;
        const width=(right-left)*cell,cx=(left+right)*cell/2,cz=(z+.5)*cell;
        box("rock",cx,-1.36,cz,width+.65,1.02,cell+.26,.12);
        box("gravel",cx,-.63,cz,width+.35,.31,cell+.13,.08);
        box("rock",left*cell-.35,-.62,cz,.48,.38,.91+(z%4)*.23,.08);
        box("gravel",right*cell+.27,-.53,cz,.36,.25,.84+(z%3)*.4,.08);
      }
      return;
    }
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
