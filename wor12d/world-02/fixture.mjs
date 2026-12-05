import {initial,stageReward,stageCommand,validateSnapshot} from '../world-01/engine.mjs';
import {createIndexed} from './indexed.mjs';
export const hex=n=>n.toString(16).padStart(16,'0');
export const DAY=86400000;
export const reward=(n,card=n,ms=n*DAY,grade='good',revision=1)=>({kind:'recall-accepted',version:1,eventId:'evt_'+hex(n),cardId:'crd_'+hex(card),lexemeId:'lex_'+hex(card),senseId:'sen_'+hex(card),promptKind:'recognition',contentRevision:revision,occurredAtMs:ms,grade,attemptKind:'review'});
export const command=(n,extra)=>({commandId:'cmd_'+hex(n),...extra});
export const starter='bld_0000000000000003';
export function fixture(n){
 const c=createIndexed();let paid=0,zero=0,commands=0,dupes=0,move=false,built=false;
 for(let i=1;i<=n;i++){
  let kind='reward',p=reward(i,Math.floor((i-1)/2)+1,Math.floor((i-1)/2)*DAY+(i%2?0:600000),i%2?'again':'good');
  if(i===31){kind='command';p=command(i,{kind:'build',instanceId:'bld_0000000000000007',typeId:'research',x:0,z:0,turn:0});built=true;}
  else if(i===61){kind='command';p=command(i,{kind:'upgrade',instanceId:'bld_0000000000000007'});}
  else if(i===91){kind='command';p=command(i,{kind:'expand',width:9,depth:7});}
  else if(i%100===0){kind='command';move=!move;p=command(i,{kind:'move',instanceId:starter,x:3,z:move?3:4});}
  else if(i===151){kind='command';p=command(i,{kind:'rotate',instanceId:starter,turn:1});}
  const a=c.apply(kind,p,i-1);if(kind==='command')commands++;else if(a.creditDelta)paid++;else zero++;
  if(i%10===0){const d=c.apply(kind,p,0);if(d.status!=='duplicate'||d.creditDelta!==0)throw Error('duplicate');dupes++;}
 }
 const s=c.snapshot();validateSnapshot(s);return {c,s,counts:{paid,zero,commands,dupes,built}};
}
