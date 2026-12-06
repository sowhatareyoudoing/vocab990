import {mkdirSync,copyFileSync,readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
const src=new URL("../arch-01/blender-assets/",import.meta.url),out=new URL("public/blender-assets/",import.meta.url);
const pin=JSON.parse(readFileSync(new URL("pin.json",src)));
if(pin.sourceCommit!=="719b82887f1c2a581faa058a009ed9262373d149"||pin.assets.length!==6)throw Error("asset-source");
mkdirSync(out,{recursive:true});
for(const a of pin.assets){const b=readFileSync(new URL(a.id+".glb",src));if(b.length!==a.bytes||createHash("sha256").update(b).digest("hex")!==a.sha256||createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==a.gitBlob)throw Error("asset-pin");copyFileSync(new URL(a.id+".glb",src),new URL(a.id+".glb",out));}
if(readdirSync(out).length!==6)throw Error("unexpected-assets");
console.log("ARCH06 exact GLBs 6/6");
