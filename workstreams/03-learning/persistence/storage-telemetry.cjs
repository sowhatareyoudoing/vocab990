'use strict';
// Non-authoritative storage diagnostics. Never wraps an IndexedDB operation.
async function probe(storage,method,validate,timeoutMs){
 let timer;
 try{
  const fn=storage?.[method];
  if(typeof fn!=='function')return {status:'UNSUPPORTED'};
  const outcome=await Promise.race([
   Promise.resolve().then(()=>fn.call(storage)).then(value=>({value})),
   new Promise(resolve=>{timer=setTimeout(()=>resolve({timeout:true}),timeoutMs)})
  ]);
  if(outcome.timeout)return {status:'TIMEOUT'};
  if(!validate(outcome.value))return {status:'INVALID_RESULT'};
  return {status:'MEASURED',value:method==='estimate'?{usage:outcome.value.usage,quota:outcome.value.quota}:outcome.value};
 }catch(e){return {status:'REJECTED',errorName:String(e?.name??'Error').slice(0,100),errorMessage:String(e?.message??e).slice(0,1000)}}
 finally{clearTimeout(timer)}
}
async function collect(getStorage,timeoutMs=10000){
 if(typeof getStorage!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('diagnostic options');
 let storage;
 try{storage=getStorage()}catch(e){
  const error={status:'REJECTED',errorName:String(e?.name??'Error').slice(0,100),errorMessage:String(e?.message??e).slice(0,1000)};
  return {status:'INCOMPLETE',estimate:error,persisted:error,persist:error};
 }
 const estimate=await probe(storage,'estimate',x=>x!==null&&typeof x==='object'&&Number.isFinite(x.usage)&&x.usage>=0&&Number.isFinite(x.quota)&&x.quota>=0,timeoutMs);
 const persisted=await probe(storage,'persisted',x=>typeof x==='boolean',timeoutMs);
 const persist=await probe(storage,'persist',x=>typeof x==='boolean',timeoutMs);
 return {status:[estimate,persisted,persist].every(x=>x.status==='MEASURED')?'COMPLETE':'INCOMPLETE',estimate,persisted,persist};
}
module.exports={collect};
