import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const p=JSON.parse(readFileSync(new URL("pins.json",import.meta.url)));for(const [n,h] of Object.entries(p.files)){const b=readFileSync(new URL(n,import.meta.url));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==h)throw Error("UI pin "+n);}
console.log("PWA_INTEGRATED_UI_PINS_PASS",Object.keys(p.files).length);
