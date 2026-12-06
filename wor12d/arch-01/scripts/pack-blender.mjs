import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {MODELS} from "../src/integration/domain.mjs";
const src=new URL("../blender-assets/",import.meta.url),out=new URL("../public/blender-assets/",import.meta.url);
const pin=JSON.parse(readFileSync(new URL("pin.json",src))),manifestBytes=readFileSync(new URL("source-manifest.json",src));
const git=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha=b=>createHash("sha256").update(b).digest("hex");
if(pin.sourceCommit!=="719b82887f1c2a581faa058a009ed9262373d149"||pin.sourceManifestBlob!=="9c3a587d195d0e9adc30a20603d631e710d9f79b"||git(manifestBytes)!==pin.sourceManifestBlob)throw Error("manifest-pin");
const m=JSON.parse(manifestBytes),ids=Object.keys(MODELS).sort(),actual=pin.assets.map(a=>a.id).sort();
if(JSON.stringify(ids)!==JSON.stringify(actual)||JSON.stringify(readdirSync(src).filter(x=>x.endsWith(".glb")).sort())!==JSON.stringify(ids.map(id=>id+".glb")))throw Error("asset-set");
const verified=pin.assets.map(a=>{
 const original=m.assets.find(x=>x.id===a.id&&x.role==="development-candidate");
 if(!original||original.gitBlobSha!==a.gitBlob||original.sha256!==a.sha256||original.bytes!==a.bytes||JSON.stringify(original.footprint)!==JSON.stringify(a.footprint)||JSON.stringify(a.footprint)!==JSON.stringify(MODELS[a.id].size)||original.rights!==a.rights||!a.rights.startsWith("HOLD:"))throw Error("asset-manifest "+a.id);
 const b=readFileSync(new URL(a.id+".glb",src));
 if(b.length!==a.bytes||sha(b)!==a.sha256||git(b)!==a.gitBlob||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error("asset-pin "+a.id);
 return [a.id,b];
});
mkdirSync(out,{recursive:true});if(readdirSync(out).some(x=>!ids.map(id=>id+".glb").includes(x)))throw Error("unexpected-output");
for(const [id,b] of verified){writeFileSync(new URL(id+".glb",out),b);console.log("BLENDER_PIN",id,b.length);}
