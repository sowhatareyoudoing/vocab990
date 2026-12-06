// Deterministic orthogonal solid union. Last volume owns material; only occupied-to-air faces.
export function solid(boxes,unit,origin=[0,0,0]){
 const cells=new Map(),key=(x,y,z)=>[x,y,z].join(','),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(const box of boxes){const v=box.slice(0,6).map(n=>n/unit);if(!v.every(Number.isInteger)||!v.slice(3).every(n=>n>0))throw Error('off grid');for(let x=v[0];x<v[0]+v[3];x++)for(let y=v[1];y<v[1]+v[4];y++)for(let z=v[2];z<v[2]+v[5];z++)cells.set(key(x,y,z),box[6]);}
 const planes=new Map();let unitFaces=0;
 for(const [k,mat] of cells){const p=k.split(',').map(Number);for(const n of dirs){if(cells.has(key(...p.map((x,i)=>x+n[i]))))continue;const a=n.findIndex(x=>x),u=(a+1)%3,v=(a+2)%3,plane=p[a]+(n[a]>0?1:0),id=[a,n[a],plane,mat].join('|');if(!planes.has(id))planes.set(id,new Set());planes.get(id).add(p[u]+','+p[v]);unitFaces++;}}
 const quads=[];let covered=0;
 for(const [id,mask] of planes){const [aa,ss,pp,mat]=id.split('|'),a=+aa,sign=+ss,plane=+pp,u=(a+1)%3,v=(a+2)%3;
 for(const k of [...mask]){if(!mask.has(k))continue;const [x,y]=k.split(',').map(Number);let w=1,d=1;while(mask.has((x+w)+','+y))w++;rows:while(true){for(let i=0;i<w;i++)if(!mask.has((x+i)+','+(y+d)))break rows;d++}
 for(let i=0;i<w;i++)for(let j=0;j<d;j++){if(!mask.delete((x+i)+','+(y+j)))throw Error('duplicate face');covered++}
 const point=(i,j)=>{let p=[0,0,0];p[a]=plane;p[u]=i;p[v]=j;return p.map((n,i)=>n*unit-origin[i])};
 const points=[point(x,y),point(x+w,y),point(x+w,y+d),point(x,y+d)];if(sign<0)points.reverse();quads.push({mat,points});
 }}
 if(covered!==unitFaces)throw Error('surface coverage mismatch');return {quads,unitFaces,cells:cells.size,triangles:quads.length*2,unit};
}
export function seamAudit(boxes){
 let pairs=0,area=0;const examples=[];
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];for(let axis=0;axis<3;axis++){const uv=[0,1,2].filter(n=>n!==axis);const overlap=uv.map(n=>Math.max(0,Math.min(a[n]+a[n+3],b[n]+b[n+3])-Math.max(a[n],b[n])));if(overlap.some(x=>!x))continue;for(const face of [0,1])if(a[axis]+face*a[axis+3]===b[axis]+face*b[axis+3]){pairs++;const ar=overlap[0]*overlap[1];area+=ar;if(examples.length<8)examples.push({i,j,axis,face,area:ar,materials:[a[6],b[6]]})}}}
 return {sameFacingCoplanarPairs:pairs,summedPairArea:area,examples,scope:'geometry risk only; not proof of visible Blender seam cause'};
}
export function ground(){
 const boxes=[],h=(x,z,cx,cz,s)=>Math.exp(-((x-cx)**2+(z-cz)**2)/s);
 for(let ix=-12;ix<44;ix++)for(let iz=-12;iz<44;iz++){const x=ix*.5,z=iz*.5,board=ix>=0&&ix<32&&iz>=0&&iz<32;
 const edge=Math.max(-x,x-15.5,-z,z-15.5,0);const boundary=5.1+1.1*Math.sin(z*.45)+.6*Math.cos(x*.7+z*.2);if(!board&&edge>boundary)continue;
 let y=0;if(!board){const relief=1.8*h(x,z,-3,10,18)+1.4*h(x,z,18,2,12)-1.6*h(x,z,18,15,9)-.9*h(x,z,5,-3,12)+.28*Math.sin(x*.9+z*.55)+.17*Math.cos(z*1.5-x*.4);
 y=Math.round((relief-.35)*2)/2;y=Math.max(-1.5,Math.min(1.5,y));if(edge<=.5)y=Math.min(0,y);}
 const mat=board?"pad":y>=.5?"rockLight":y<=-.5?"rockDark":"rock";boxes.push([x,-2,z,.5,y+2,.5,mat]);}
 return boxes;
}
export function checkSurface(mesh,boxes,origin){
 // Independent unit-face oracle: every emitted unit square must face empty volume.
 const u=mesh.unit,occupied=new Map(),key=p=>p.join(',');
 for(const b of boxes){const q=b.slice(0,6).map(x=>Math.round(x/u));for(let x=q[0];x<q[0]+q[3];x++)for(let y=q[1];y<q[1]+q[4];y++)for(let z=q[2];z<q[2]+q[5];z++)occupied.set(key([x,y,z]),b[6]);}
 const seen=new Set();let checks=0;
 for(const q of mesh.quads){const p=q.points.map(p=>p.map((x,i)=>Math.round((x+origin[i])/u))),a=p[0],v=p[1].map((x,i)=>x-a[i]),w=p[2].map((x,i)=>x-a[i]),n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]],axis=n.findIndex(x=>x),sgn=Math.sign(n[axis]),uv=[0,1,2].filter(i=>i!==axis);
 if(axis<0||n.filter(Boolean).length!==1||!p.every(x=>x[axis]===a[axis]))throw Error('bad face');
 const low=uv.map(i=>Math.min(...p.map(q=>q[i]))),high=uv.map(i=>Math.max(...p.map(q=>q[i])));
 for(let x=low[0];x<high[0];x++)for(let y=low[1];y<high[1];y++){const inside=[0,0,0];inside[axis]=a[axis]-(sgn>0?1:0);inside[uv[0]]=x;inside[uv[1]]=y;const outside=[...inside];outside[axis]+=sgn;const face=key(inside)+':'+axis+':'+sgn;if(occupied.get(key(inside))!==q.mat||occupied.has(key(outside))||seen.has(face))throw Error('face invalid '+face);seen.add(face);checks++;}
 }
 let expected=0;for(const k of occupied.keys()){const p=k.split(',').map(Number);for(let i=0;i<3;i++)for(const s of [-1,1]){const q=[...p];q[i]+=s;if(!occupied.has(key(q)))expected++;}}
 if(expected!==seen.size||expected!==mesh.unitFaces)throw Error('missing face');return checks;
}
