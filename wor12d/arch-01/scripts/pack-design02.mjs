import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
const src=new URL("../design02-assets/",import.meta.url),out=new URL("../public/design02-assets/",import.meta.url);
const pin=JSON.parse(readFileSync(new URL("pin.json",src)));
const assets=pin.assets;if(assets.length!==6||new Set(assets.map(a=>a.id)).size!==6)throw Error("asset-count");
const verified=assets.map(a=>{
 if(!/^(command|power|research|data|bio|hangar)$/.test(a.id))throw Error("asset-id");
 const b=readFileSync(new URL(a.id+".glb",src));
 if(b.length!==a.bytes||createHash("sha256").update(b).digest("hex")!==a.sha256||createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==a.gitBlob||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error("GLB-pin "+a.id);
 return [a.id,b];
});
mkdirSync(out,{recursive:true});for(const [id,b] of verified){writeFileSync(new URL(id+".glb",out),b);console.log("DESIGN02 verified",id,b.length);}
