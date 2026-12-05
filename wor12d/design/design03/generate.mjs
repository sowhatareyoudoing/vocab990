// DESIGN-03 deterministic source generator; no runtime or deployment side effects.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
function refine(base){
 const s=JSON.parse(JSON.stringify(base));s.version="0.3.0-candidate.1";
 s.status="DESIGN-03 source candidate, not approved or Blender-tested";
 s.palette={...s.palette,gunmetal:"#455566",panel:"#8896A5",lunar0:"#424851",lunar1:"#515863",lunar2:"#616977",road:"#363E49",pad:"#4C5663",mark:"#8F9AA7"};
 const pbr={};for(const k of Object.keys(s.palette))pbr[k]={metallic:["white","titanium","panel","gunmetal"].includes(k)?.55:0,roughness:["white","titanium","panel","gunmetal"].includes(k)?.54:.78,emission:["amber","cyan"].includes(k)?.24:0};
 const details={
 command:[[1,1.25,0.5,1.25,0.75,.25,"panel"],[5.75,1.25,.5,1.25,.75,.25,"panel"],[3,1,.5,2,.25,.25,"gunmetal"],[3,1.75,.5,2,.25,.25,"gunmetal"],[2.75,4,1.25,1,.75,.25,"panel"],[4.25,4,1.25,1,.75,.25,"panel"],[2.5,5.25,1.75,1,.5,.25,"gunmetal"],[4.5,5.25,1.75,1,.5,.25,"gunmetal"],[3,6.75,2.25,2,.25,.25,"panel"]],
 power:[[2.5,2,1.75,.5,2,.25,"gunmetal"],[5,2,1.75,.5,2,.25,"gunmetal"],[1.75,2,3,.25,2,.5,"gunmetal"],[6,2,3,.25,2,.5,"gunmetal"],[2.25,.75,.75,1.5,.5,.25,"panel"],[4.25,.75,.75,1.5,.5,.25,"panel"]],
 research:[[1,.75,.25,1.5,1,.25,"panel"],[3,.75,.25,1.5,1,.25,"panel"],[5,.75,.25,1.5,1,.25,"panel"],[.25,1,.75,.25,1,1,"gunmetal"],[7.5,1,1.5,.25,1,1,"gunmetal"],[1.25,3.25,.75,2.5,.25,.25,"panel"]],
 data:[[.5,2,1.25,.25,1.5,1,"gunmetal"],[.5,2,3.25,.25,1.5,1,"gunmetal"],[.5,2,5.25,.25,1.5,1,"gunmetal"],[3.25,2,1.25,.25,1.5,1,"gunmetal"],[3.25,2,3.25,.25,1.5,1,"gunmetal"],[3.25,2,5.25,.25,1.5,1,"gunmetal"]],
 bio:[[1.75,1.75,.75,.25,.75,.25,"gunmetal"],[3.75,1.75,.75,.5,.75,.25,"gunmetal"],[6,1.75,.75,.25,.75,.25,"gunmetal"],[1.75,2.75,1.25,.25,.75,.25,"panel"],[3.75,2.75,1.25,.5,.75,.25,"panel"],[6,2.75,1.25,.25,.75,.25,"panel"]],
 hangar:[[1.25,1,.25,1.5,1.5,.25,"panel"],[4,1,.25,1.5,1.5,.25,"panel"],[6.5,1,.25,1.5,1.5,.25,"panel"],[9.25,1,.25,1.5,1.5,.25,"panel"],[.25,1.5,2,.25,1,1.5,"gunmetal"],[11.5,1.5,4,.25,1,1.5,"gunmetal"]]
 };
 const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i]+a[i+3],b[i]+b[i+3])>Math.max(a[i],b[i]));
 const touches=(a,b)=>[0,1,2].some(i=>(a[i]+a[i+3]===b[i]||b[i]+b[i+3]===a[i])&&[0,1,2].filter(j=>j!==i).every(j=>Math.min(a[j]+a[j+3],b[j]+b[j+3])>Math.max(a[j],b[j])));
 const accepted={},rejected={};for(const m of s.models){accepted[m.id]=[];rejected[m.id]=[];for(const b of details[m.id]){const reason=m.boxes.some(x=>overlap(x,b))?"intersects":!m.boxes.some(x=>touches(x,b))?"unsupported":null;if(reason)rejected[m.id].push({box:b,reason});else{m.boxes.push(b);accepted[m.id].push(b)}}}
 s.materials=pbr;s.detailReport={accepted,rejected};s.scene={cellMeters:4,terrainStepMeters:1,terrainMarginMeters:4,terrainBottomMeters:-2.5,terrainRule:"flat y=0 throughout logical board; relief only outside; cosmetic surface, never occupancy",camera:{orthographic:true,offset:[1.15,.85,1.25],scaleFactor:1.28},lighting:{key:{color:[1,.91,.79],energy:2600,size:8},fill:{color:[.61,.75,1],energy:1800,size:15},rim:{color:[.74,.85,1],energy:2200,size:9},ambient:[.075,.09,.13]},render:{engine:"CYCLES",samples:32,width:1200,height:900}};
 return s
}
function terrain(s){
 const [w,d]=s.board.map(x=>x*4),m=s.scene.terrainMarginMeters,bot=s.scene.terrainBottomMeters;
 const height=(x,z)=>{if(x>=0&&x<w&&z>=0&&z<d)return 0;const dist=Math.max(-x,x-w+1,-z,z-d+1,0);const hash=((Math.imul(x+71,73856093)^Math.imul(z+97,19349663))>>>0)%7;return dist===1?-.25:Math.max(-1.5,Math.min(.75,(hash-4)*.25+(dist-2)*.25))};
 const inside=(x,z)=>x>=-m&&z>=-m&&x<w+m&&z<d+m;
 const pads=new Set();for(const [id,gx,gz] of s.placements){const b=s.models.find(b=>b.id===id);for(let x=gx*4;x<(gx+b.size[0])*4;x++)for(let z=gz*4;z<(gz+b.size[1])*4;z++)pads.add(x+","+z)}
 const quads=[];function quad(mat,points){quads.push({mat,points})}
 for(let x=-m;x<w+m;x++)for(let z=-m;z<d+m;z++){const y=height(x,z),on=x>=0&&x<w&&z>=0&&z<d;const mat=on?(pads.has(x+","+z)?"pad":(x===10||x===21||z===13||z===14)?"road":"lunar1"):["lunar0","lunar1","lunar2"][((x*17+z*31)%3+3)%3];quad(mat,[[x,y,z],[x,y,z+1],[x+1,y,z+1],[x+1,y,z]]);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=inside(x+dx,z+dz)?height(x+dx,z+dz):bot;if(y<=n)continue;let pts;if(dx===1)pts=[[x+1,n,z],[x+1,y,z],[x+1,y,z+1],[x+1,n,z+1]];if(dx===-1)pts=[[x,n,z+1],[x,y,z+1],[x,y,z],[x,n,z]];if(dz===1)pts=[[x+1,n,z+1],[x+1,y,z+1],[x,y,z+1],[x,n,z+1]];if(dz===-1)pts=[[x,n,z],[x,y,z],[x+1,y,z],[x+1,n,z]];quad("lunar0",pts)}}
 return {quads,w,d,margin:m,topCells:(w+2*m)*(d+2*m),triangles:quads.length*2,closed:false,role:"visual environment only; open underside"}
}
function audit(base,s,t){let checks=0;const assert=(b,m)=>{if(!b)throw Error(m);checks++};const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);assert(same(base.board,s.board),"board");assert(same(base.placements,s.placements),"placements");assert(same(base.baseline,s.baseline),"baseline");for(const m of s.models){const old=base.models.find(x=>x.id===m.id);assert(same(old.size,m.size),"size");assert(same(old.boxes,m.boxes.slice(0,old.boxes.length)),"original geometry retained");const max=(boxes)=>[0,1,2].map(i=>Math.max(...boxes.map(b=>b[i]+b[i+3])));assert(same(max(old.boxes),max(m.boxes)),"outer bounds");assert(m.boxes.length>old.boxes.length,"detail added "+m.id);for(const b of m.boxes.slice(old.boxes.length)){assert(b.slice(0,6).every(n=>Number.isFinite(n)&&n>=0&&n*4===Math.round(n*4)),"voxel");assert(b.slice(3,6).every(n=>n>0)&&b[0]+b[3]<=m.size[0]*4&&b[2]+b[5]<=m.size[1]*4,"inside");assert(s.materials[b[6]]!==undefined,"material")}}
 const tops=t.quads.filter(q=>q.points.every(p=>p[1]===q.points[0][1]));assert(tops.length===t.topCells,"one top per tile");for(const q of tops){const [x,y,z]=q.points[0];if(x>=0&&x<t.w&&z>=0&&z<t.d)assert(y===0,"board flat")}
 for(const q of t.quads){const [a,b,c]=q.points,u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert(n.some(x=>x!==0)&&q.points.flat().every(Number.isFinite),"quad valid");assert(s.materials[q.mat]!==undefined,"terrain material")}
 assert(t.triangles<=10000,"candidate terrain budget");return {checks,models:s.models.map(m=>({id:m.id,before:base.models.find(x=>x.id===m.id).boxes.length,after:m.boxes.length,triangles:m.boxes.length*12,rejected:s.detailReport.rejected[m.id].length})),terrain:{topCells:t.topCells,quads:t.quads.length,triangles:t.triangles},scope:"new source geometry and terrain checks only, not actual Blender or renderer"}
}
const root=path.dirname(fileURLToPath(import.meta.url));
const base=JSON.parse(fs.readFileSync(path.join(root,'../design02/modules.json'),'utf8'));
const spec=refine(base), ground=terrain(spec), report=audit(base,spec,ground);
for(const [name,data] of [['modules.json',spec],['terrain.json',ground],['source-checks.json',report]])fs.writeFileSync(path.join(root,name),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
