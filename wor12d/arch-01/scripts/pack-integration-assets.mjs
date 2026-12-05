import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
const dir=new URL("../integration-assets/",import.meta.url),out=new URL("../public/integration-assets/",import.meta.url);
const source=JSON.parse(readFileSync(new URL("source.json",dir)));
const read=name=>{
  const b=readFileSync(new URL(name,dir));
  const h=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
  if(h!==source.blobs[name])throw Error("source blob mismatch: "+name);
  return JSON.parse(b);
};
const spec=read("modules.json");
if(spec.cellMeters!==4||spec.models.length!==6)throw Error("asset contract mismatch");
mkdirSync(fileURLToPath(out),{recursive:true});
for(const m of spec.models){
  const name=m.id+".gltf",g=read(name);
  if(g.asset.version!=="2.0"||g.buffers?.length!==1||g.images?.length||g.extensionsRequired?.length)throw Error("unsupported glTF: "+name);
  const uri=g.buffers[0].uri, prefix="data:application/octet-stream;base64,";
  if(typeof uri!=="string"||!uri.startsWith(prefix))throw Error("external buffer");
  const b=Buffer.from(uri.slice(prefix.length),"base64");
  if(b.length!==g.buffers[0].byteLength)throw Error("buffer length");
  delete g.buffers[0].uri;
  const raw=Buffer.from(JSON.stringify(g)),pad=(n)=>(4-n%4)%4;
  const json=Buffer.concat([raw,Buffer.alloc(pad(raw.length),32)]),bin=Buffer.concat([b,Buffer.alloc(pad(b.length))]);
  const head=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+json.length+8+bin.length,8);
  jh.writeUInt32LE(json.length,0);jh.writeUInt32LE(0x4e4f534a,4);
  bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);
  const glb=Buffer.concat([head,jh,json,bh,bin]);
  writeFileSync(new URL(m.id+".glb",out),glb);
  console.log(m.id,glb.length,createHash("sha256").update(glb).digest("hex"));
}
