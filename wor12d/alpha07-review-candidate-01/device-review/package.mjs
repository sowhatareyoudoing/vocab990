import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
const source=path.dirname(fileURLToPath(import.meta.url)), out=path.resolve(source,"../device-dist");
const sha=data=>createHash("sha256").update(data).digest("hex");
const v3=await fs.readFile(process.argv[2]);
if(sha(v3)!=="daa4cb23bcb2d3fcd965e704aa29cc04df022b153b3ddfae709bcf606bf5af2e")throw Error("V3 pin");
await fs.writeFile(path.join(out,"models/candidate-research-l1-v3.glb"),v3);
for(const file of ["icon-180.png","icon-192.png","icon-512.png","install.mjs","device.css"])await fs.copyFile(path.join(source,file),path.join(out,file));
await fs.copyFile(path.resolve(source,"../THIRD-PARTY-NOTICES.txt"),path.join(out,"THIRD-PARTY-NOTICES.txt"));
await fs.writeFile(path.join(out,"manifest.webmanifest"),JSON.stringify({id:"/manual.html",name:"WOR12D 내부 검토",short_name:"WOR12D",lang:"ko",start_url:"/manual.html",scope:"/",display:"standalone",background_color:"#080d16",theme_color:"#080d16",icons:[192,512].map(n=>({src:"/icon-"+n+".png",sizes:n+"x"+n,type:"image/png"}))}));
const file=path.join(out,"manual.html");
const html=(await fs.readFile(file,"utf8")).replace("</head>",'<link rel="stylesheet" href="/device.css"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><meta name="theme-color" content="#080d16"></head>').replace("</header>",'</header><progress id="learned" aria-label="학습 어휘" max="24" value="0"></progress>').replace("</main>",'<p id="offline-status" role="status">오프라인 파일 준비 중</p></main>').replace("</body>",'<script type="module" src="/install.mjs"></script></body>');
await fs.writeFile(file,html);
const table={};
for(const name of (await fs.readdir(out,{recursive:true})).sort()){
 const dest=path.join(out,name);if(name!=="sw.js" && (await fs.stat(dest)).isFile())table["/"+name.replaceAll("\\","/")]=sha(await fs.readFile(dest));
}
const template=await fs.readFile(path.join(source,"sw-template.js"),"utf8");
await fs.writeFile(path.join(out,"sw.js"),template.replace("ASSET_TABLE",JSON.stringify(table)).replace("CACHE_NAME",JSON.stringify("wor12d-device-"+sha(JSON.stringify(table)+template))));
