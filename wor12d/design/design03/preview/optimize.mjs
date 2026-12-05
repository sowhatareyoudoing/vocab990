export function optimizeTerrain(input) {
 const isTop=q=>q.points.every(p=>p[1]===q.points[0][1]);
 const sides=input.quads.filter(q=>!isTop(q));
 const tiles=new Map();
 for(const q of input.quads.filter(isTop)){
  const [x,y,z]=q.points[0]; const key=x+','+z;
  if(!Number.isInteger(x)||!Number.isInteger(z)||!Number.isInteger(y*4)||tiles.has(key)||JSON.stringify(q.points)!==JSON.stringify([[x,y,z],[x,y,z+1],[x+1,y,z+1],[x+1,y,z]]))throw Error('invalid source top '+key);
  tiles.set(key,{x,y,z,mat:q.mat});
 }
 const used=new Set(),tops=[];
 const same=(x,z,t)=>{const k=x+','+z,q=tiles.get(k);return q&&!used.has(k)&&q.y===t.y&&q.mat===t.mat};
 const ordered=[...tiles.values()].sort((a,b)=>a.z-b.z||a.x-b.x);
 for(const t of ordered){
  if(used.has(t.x+','+t.z))continue;
  let w=1,d=1;while(same(t.x+w,t.z,t))w++;
  rows:while(true){for(let x=t.x;x<t.x+w;x++)if(!same(x,t.z+d,t))break rows;d++}
  for(let x=t.x;x<t.x+w;x++)for(let z=t.z;z<t.z+d;z++)used.add(x+','+z);
  tops.push({mat:t.mat,points:[[t.x,t.y,t.z],[t.x,t.y,t.z+d],[t.x+w,t.y,t.z+d],[t.x+w,t.y,t.z]]});
 }
 const quads=[...tops,...sides];
 return {...input,quads,triangles:2*quads.length,sourceTriangles:input.triangles,optimizedTopQuads:tops.length,role:'decorative terrain preview; top rectangle merge only; no collision, open underside'};
}
export function auditTerrain(input,output){
 let checks=0;const assert=(v,m)=>{if(!v)throw Error(m);checks++};
 const isTop=q=>q.points.every(p=>p[1]===q.points[0][1]);
 const raster=quads=>{const map=new Map();for(const q of quads.filter(isTop)){const [a,b,c,d]=q.points;const [x,y,z]=a,w=c[0]-x,h=c[2]-z;
 assert([x,z,w,h].every(Number.isInteger)&&Number.isInteger(y*4)&&w>0&&h>0,'top rectangle');
 assert(JSON.stringify(q.points)===JSON.stringify([[x,y,z],[x,y,z+h],[x+w,y,z+h],[x+w,y,z]]),'top winding');
 for(let xx=x;xx<x+w;xx++)for(let zz=z;zz<z+h;zz++){const k=xx+','+zz;assert(!map.has(k),'duplicate coverage '+k);map.set(k,y+':'+q.mat);}
 }return map};
 const a=raster(input.quads),b=raster(output.quads);assert(a.size===input.topCells&&b.size===a.size,'coverage size');
 for(const [k,v] of a)assert(b.get(k)===v,'height/material '+k);
 assert(JSON.stringify(input.quads.filter(q=>!isTop(q)))===JSON.stringify(output.quads.filter(q=>!isTop(q))),'all side quads identical');
 assert(output.triangles===2*output.quads.length&&output.triangles<input.triangles,'triangle reduction');
 return {checks,sourceTriangles:input.triangles,optimizedTriangles:output.triangles,sourceTopQuads:input.topCells,optimizedTopQuads:output.optimizedTopQuads,sideQuads:input.quads.filter(q=>!isTop(q)).length,coverage:a.size,scope:'exact top coverage/material/height/winding, unchanged side quads; no watertightness or GPU perf claim'};
}
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const input=JSON.parse(fs.readFileSync(path.join(here,'../terrain.json'),'utf8'));
 const output=optimizeTerrain(input),report=auditTerrain(input,output);
 fs.mkdirSync(path.join(here,'out'),{recursive:true});
 fs.writeFileSync(path.join(here,'out/terrain.json'),JSON.stringify(output));
 fs.writeFileSync(path.join(here,'out/terrain-checks.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}
