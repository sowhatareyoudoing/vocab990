import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const root=new URL("../../learning/",import.meta.url);
const p=JSON.parse(readFileSync(new URL("integration-pin.json",root)));
if(p.sourceCommit!=="2cd6adec34af9036f5312ffe7f6365bcfeafebca"||Object.keys(p.blobs).length!==7)throw Error("pin");
for(const [path,sha] of Object.entries(p.blobs)){const b=readFileSync(new URL(path,root));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("learn-pin "+path);}
console.log("LEARN source pin verified: 7/7",p.sourceCommit);
