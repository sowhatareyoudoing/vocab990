export function makeGLB(id,surface,materials,footprint){
 const bin=[],views=[],accessors=[],mats=[],primitives=[];
 const align=()=>{while(bin.length%4)bin.push(0)};
 const add=(values,component,type,target,min,max)=>{
  align();const offset=bin.length,bytes=component===5126?4:2,b=new ArrayBuffer(values.length*bytes),v=new DataView(b);
  values.forEach((x,i)=>component===5126?v.setFloat32(i*bytes,x,true):v.setUint16(i*bytes,x,true));
  bin.push(...new Uint8Array(b));const bufferView=views.length;
  views.push({buffer:0,byteOffset:offset,byteLength:b.byteLength,target});
  const index=accessors.length;
  accessors.push({bufferView,componentType:component,count:values.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})});
  return index;
 };
 // Quantize only serialized PBR factors, not mesh coordinates; cross-engine deterministic decimal precision.
 const quantize=x=>Math.round(x*1e6)/1e6;
 const linear=c=>quantize(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 for(const [name,[hex,metallicFactor,roughnessFactor,emission]] of Object.entries(materials)){
  const quads=surface.quads.filter(q=>q.mat===name);if(!quads.length)continue;
  const pos=[],norm=[],ind=[];
  for(const q of quads){
   const [a,b,c]=q.points,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n),start=pos.length/3;
   if(!(len>0)||start+3>65535)throw Error('face/index');
   pos.push(...q.points.flat());for(let i=0;i<4;i++)norm.push(...n.map(x=>x/len));ind.push(start,start+1,start+2,start,start+2,start+3);
  }
  const lo=[0,1,2].map(k=>Math.min(...pos.filter((_,i)=>i%3===k))),hi=[0,1,2].map(k=>Math.max(...pos.filter((_,i)=>i%3===k)));
  const base=[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255)),mi=mats.length;
  mats.push({name,pbrMetallicRoughness:{baseColorFactor:[...base,1],metallicFactor,roughnessFactor},emissiveFactor:base.map(c=>quantize(c*emission))});
  primitives.push({attributes:{POSITION:add(pos,5126,'VEC3',34962,lo,hi),NORMAL:add(norm,5126,'VEC3',34962)},indices:add(ind,5123,'SCALAR',34963),material:mi,mode:4});
 }
 align();const doc={asset:{version:'2.0',generator:'WOR12D ALPHA06 research prototype v1'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id,mesh:0,extras:{appearanceId:'std-'+id+'-l1',type:id,level:1,footprint,gridMetres:4,front:'+Z',pivot:'ground-center',candidateOnly:true,visualCandidate:'alpha06-research-l1-v1'}}],meshes:[{name:id,primitives}],materials:mats,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};
 const json=JSON.stringify(doc),jl=Math.ceil(json.length/4)*4;
 const bytes=new Uint8Array(12+8+jl+8+bin.length),dv=new DataView(bytes.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.length,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jl);for(let i=0;i<json.length;i++)bytes[20+i]=json.charCodeAt(i);
 dv.setUint32(20+jl,bin.length,true);dv.setUint32(24+jl,0x004e4942,true);bytes.set(bin,28+jl);return bytes;
}
export function verifyModel(id,boxes,surface,bytes,materials,spec){
 const check=(v,m)=>{if(!v)throw Error(id+': '+m)};
 const st=spec.states.find(s=>s.id==='std-'+id+'-l1'),dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 check(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===bytes.length,'header');
 const jl=dv.getUint32(12,true),doc=JSON.parse(String.fromCharCode(...bytes.slice(20,20+jl))),bo=28+jl;
 check(dv.getUint32(24+jl,true)===0x004e4942&&dv.getUint32(20+jl,true)===bytes.length-bo,'bin');
 let triangles=0,faces=0;
 const read=(idx,i)=>{const a=doc.accessors[idx],v=doc.bufferViews[a.bufferView],offset=bo+v.byteOffset+i*(a.componentType===5126?4:2);return a.componentType===5126?dv.getFloat32(offset,true):dv.getUint16(offset,true)};
 const seen=new Set();
 for(const p of doc.meshes[0].primitives){
  const name=doc.materials[p.material].name,qs=surface.quads.filter(q=>q.mat===name);
  check(qs.length&&!seen.has(name),'primitive');seen.add(name);
  check(doc.accessors[p.indices].count===qs.length*6,'index count');
  for(let i=0;i<qs.length;i++){
   const q=qs[i],ids=[0,1,2,0,2,3],a=q.points[0],b=q.points[1],c=q.points[2],u=b.map((v,k)=>v-a[k]),v=c.map((x,k)=>x-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
   check(len>0,'degenerate');
   for(let j=0;j<6;j++){const index=read(p.indices,i*6+j);check(index===i*4+ids[j],'index');for(let k=0;k<3;k++){check(read(p.attributes.POSITION,index*3+k)===q.points[ids[j]][k],'position');check(Math.abs(read(p.attributes.NORMAL,index*3+k)-n[k]/len)<1e-6,'normal')}}
   faces++;triangles+=2;
  }
 }
 check(faces===surface.quads.length&&triangles===surface.triangles,'surface coverage');
 const lo=[0,1,2].map(i=>Math.min(...boxes.map(b=>b[i]-(i===1?0:st.footprint[i===0?0:1]*2)))),hi=[0,1,2].map(i=>Math.max(...boxes.map(b=>b[i]+b[i+3]-(i===1?0:st.footprint[i===0?0:1]*2))));
 check(JSON.stringify([lo,hi])===JSON.stringify(st.boundsEnvelope),'exact envelope');
 check(triangles<=st.budget.triangles&&seen.size<=st.budget.materialPrimitives&&bytes.length<=st.budget.glbKiB*1024,'budget');
 return {triangles,primitives:seen.size,bytes:bytes.length,rectangles:faces,bounds:[lo,hi]};
}
