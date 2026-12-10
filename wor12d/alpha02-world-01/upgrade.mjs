// ALPHA02-WORLD-01: browser-safe pure extension; no storage, clock, reward or rendering side effects.
import {payload,aggregateCommand,checkNew,project} from '../alpha-world/adapter.mjs';
import assets from '../alpha-world/assets.json' with {type:'json'};
import {stage,readback} from '../arch-01/src/core-loop/transaction.mjs';
import {footprint,MAX_LEVEL} from '../world-01/engine.mjs';
import {LIMIT} from '../pwa-engine-01/adapter.mjs';
import {appearance} from '../pwa-preview-integrated-01/projection.mjs';
const ok=(v,m)=>{if(!v)throw Error(m)};
const int=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0);
const id=(v,p)=>typeof v==='string'&&new RegExp('^'+p+'_[0-9a-f]{16}$').test(v);
const exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&d.enumerable&&Object.hasOwn(d,'value');});
export function checkUpgradeIntent(i){
 ok(exact(i,['kind','instanceId'])&&i.kind==='upgrade'&&id(i.instanceId,'bld'),'upgrade-intent');return true;
}
// Display only; accepts the acknowledged PR56 view, never a caller-supplied price.
export function upgradeOption(view,instanceId,commandLimit=LIMIT){
 const b=view.world.buildings.find(b=>b.id===instanceId);
 if(!b)return {enabled:false,reason:'no-selection',cost:null,nextModel:null};
 if(b.level===MAX_LEVEL)return {enabled:false,reason:'max-level',cost:null,nextModel:null};
 ok(int(b.level)&&b.level>=1&&b.level<MAX_LEVEL&&b.model===appearance(b.type,b.level),'invalid-view');
 const [w,d]=footprint(b.type,b.turn),cost=5*w*d*b.level;
 return {enabled:view.revision<commandLimit&&view.credits>=cost,reason:view.revision>=commandLimit?'preview-limit':view.credits<cost?'insufficient-credits':null,cost,nextModel:appearance(b.type,b.level+1)};
}
// The coordinator issues this once using its own ID and verified world revision,
// and retains the full command, outer envelope, expected aggregate revision and receipt.
export function upgradeCommand(intent,commandId,expectedWorldRevision){
 checkUpgradeIntent(intent);return aggregateCommand(payload(intent,commandId),expectedWorldRevision);
}
function receipt(s,c){const index=s.commands.findIndex(x=>x.command.id===c.id);ok(index>=0,'missing-receipt');const row=s.commands[index];return {command:structuredClone(row.command),acceptedAtMs:row.acceptedAtMs,revision:index+1};}
export function worldView(s){
 const w=project(s.world,assets);
 return {worldRevision:w.worldRevision,credits:w.credits,buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:appearance(b.typeId,b.level),pivot:b.pivot}))};
}
// Trust boundary: verified same-profile snapshot, coordinator-issued original command/envelope,
// explicit accepted virtual time supplied by coordinator, not UI. Return candidate only.
export function stageUpgrade(s,c,expectedRevision,acceptedAtMs){
 ok(exact(c,['id','kind','expectedWorldRevision','payload'])&&c.kind==='world'&&exact(c.payload,['commandId','kind','instanceId'])&&c.payload.kind==='upgrade'&&c.payload.commandId===c.id&&id(c.id,'cmd')&&id(c.payload.instanceId,'bld')&&int(c.expectedWorldRevision),'upgrade-command');
 ok(int(expectedRevision),'expected-revision');
 const prior=readback(s,c,acceptedAtMs);
 if(prior)return {status:'duplicate',snapshot:s,receipt:receipt(s,c),world:worldView(s),creditDelta:0};
 ok(s.revision===expectedRevision,'revision-conflict');ok(s.revision<LIMIT,'preview-limit');
 checkNew(s.world,c.payload);
 const out=stage(s,c,expectedRevision,acceptedAtMs);
 ok(out.status==='staged'&&out.snapshot.revision===s.revision+1,'upgrade-stage');
 const next=out.snapshot;
 return {status:'staged',snapshot:next,receipt:receipt(next,c),world:worldView(next),creditDelta:next.world.credits-s.world.credits};
}
