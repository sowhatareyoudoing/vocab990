import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const pins=JSON.parse(readFileSync(new URL("pins.json",import.meta.url)));
for(const [p,h] of Object.entries(pins.files)){const b=readFileSync(new URL("../../"+p,import.meta.url));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==h)throw Error("pin mismatch "+p);}
console.log("PWA_ENGINE_PINS_PASS",Object.keys(pins.files).length);
