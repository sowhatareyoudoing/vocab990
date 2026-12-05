// Test-only actual browser WebCrypto parity. No browser revision activation.
import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {chromium,webkit} from "playwright";
import {PUBLIC_DER,evidenceLabel} from "../src/arch04-revision/contract.mjs";
import {approvalMessage,hash,sha256,ROLES} from "../../learning/revision-manifest.mjs";
import {harness,change} from "./fixtures/arch04-revision-harness.mjs";

const h=harness();
h.doIt("start");
const c=h.revision([change(h.s.cards[0],{card:{contentRevision:2},content:{displayNote:"synthetic 한글 🌐"}})]);
const vectors=ROLES.map((role,i)=>({
 role,key:PUBLIC_DER[role],wrongKey:PUBLIC_DER[ROLES[(i+1)%ROLES.length]],
 message:approvalMessage(role,hash(c.manifest),evidenceLabel(c.evidenceBytes)),
 wrongRoleMessage:approvalMessage(ROLES[(i+1)%ROLES.length],hash(c.manifest),evidenceLabel(c.evidenceBytes)),
 wrongEvidenceMessage:approvalMessage(role,hash(c.manifest),evidenceLabel(c.evidenceBytes+" ")),
 signature:c.approvals[i].signature
}));
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" secure-context actual four-role Ed25519 and SHA-256 byte parity",{timeout:60000},async()=>{
 const server=createServer((req,res)=>{res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});res.end("<!doctype html><title>WOR12D synthetic crypto parity</title>");});
 let b;
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  b=await engine.launch();
  const p=await b.newPage();await p.goto("http://127.0.0.1:"+server.address().port);
  const result=await p.evaluate(async({vectors,bytes})=>{
   if(!isSecureContext||!crypto.subtle)throw Error("secure WebCrypto required");
   const hex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
   const enc=s=>new TextEncoder().encode(s);
   const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc(s))),x=>x.toString(16).padStart(2,"0")).join("");
   const key=s=>crypto.subtle.importKey("spki",hex(s),{name:"Ed25519"},false,["verify"]);
   const checks=[];
   for(const v of vectors){
    const k=await key(v.key),wrong=await key(v.wrongKey),sig=hex(v.signature),mutated=sig.slice();mutated[0]^=1;
    const verify=(key,signature,message)=>crypto.subtle.verify("Ed25519",key,signature,enc(message));
    checks.push({role:v.role,valid:await verify(k,sig,v.message),wrongKey:await verify(wrong,sig,v.message),wrongRole:await verify(k,sig,v.wrongRoleMessage),wrongEvidence:await verify(k,sig,v.wrongEvidenceMessage),mutatedSignature:await verify(k,mutated,v.message)});
   }
   return {secure:isSecureContext,digest:await digest(bytes),mutatedDigest:await digest(bytes+" "),checks};
  },{vectors,bytes:c.evidenceBytes});
  assert.deepEqual(result,{secure:true,digest:sha256(c.evidenceBytes),mutatedDigest:sha256(c.evidenceBytes+" "),checks:ROLES.map(role=>({role,valid:true,wrongKey:false,wrongRole:false,wrongEvidence:false,mutatedSignature:false}))});
  assert.notEqual(result.digest,result.mutatedDigest);
 }finally{try{if(b)await b.close();}finally{if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}}
});
