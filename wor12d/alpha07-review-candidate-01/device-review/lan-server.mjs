import https from "node:https";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {createHash,timingSafeEqual} from "node:crypto";

const [root,settingsPath]=process.argv.slice(2);
const {ip,password,certificatePath}=JSON.parse(await fs.readFile(settingsPath,"utf8"));
if (!/^192\.168\.\d{1,3}\.\d{1,3}$/.test(ip) || !/^[a-f0-9]{32}$/.test(password)) throw Error("LAN settings");
const host=ip+":18774";
const digest=value=>createHash("sha256").update(value).digest();
const expected=digest("Basic "+Buffer.from("owner:"+password).toString("base64"));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".png":"image/png",".glb":"model/gltf-binary",".json":"application/json",".webmanifest":"application/manifest+json",".txt":"text/plain"};
const local=req=>req.socket.remoteAddress?.split(".").slice(0,3).join(".")===ip.split(".").slice(0,3).join(".");
https.createServer({
  key:await fs.readFile(path.join(root,"tls/server.key")),
  cert:await fs.readFile(path.join(root,"tls/server.pem")),
  minVersion:"TLSv1.2"
},async(req,res)=>{
  res.setHeader("Cache-Control","private, no-store");
  if(!local(req) || req.headers.host!==host || !["GET","HEAD"].includes(req.method)){res.writeHead(403).end();return}
  if(!timingSafeEqual(digest(req.headers.authorization??""),expected)){
    res.writeHead(401,{"WWW-Authenticate":'Basic realm="WOR12D private Wi-Fi", charset="UTF-8"'}).end();
    return;
  }
  const url=new URL(req.url,"https://"+host);
  if(url.pathname==="/__review"){res.writeHead(204,{"X-Review-Profile":"alpha07-pr80-internal-trial-v1"}).end();return}
  try {
    const name=url.pathname==="/"?"/manual.html":url.pathname;
    const type=mime[path.extname(name)];
    if(!type || !/^\/[\w./-]+$/.test(name) || name.includes("..")) throw Error("path");
    const bytes=await fs.readFile(path.join(root,"app",name));
    res.writeHead(200,{"Content-Type":type,"X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'self'; script-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"});
    res.end(req.method==="HEAD"?undefined:bytes);
  }catch{res.writeHead(404).end()}
}).listen(18774,ip);

// Only the public trust profile is available on HTTP, through its random path.
http.createServer(async(req,res)=>{
  if(!local(req) || req.headers.host!==ip+":18775" || req.method!=="GET" || req.url!==certificatePath){res.writeHead(404).end();return}
  res.writeHead(200,{"Content-Type":"application/x-apple-aspen-config","Cache-Control":"no-store"});
  res.end(await fs.readFile(path.join(root,"tls/WOR12D-Review.mobileconfig")));
}).listen(18775,ip);
