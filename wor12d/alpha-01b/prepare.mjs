import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "../arch-01/node_modules/esbuild/lib/main.js";
const here=fileURLToPath(new URL(".",import.meta.url)),repo=resolve(here,"../..");
const manifest=JSON.parse(readFileSync(resolve(here,"pins.json")));
for(const [p,sha] of Object.entries(manifest.sourceBlobs)){
 const b=readFileSync(resolve(repo,p));if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("source-pin "+p);
}
const fixture=readFileSync(resolve(repo,"wor12d/lexicon/alpha01/fixture.json"));
if(createHash("sha256").update(fixture).digest("hex")!=="72b853a45ebd1e4ea40293e2edb89d2da2c1886f7ad496db773a7d7ed3c9dabd")throw Error("fixture-hash");
const src=new URL("../arch-01/blender-assets/",import.meta.url),out=new URL("public/blender-assets/",import.meta.url),pin=JSON.parse(readFileSync(new URL("pin.json",src)));
if(pin.sourceCommit!=="719b82887f1c2a581faa058a009ed9262373d149"||pin.assets.length!==6)throw Error("asset-source");
mkdirSync(out,{recursive:true});
for(const a of pin.assets){const b=readFileSync(new URL(a.id+".glb",src));if(b.length!==a.bytes||createHash("sha256").update(b).digest("hex")!==a.sha256||createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==a.gitBlob)throw Error("asset-pin");copyFileSync(new URL(a.id+".glb",src),new URL(a.id+".glb",out));}
if(readdirSync(out).length!==6)throw Error("asset-count");
function replace(s,old,next){if(s.split(old).length!==2)throw Error("adapter-source-match");return s.replace(old,next);}
const host=resolve(here,"engine/host.mjs");
const adapter={name:"native-format502",setup(b){
 b.onResolve({filter:/^node:(sqlite|util|crypto)$/},()=>({path:host}));
 b.onLoad({filter:/arch05-revision[\\/]sqlite\.mjs$/},({path})=>{
  let s=readFileSync(path,"utf8");
  s=replace(s,'import {openSync,closeSync,statSync} from "node:fs";','// Explicit Swift file admission precedes evaluation.');
  s=replace(s,'if(mode==="create"){closeSync(openSync(path,"wx",0o600));}\n else {ok(statSync(path).isFile(),"existing-file-required");}','ok(path==="native-owned","native-owned-path");');
  s=replace(s,'checkpointEvery=128,anchor=null','checkpointEvery=128,anchor=null,expectedHead=()=>null');
  s=replace(s,'const v=current();ok(v,"not-initialized");const out=stage','const v=current();ok(v,"not-initialized");ok(v.head.boundary===expectedHead(),"native-head-conflict");const out=stage');
  // Original methods contain no await: run synchronously inside native-owned DB queue.
  const count=(s.match(/async(?=\s*\()/g)||[]).length;if(count!==7)throw Error("async-adapter-count "+count);
  s=s.replace(/async(?=\s*\()/g,"");s=replace(s,"readback:async command=>","readback:command=>");return {contents:s,loader:"js",resolveDir:dirname(path)};
 });
 b.onLoad({filter:/arch05-revision[\\/]contract\.mjs$/},({path})=>{
  let s=readFileSync(path,"utf8");
  s=replace(s,'const trust=Object.freeze(Object.fromEntries(ROLES.map(r=>[r,createPublicKey({key:Buffer.from(PUBLIC_DER[r],"hex"),format:"der",type:"spki"}).export({format:"pem",type:"spki"})])));','const trust=null; // signed revision operations explicitly unavailable in this slice');
  s=replace(s,'export function applyRevision(s,c,now,priorJournalBoundary){','export function applyRevision(s,c,now,priorJournalBoundary){\n throw Error("revision-command-HOLD");');
  return {contents:s,loader:"js",resolveDir:dirname(path)};
 });
}};
await build({entryPoints:[resolve(here,"engine/entry.mjs")],outfile:resolve(here,"public/native-engine.js"),bundle:true,format:"iife",platform:"neutral",target:"es2022",plugins:[adapter],logLevel:"info"});
console.log("ALPHA01B_PINNED_ENGINE "+createHash("sha256").update(readFileSync(resolve(here,"public/native-engine.js"))).digest("hex"));
