import {initial,stage,plan} from "../../src/core-loop/transaction.mjs";
export const T=Date.parse("2026-12-05T00:00:00+09:00"),DAY=86400000;
export function harness(at=T){
 let s=initial(),i=0,now=at;
 const id=p=>p+"_"+((++i)+(p==="bld"?100000:0)).toString(16).padStart(16,"0");
 const make=(kind,fields={})=>({id:id("cmd"),kind,...fields});
 const commit=(c,expected=s.revision)=>{const r=stage(s,c,expected,now);s=r.snapshot;return r;};
 const doIt=(kind,fields)=>commit(make(kind,fields));
 const next=()=>plan(s,now).next;
 const prep=(cardId=next(),unaided=true)=>{if(!s.exposed.includes(cardId))doIt("expose",{cardId});doIt("prepare",{cardId,unaided});};
 const recall=(grade="good")=>make("recall",{attemptId:s.pending.id,event:{eventId:id("evt"),cardId:s.pending.cardId,contentRevision:1,occurredAtMs:now,grade}});
 const world=payload=>{const c=make("world",{expectedWorldRevision:s.world.revision,payload});c.payload={commandId:c.id,...payload};return c;};
 return {get s(){return s;},get now(){return now;},set now(v){now=v;},id,make,commit,doIt,next,prep,recall,world,start:()=>doIt("start"),end:()=>doIt("end"),learn:(grade="good")=>{prep();return commit(recall(grade));}};
}
