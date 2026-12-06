import {harness} from '../arch-01/tests/fixtures/core-harness.mjs';
import {FIXTURES} from '../arch-01/src/core-loop/content.mjs';
import {initialProjection} from './projection.mjs';
// Existing ARCH core-loop test harness ONLY. No localStorage, native plugin, user data or real clock.
export function createDevAdapter(){
 const h=harness();
 const cards=FIXTURES.map(c=>({id:c.cardId,prompt:c.prompt,answer:c.answer}));
 const get=()=>{const s=h.s,id=s.pending?.cardId??h.next(),card=cards.find(c=>c.id===id);return {mode:'synthetic-memory-only',cards:structuredClone(cards),world:initialProjection(),practice:{active:!!s.session,phase:!s.session?'idle':!card?'complete':s.pending?'grade':!s.exposed.includes(id)?'exposure':'recall',card:card?{id:card.id,prompt:card.prompt,answer:s.pending||!s.exposed.includes(id)?card.answer:null}:null,unaided:s.pending?.unaided??false},stats:{total:s.events.length,good:s.events.filter(e=>e.grade==='good').length,again:s.events.filter(e=>e.grade==='again').length}}};
 const dispatch=intent=>{const before=get().practice;switch(intent.kind){case 'start':if(!before.active)h.start();break;case 'end':if(before.active)h.end();break;case 'expose':if(before.phase!=='exposure'||before.card.id!==intent.cardId)throw Error('stale practice');h.doIt('expose',{cardId:intent.cardId});break;case 'prepare':if(before.phase!=='recall'||before.card.id!==intent.cardId||typeof intent.unaided!=='boolean')throw Error('stale practice');h.doIt('prepare',{cardId:intent.cardId,unaided:intent.unaided});break;case 'grade':if(before.phase!=='grade'||before.card.id!==intent.cardId||!['again','good'].includes(intent.grade)||intent.grade==='good'&&!before.unaided)throw Error('invalid grade');h.commit(h.recall(intent.grade));break;default:throw Error('unsupported intent');}return get();};
 return {get,dispatch};
}
