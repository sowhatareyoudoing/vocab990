// Bind only to an independent Cloudflare Access application. No public fallback.
function bytes(segment) {
  const base64=segment.replaceAll("-","+").replaceAll("_","/");
  return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
}
const decode=segment=>JSON.parse(new TextDecoder().decode(bytes(segment)));
export async function authorize(request,env){
  const url=new URL(request.url);
  if(url.protocol!=="https:" || url.origin!==env.REVIEW_ORIGIN || !env.ACCESS_AUD ||
     !env.REVIEW_EMAIL || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER)) return false;
  const token=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!token || token.length>16384)return false;
  const parts=token.split(".");
  if(parts.length!==3)return false;
  const [header,payload,signature]=parts;
  const {kid,alg}=decode(header);
  if(alg!=="RS256" || !kid)return false;
  const keys=JSON.parse(env.ACCESS_JWKS).keys;
  const jwk=keys.find(k=>k.kid===kid && k.kty==="RSA");
  if(!jwk)return false;
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,bytes(signature),new TextEncoder().encode(header+"."+payload)))return false;
  const claims=decode(payload),now=Math.floor(Date.now()/1000);
  return claims.iss===env.ACCESS_ISSUER && Array.isArray(claims.aud) && claims.aud.includes(env.ACCESS_AUD) &&
    claims.email===env.REVIEW_EMAIL && Number.isSafeInteger(claims.exp) && claims.exp>now &&
    Number.isSafeInteger(claims.iat) && claims.iat<=now && (claims.nbf===undefined || (Number.isSafeInteger(claims.nbf)&&claims.nbf<=now));
}
export default {
 async fetch(request,env){
  const denied=new Response("Private review unavailable",{status:403,headers:{"Cache-Control":"no-store"}});
  try{
    if(!["GET","HEAD"].includes(request.method) || !await authorize(request,env))return denied;
    if(env.REVIEW_APPROVED!=="yes")return denied;
    const url=new URL(request.url);
    if(url.pathname==="/__review")return new Response(null,{status:204,headers:{"X-Review-Profile":"alpha07-pr80-internal-trial-v1","Cache-Control":"no-store"}});
    if(url.pathname==="/")url.pathname="/manual.html";
    const response=await env.ASSETS.fetch(new Request(url,{method:request.method}));
    const headers=new Headers(response.headers);
    headers.set("Cache-Control","private, no-store");
    headers.set("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    headers.set("X-Content-Type-Options","nosniff");
    headers.set("Referrer-Policy","no-referrer");
    return new Response(response.body,{status:response.status,headers});
  }catch{return denied}
 }
};
