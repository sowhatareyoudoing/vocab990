// Private JSCore compatibility boundary. Not exposed to WKWebView.
export function host(op,data={}){
 const r=JSON.parse(globalThis.__alphaNative(JSON.stringify({op,...data})));
 if(!r.ok)throw Error(r.error||"native-host");
 return r.value;
}
export function clone(v){
 if(v===null||["string","boolean","number","undefined"].includes(typeof v))return v;
 if(Array.isArray(v))return v.map(clone);
 if(typeof v!=="object"||![Object.prototype,null].includes(Object.getPrototypeOf(v)))throw Error("unsupported-clone");
 return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x)]));
}
export function isDeepStrictEqual(a,b){
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=="object"||typeof b!=="object"||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
 const ak=Reflect.ownKeys(a),bk=Reflect.ownKeys(b);
 return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&isDeepStrictEqual(a[k],b[k]));
}
export function createHash(name){
 if(name!=="sha256")throw Error("unsupported-hash");
 let data="";
 return {update(v,encoding="utf8"){if(typeof v!=="string"||encoding!=="utf8")throw Error("hash-input");data+=v;return this;},digest(encoding){if(encoding!=="hex")throw Error("hash-output");return host("sha",{text:data});}};
}
export function createPublicKey(){throw Error("revision-signatures-not-supported");}
export function verify(){throw Error("revision-signatures-not-supported");}
export class DatabaseSync{
 constructor(path){if(path!=="native-owned")throw Error("native-path");}
 exec(sql){host("exec",{sql});}
 prepare(sql){
  const all=(...args)=>{const v=host("query",{sql,args});return v.rows.map(r=>Object.fromEntries(v.columns.map((k,i)=>[k,r[i]])));};
  return {get:(...args)=>all(...args)[0],all,run:(...args)=>host("run",{sql,args})};
 }
 close(){} // Swift owns the handle and closes it on every invocation.
}
