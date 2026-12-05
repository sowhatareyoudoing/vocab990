import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const manifest=JSON.parse(readFileSync(new URL("../core-loop-pin.json",import.meta.url)));
if(manifest.learn!=="ea705c4587622bc591b5a39dea6d17ccc51fde3e"||manifest.world!=="7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2"||manifest.files.length!==19||new Set(manifest.files.map(f=>f.path)).size!==19)throw Error("core-pin");
for(const {path,sha} of manifest.files){if(!/^wor12d\/(learning|world-01)\/[\w./-]+$/.test(path)||path.includes(".."))throw Error("pin-path");const b=readFileSync(new URL("../../../"+path,import.meta.url));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("core-pin "+path);}
console.log("ARCH03 exact source pins 19/19",manifest.learn,manifest.world);
