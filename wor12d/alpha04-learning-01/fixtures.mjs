import {validateSyntheticDescriptors} from "../alpha03-integrate-01/alpha04-card-contract.mjs";
import {createSyntheticCore} from "../arch-01/src/core-loop/transaction.mjs";
const id=(p,i)=>p+"_fa0400000001"+i.toString(16).padStart(4,"0");
const rows=[
 [1,1,1,"recognition","zorb · sense A (shape)","합성 A: 모양"],
 [1,2,2,"recognition","zorb · sense B (motion)","합성 B: 움직임"],
 [1,1,3,"production","합성 A: 모양","zorb"],
 [2,3,4,"recognition","velp · sense C (signal)","합성 C: 신호"]
];
export const FIXTURES=Object.freeze(rows.map(([l,s,c,promptKind,prompt,answer])=>Object.freeze({lexemeId:id("lex",l),senseId:id("sen",s),cardId:id("crd",c),promptKind,contentRevision:1,prompt,answer,status:"SYNTHETIC_TEST"})));
const descriptors=FIXTURES.map(({prompt,answer,status,...c})=>c);
export const contract=validateSyntheticDescriptors(descriptors);
export const core=createSyntheticCore(contract.descriptors);
export const FIXTURE=core.initial().pin.catalog;
export function checkIntent(i){
 const keys={start:["kind"],end:["kind"],cancel:["kind"],expose:["kind","cardId"],prepare:["kind","cardId","unaided"],grade:["kind","cardId","grade"]};
 if(!i||Object.getPrototypeOf(i)!==Object.prototype||!Object.hasOwn(keys,i.kind)||Reflect.ownKeys(i).length!==keys[i.kind].length||!keys[i.kind].every(k=>Object.hasOwn(i,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(i,k),"value")&&Object.getOwnPropertyDescriptor(i,k).enumerable))throw Error("intent-shape");
 if(Object.hasOwn(i,"cardId")&&!FIXTURES.some(c=>c.cardId===i.cardId))throw Error("card-id");
 if(i.kind==="prepare"&&typeof i.unaided!=="boolean")throw Error("unaided");
 if(i.kind==="grade"&&!["again","good"].includes(i.grade))throw Error("grade");
}
