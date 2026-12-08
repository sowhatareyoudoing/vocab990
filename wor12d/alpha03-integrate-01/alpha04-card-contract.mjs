// Test-only shape contract. No PR67 content, no storage, no runtime export.
import {buildCatalog} from "../core/domain.mjs";
const requireThat=(ok,why)=>{if(!ok)throw Error(why)};
const id=(v,p)=>typeof v==="string"&&new RegExp("^"+p+"_fa04[0-9a-f]{12}$").test(v);
export function validateSyntheticDescriptors(rows){
 requireThat(Array.isArray(rows)&&rows.length>0,"synthetic-list");
 const descriptors=rows.map(r=>{
  requireThat(r&&Object.getPrototypeOf(r)===Object.prototype&&Object.keys(r).sort().join(",")==="cardId,contentRevision,lexemeId,promptKind,senseId","synthetic-shape");
  requireThat(id(r.lexemeId,"lex")&&id(r.senseId,"sen")&&id(r.cardId,"crd"),"synthetic-namespace");
  requireThat(r.contentRevision===1&&["recognition","production"].includes(r.promptKind),"synthetic-revision-kind");
  return Object.freeze({...r});
 });
 // Existing pure domain validator only; no attachment to the fixed learning engine.
 const map=buildCatalog(descriptors);
 return Object.freeze({mode:"SYNTHETIC_CONTRACT_ONLY",active:false,count:map.size,descriptors:Object.freeze(descriptors)});
}
export function exportRuntime(){throw Error("runtime-export-HOLD")}
