// WORLD-01 pure deterministic engine; pilot economy, not final balancing.
const TYPES=Object.freeze({"command":[2,2],"power":[2,2],"research":[2,1],"data":[1,2],"bio":[2,2],"hangar":[3,2]});
const START=Object.freeze([["command",3,1],["power",0,1],["research",3,4],["data",6,1],["bio",0,4],["hangar",5,4]]);
const CELL=4, MAX_SIDE=32, MAX_LEVEL=3, POLICY="world01-pilot-v2", REWARD_WINDOW_MS=86400000;
function need(ok, code){if(!ok)throw new Error(code);}
function int(n,min=0,max=Number.MAX_SAFE_INTEGER){return Number.isSafeInteger(n)&&n>=min&&n<=max&&!Object.is(n,-0);}
function checkedAdd(a,b){need(int(a)&&Number.isSafeInteger(b),"invalid-integer");const c=a+b;need(int(c),"integer-range");return c;}
function id(v,p){return typeof v==="string"&&new RegExp("^"+p+"_[0-9a-f]{16}$").test(v)&&v.length===p.length+17;}
function shape(o,keys){return o!==null&&typeof o==="object"&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&d.enumerable&&Object.hasOwn(d,"value");});}
function equal(a,b){if(Object.is(a,b))return true;if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;if(Array.isArray(a)){if(a.length!==b.length||Reflect.ownKeys(a).length!==a.length+1)return false;return b.every((v,i)=>Object.hasOwn(a,i)&&equal(a[i],v));}const keys=Object.keys(b);return shape(a,keys)&&keys.every(k=>equal(a[k],b[k]));}
function freeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function footprint(typeId,turn){need(typeof typeId==="string"&&Object.hasOwn(TYPES,typeId)&&int(turn,0,3),"invalid-type-or-turn");const [w,d]=TYPES[typeId];return turn%2?[d,w]:[w,d];}
function pivot(b){const [w,d]=footprint(b.typeId,b.turn);return {x:CELL*(b.x+w/2),y:0,z:CELL*(b.z+d/2),angle:b.turn*Math.PI/2};}
function initial(){return freeze({schema:2,policy:POLICY,revision:0,width:8,depth:7,credits:0,buildings:START.map(([typeId,x,z],i)=>({instanceId:"bld_"+(i+1).toString(16).padStart(16,"0"),typeId,x,z,turn:0,level:1})),ledger:[],journal:[]});}
function normalizeCommand(c){const common=["commandId","kind"];need(c&&typeof c==="object","invalid-command");const extra=({build:["instanceId","typeId","x","z","turn"],move:["instanceId","x","z"],rotate:["instanceId","turn"],upgrade:["instanceId"],expand:["width","depth"]});need(typeof c.kind==="string"&&Object.hasOwn(extra,c.kind)&&shape(c,[...common,...extra[c.kind]])&&id(c.commandId,"cmd"),"invalid-command");if(c.kind!=="expand")need(id(c.instanceId,"bld"),"invalid-instance-id");if(c.kind==="build"||c.kind==="move")need(int(c.x)&&int(c.z),"invalid-coordinate");if(c.kind==="build")footprint(c.typeId,c.turn);if(c.kind==="rotate")need(int(c.turn,0,3),"invalid-turn");if(c.kind==="expand")need(int(c.width,1,MAX_SIDE)&&int(c.depth,1,MAX_SIDE),"invalid-size");return Object.fromEntries([...common,...extra[c.kind]].map(k=>[k,c[k]]));}
function normalizeEvent(e){const keys=["kind","version","eventId","cardId","lexemeId","senseId","promptKind","contentRevision","occurredAtMs","grade","attemptKind"];need(shape(e,keys)&&e.kind==="recall-accepted"&&e.version===1&&id(e.eventId,"evt")&&id(e.cardId,"crd")&&id(e.lexemeId,"lex")&&id(e.senseId,"sen")&&["recognition","production"].includes(e.promptKind)&&int(e.contentRevision,1)&&int(e.occurredAtMs,0,8640000000000000)&&["again","good"].includes(e.grade)&&["new","review","correction"].includes(e.attemptKind),"invalid-reward-event");return Object.fromEntries(keys.map(k=>[k,e[k]]));}
function geometry(buildings,width,depth){const ids=new Set(),cells=new Set();for(const b of buildings){need(!ids.has(b.instanceId),"duplicate-instance");ids.add(b.instanceId);const [w,d]=footprint(b.typeId,b.turn);need(int(b.x,0,width-w)&&int(b.z,0,depth-d),"out-of-bounds");for(let x=b.x;x<b.x+w;x++)for(let z=b.z;z<b.z+d;z++){const key=x+","+z;need(!cells.has(key),"occupied");cells.add(key);}}}
// Private replay index; no mutable global state, no wall clock. Only paid receipts advance the window.
function rewardTimes(s){const paid=new Set(s.ledger.filter(row=>row.kind==="reward").map(row=>row.sourceId));const times=new Map();for(const row of s.journal)if(row.kind==="reward"&&paid.has(row.payload.eventId))times.set(row.payload.cardId,row.payload.occurredAtMs);return times;}
function transition(s,entry,replay=false,times=null){let {width,depth,buildings,credits}=s;let delta=0;const p=entry.payload;const sourceId=entry.kind==="reward"?p.eventId:p.commandId;
 if(entry.kind==="reward"){const index=times??rewardTimes(s);const last=index.get(p.cardId);need(last===undefined||p.occurredAtMs>=last,"reward-time-order");delta=last===undefined||p.occurredAtMs-last>=REWARD_WINDOW_MS?1:0;if(delta)index.set(p.cardId,p.occurredAtMs);}else{
 const index=buildings.findIndex(b=>b.instanceId===p.instanceId);
 switch(p.kind){
 case "build":{need(index===-1,"duplicate-instance");const [w,d]=footprint(p.typeId,p.turn);delta=-5*w*d;buildings=[...buildings,{instanceId:p.instanceId,typeId:p.typeId,x:p.x,z:p.z,turn:p.turn,level:1}];break;}
 case "expand":need(p.width>=width&&p.depth>=depth&&(p.width>width||p.depth>depth),"not-expansion");delta=-(p.width*p.depth-width*depth);width=p.width;depth=p.depth;break;
 default:{need(index>=0,"unknown-instance");const old=buildings[index];let b;
 if(p.kind==="move"){need(p.x!==old.x||p.z!==old.z,"no-change");b={...old,x:p.x,z:p.z};}
 else if(p.kind==="rotate"){need(p.turn!==old.turn,"no-change");b={...old,turn:p.turn};}
 else{need(old.level<MAX_LEVEL,"max-level");const [w,d]=footprint(old.typeId,old.turn);delta=-5*w*d*old.level;b={...old,level:old.level+1};}
 buildings=buildings.map((v,i)=>i===index?b:v);break;}
 }}
 geometry(buildings,width,depth);need(delta>=0||credits>=-delta,"insufficient-credits");credits=checkedAdd(credits,delta);const revision=checkedAdd(s.revision,1);
 const ledger=replay?s.ledger:[...s.ledger];
 if(delta!==0)ledger.push({revision,sourceId,kind:entry.kind==="reward"?"reward":p.kind,delta,balance:credits});
 const journal=replay?s.journal:[...s.journal];journal.push(entry);
 return {schema:2,policy:POLICY,revision,width,depth,credits,buildings,ledger,journal};
}
function validateSnapshot(s){need(s&&s.schema===2&&s.policy===POLICY&&Array.isArray(s.journal)&&int(s.revision)&&s.revision===s.journal.length,"invalid-snapshot");let rebuilt={...initial(),ledger:[],journal:[]};const seen=new Set(),times=new Map();for(const row of s.journal){need(shape(row,["kind","payload"])&&(row.kind==="command"||row.kind==="reward"),"invalid-journal");const p=row.kind==="command"?normalizeCommand(row.payload):normalizeEvent(row.payload);const key=row.kind==="command"?p.commandId:p.eventId;need(!seen.has(key),"duplicate-journal-id");seen.add(key);rebuilt=transition(rebuilt,{kind:row.kind,payload:p},true,times);}need(equal(s,rebuilt),"snapshot-mismatch");return freeze(rebuilt);}
function stage(s,kind,payload,expectedRevision){const current=validateSnapshot(s);need(int(expectedRevision),"invalid-revision");const p=kind==="command"?normalizeCommand(payload):normalizeEvent(payload);const key=kind==="command"?"commandId":"eventId";const old=current.journal.find(e=>e.kind===kind&&e.payload[key]===p[key]);if(old){need(equal(p,old.payload),"id-conflict");return freeze({status:"duplicate",next:current,creditDelta:0});}need(expectedRevision===current.revision,"stale-revision");const next=freeze(transition(current,{kind,payload:p}));return freeze({status:"staged",next,creditDelta:next.credits-current.credits});}
function stageCommand(s,c,expectedRevision){return stage(s,"command",c,expectedRevision);}
// Trusted coordinator only: accept actual LEARN stageRecall rewardEvent, never a UI event.
function stageReward(s,rewardEvent,expectedRevision){return stage(s,"reward",rewardEvent,expectedRevision);}
export {CELL,MAX_SIDE,MAX_LEVEL,POLICY,REWARD_WINDOW_MS,checkedAdd,footprint,pivot,initial,validateSnapshot,stageCommand,stageReward};
