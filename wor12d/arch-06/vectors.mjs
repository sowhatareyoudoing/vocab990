import {readFileSync,writeFileSync} from "node:fs";
import {createHash,createPublicKey,verify} from "node:crypto";
import {approvalMessage} from "../learning/revision-manifest.mjs";
import {PUBLIC_DER} from "../arch-01/src/arch05-revision/contract.mjs";
const source=JSON.parse(readFileSync(new URL("../learning/arch05-revision-vectors.json",import.meta.url)));
const rows=[];
for(const v of source.vectors)for(const [role,hex] of Object.entries(v.signatures)){
 const der=Buffer.from(PUBLIC_DER[role],"hex"),msg=Buffer.from(approvalMessage(role,v.manifestDigest,"arch05-evidence-sha256:"+v.evidenceDigest)),sig=Buffer.from(hex,"hex");
 if(!verify(null,msg,createPublicKey({key:der,format:"der",type:"spki"}),sig))throw Error("node-vector");
 rows.push({key:der.subarray(-32).toString("base64"),message:msg.toString("base64"),signature:sig.toString("base64"),sha256:createHash("sha256").update(msg).digest("hex")});
}
if(rows.length!==8)throw Error("count");writeFileSync(process.argv[2],JSON.stringify(rows));console.log("ARCH06 golden Node 8/8");
