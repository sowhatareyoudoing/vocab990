import {readFileSync,copyFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const here=new URL(".",import.meta.url),pin=JSON.parse(readFileSync(new URL("pins.json",here)));
for(const [p,sha] of Object.entries(pin.files)){const b=readFileSync(new URL(p,here));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("D1 source pin "+p);}
execFileSync(process.execPath,["verify-assets.mjs"],{cwd:fileURLToPath(here),stdio:"inherit"});
execFileSync(process.execPath,["prepare.mjs"],{cwd:fileURLToPath(new URL("../alpha-01c/",here)),stdio:"inherit"});
const dest=new URL("public/native-engine.js",here);copyFileSync(new URL("../alpha-01c/public/native-engine.js",here),dest);
const hash=createHash("sha256").update(readFileSync(dest)).digest("hex");if(hash!=="37b0c77ab467bd25be280d9fd14e2aa48152d97cace1eaaed6d2196da7b65d49")throw Error("engine pin");
console.log("D1_ENGINE_PIN "+hash);
