import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const pins=[["wor12d/learning/revision-manifest.mjs","51ff670fcfe69ec6611e956ba41a97e0d91f7e87"],["wor12d/lexicon/synthetic-revision-evidence.mjs","8ebe23193d365ecbde7d60d486ed2529b620fae4"],["wor12d/learning/arch05-revision-vectors.json","6f3a08b89f753ad2068ef91dfc16cad51846c978"]];
for(const [p,sha] of pins){const b=readFileSync(new URL("../../../"+p,import.meta.url));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("revision-pin "+p);}
console.log("ARCH05 revision exact pins 3/3");
