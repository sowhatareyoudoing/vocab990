'use strict';
// Isolated settings/bookmark and non-graded observation events. No production keys.
const {assert}=require('../simulator/model-v2.cjs');
const token=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const own=(x,k)=>Object.hasOwn(x,k),plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[null,Object.prototype].includes(Object.getPrototypeOf(x));
const fields=(x,k)=>assert(plain(x)&&Object.keys(x).length===k.length&&k.every(y=>own(x,y)),'supplement fields');
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const bool=x=>typeof x==='boolean';
function exam(x){if(x==='')return true;if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const t=Date.parse(x+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===x}
const valid={goal:x=>integer(x,1,100),target:x=>integer(x,10,990)&&x%10===0,exam,introDone:bool,visuals:bool,examPeriod:x=>[null,1,3,6,12].includes(x),examUnset:bool};
const TYPES=['settings','bookmark','observe'];
function normalize(e){
 assert(plain(e)&&TYPES.includes(e.type)&&token(e.eventId)&&integer(e.at,0,253402300799999),'supplement identity');
 const base=['type','eventId','at'];
 if(e.type==='settings'){
  fields(e,[...base,'patch']);assert(plain(e.patch)&&Object.keys(e.patch).length>0,'settings patch');
  for(const [k,v] of Object.entries(e.patch))assert(own(valid,k)&&valid[k](v),'invalid setting');
 }else if(e.type==='bookmark'){
  fields(e,[...base,'cardId','star']);assert(token(e.cardId)&&bool(e.star),'bookmark');
 }else{
  fields(e,[...base,'sessionId','cardId','kind','correct','hintUsed','revealedBeforeResponse']);
  assert(token(e.sessionId)&&token(e.cardId)&&['exposure','recognition','hinted','delayed_test'].includes(e.kind)&&[true,false,null].includes(e.correct)&&bool(e.hintUsed)&&bool(e.revealedBeforeResponse),'observation');
  if(e.kind==='exposure')assert(e.correct===null,'exposure grade');
  else assert(bool(e.correct),'observed response');
  if(e.kind==='hinted')assert(e.hintUsed||e.revealedBeforeResponse,'hint evidence');
  if(e.kind==='delayed_test')assert(!e.hintUsed&&!e.revealedBeforeResponse,'delayed test integrity');
 }
 return e;
}
const PROFILE='profile-delta';
function apply(e,profile,card,session,claim){
 normalize(e);
 if(e.type==='observe'){
  assert(card&&session&&session.status==='open'&&session.cardIds[session.cursor]===e.cardId&&claim===e.sessionId,'observation ownership/cursor');
  return profile;
 }
 const next=profile?{id:PROFILE,settings:{...profile.settings},bookmarks:{...profile.bookmarks}}:{id:PROFILE,settings:{},bookmarks:{}};
 if(e.type==='settings')Object.assign(next.settings,e.patch);
 else{assert(card&&card.wordId,'bookmark card');next.bookmarks[card.wordId]=e.star}
 return next;
}
function materialize(legacy,profile){
 const settings={...legacy.settings,...(profile?.settings??{})},bookmarks={};
 for(const [id,r] of Object.entries(legacy.r))if(r.star===true)bookmarks[id]=true;
 for(const [id,star] of Object.entries(profile?.bookmarks??{})){if(star)bookmarks[id]=true;else delete bookmarks[id]}
 return {settings,bookmarks};
}
module.exports={TYPES,PROFILE,normalize,apply,materialize};
