// WEB-PREVIEW-AUTH-01: one owner, HTTPS Basic, no client-side credential or cache.
import inventory from "./inventory.json" with {type:"json"};
export const ORIGIN="https://wor12d-preview.yoosj07.workers.dev", BASE="/wor12d-web-preview-02/";
const allowed=new Set(inventory.map(x=>BASE+x)), enc=new TextEncoder();
const headers=()=>new Headers({"Cache-Control":"private, no-store, max-age=0","Vary":"Authorization","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","Cross-Origin-Resource-Policy":"same-origin","X-Frame-Options":"DENY","Strict-Transport-Security":"max-age=31536000"});
function reply(req,status,extra={}){const h=headers();for(const [k,v] of Object.entries(extra))h.set(k,v);return new Response(req.method==="HEAD"?null:status===401?"Authentication required.":status===503?"Unavailable.":status===404?"Not found.":null,{status,headers:h});}
const challenge={"WWW-Authenticate":'Basic realm="WOR12D private trial", charset="UTF-8"'};
const valid=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{43,128}$/.test(s);
async function authenticated(raw,secret){
 if(!raw||raw.length>256)return false;
 const m=/^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(raw);if(!m)return false;
 let decoded;try{decoded=atob(m[1]);if(btoa(decoded)!==m[1])return false;}catch{return false;}
 if(!decoded.startsWith("owner:"))return false;const provided=decoded.slice(6);if(!valid(provided))return false;
 // Standard WebCrypto HMAC verification; no direct comparison of secret strings.
 const algo={name:"HMAC",hash:"SHA-256"},msg=enc.encode("WOR12D private trial auth v1");
 const [a,b]=await Promise.all([crypto.subtle.importKey("raw",enc.encode(provided),algo,false,["sign"]),crypto.subtle.importKey("raw",enc.encode(secret),algo,false,["verify"])]);
 return crypto.subtle.verify("HMAC",b,await crypto.subtle.sign("HMAC",a,msg),msg);
}
export default {async fetch(req,env){
 try{
 const u=new URL(req.url);
 if(u.origin!==ORIGIN)return reply(req,404);
 if(!valid(env.PREVIEW_PASSWORD)||typeof env.ASSETS?.fetch!=="function")return reply(req,503);
 if(!await authenticated(req.headers.get("Authorization"),env.PREVIEW_PASSWORD))return reply(req,401,challenge);
 if(!["GET","HEAD"].includes(req.method))return reply(req,405,{"Allow":"GET, HEAD"});
 if(u.pathname==="/"||u.pathname===BASE.slice(0,-1))return reply(req,302,{"Location":BASE});
 const path=u.pathname===BASE?BASE+"index.html":u.pathname;if(!allowed.has(path))return reply(req,404);
 // Only the exact allowlisted path, no original authorization/cookie/range/conditional headers.
 const asset=await env.ASSETS.fetch(new Request(ORIGIN+path,{method:"GET",redirect:"manual"}));
 if(asset.status!==200)return reply(req,asset.status===404?404:503);
 const out=headers();out.set("Content-Type",asset.headers.get("Content-Type")||"application/octet-stream");
 const len=asset.headers.get("Content-Length");if(len&&/^\d+$/.test(len))out.set("Content-Length",len);
 if(req.method==="HEAD"){await asset.body?.cancel();return new Response(null,{status:200,headers:out});}
 return new Response(asset.body,{status:200,headers:out});
 }catch{return reply(req,503);}
}};
