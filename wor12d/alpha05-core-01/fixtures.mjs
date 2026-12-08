import {createSyntheticAlpha05Core} from "../arch-01/src/core-loop/transaction.mjs";
const id=(p,i)=>p+"_fa0500000001"+i.toString(16).padStart(4,"0");
const rows=[
 [1,1,1,"recognition","nuv · shape","합성 A: 모양"],
 [1,2,2,"recognition","nuv · motion","합성 B: 움직임"],
 [1,1,3,"production","합성 A: 모양","nuv"],
 [2,3,4,"recognition","tevik · signal","합성 C: 신호"],
 [3,4,5,"recognition","plim · light","합성 D: 빛"],
 [4,5,6,"recognition","vask · direction","합성 E: 방향"],
 [5,6,7,"recognition","dren · color","합성 F: 색"],
 [6,7,8,"recognition","mekt · sound","합성 G: 소리"],
 [7,8,9,"recognition","juf · distance","합성 H: 거리"],
 [8,9,10,"recognition","klem · texture","합성 I: 질감"]
];
export const FIXTURES=Object.freeze(rows.map(([l,s,c,promptKind,prompt,answer])=>Object.freeze({lexemeId:id("lex",l),senseId:id("sen",s),cardId:id("crd",c),promptKind,contentRevision:1,prompt,answer,status:"SYNTHETIC_TEST"})));
export const core=createSyntheticAlpha05Core(FIXTURES);
export const FIXTURE=core.initial().pin.catalog;
export function checkIntent(i){
 const keys={start:["kind"],end:["kind"],cancel:["kind"],expose:["kind","cardId"],prepare:["kind","cardId","unaided"],grade:["kind","cardId","grade"],build:["kind"],upgrade:["kind","instanceId"]};
 if(!i||Object.getPrototypeOf(i)!==Object.prototype||!Object.hasOwn(keys,i.kind)||Reflect.ownKeys(i).length!==keys[i.kind].length||!keys[i.kind].every(k=>Object.hasOwn(i,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(i,k),"value")&&Object.getOwnPropertyDescriptor(i,k).enumerable))throw Error("intent-shape");
 if(Object.hasOwn(i,"cardId")&&!FIXTURES.some(c=>c.cardId===i.cardId))throw Error("card-id");
 if(i.kind==="prepare"&&typeof i.unaided!=="boolean")throw Error("unaided");
 if(i.kind==="grade"&&!["again","good"].includes(i.grade))throw Error("grade");
}

