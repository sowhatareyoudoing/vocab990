import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("./app/",import.meta.url));
const mime={".mjs":"application/javascript",".js":"application/javascript",".html":"text/html; charset=utf-8",".css":"text/css",".png":"image/png",".glb":"model/gltf-binary",".webmanifest":"application/manifest+json",".txt":"text/plain",".json":"application/json"};
http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!=="127.0.0.1:18772"||!["GET","HEAD"].includes(req.method))throw Error();
  const url=new URL(req.url,"http://127.0.0.1:18772");
  const name=url.pathname==="/"?"/manual.html":decodeURIComponent(url.pathname);
  if(!/^\/[a-zA-Z0-9/_.-]+$/.test(name)||name.includes(".."))throw Error();
  const file=path.join(root,name),type=mime[path.extname(file)];
  if(!type)throw Error();
  const data=await fs.readFile(file);
  res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; script-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; object-src 'none'; frame-ancestors 'none'"}).end(req.method==="HEAD"?undefined:data);
 }catch{res.writeHead(404).end()}
}).listen(18772,"127.0.0.1");
