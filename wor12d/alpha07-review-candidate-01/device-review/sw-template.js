const table=ASSET_TABLE;
const name=CACHE_NAME;
const digest=async buffer=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),b=>b.toString(16).padStart(2,"0")).join("");
async function checked(response,path) {
  if(!response || !response.ok || response.redirected || await digest(await response.clone().arrayBuffer())!==table[path]) throw Error("asset integrity");
  return response;
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  for(const path of Object.keys(table)) {
    const response=await checked(await fetch(path,{cache:"no-store",redirect:"error"}),path);
    await cache.put(path,response);
  }
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("wor12d-device-") && key!==name) await caches.delete(key);
  await clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(url.origin!==location.origin || event.request.method!=="GET") return;
  const path=url.pathname==="/"?"/manual.html":url.pathname;
  if(!Object.hasOwn(table,path)) return;
  event.respondWith((async()=>{
    if(location.protocol==="https:" && event.request.mode==="navigate"){
      try{
        const auth=await fetch("/__review",{cache:"no-store",redirect:"error"});
        if(auth.status!==204)return new Response("Private access required",{status:403});
      }catch{return new Response("Reconnect to confirm private access",{status:503})}
    }
    const cache=await caches.open(name);
    try {return await checked(await cache.match(path),path)} catch {
      try {const response=await checked(await fetch(path,{cache:"no-store",redirect:"error"}),path);await cache.put(path,response.clone());return response}
      catch {return new Response("Offline asset unavailable",{status:503})}
    }
  })());
});
