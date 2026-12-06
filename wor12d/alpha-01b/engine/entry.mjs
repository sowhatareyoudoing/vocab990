import "./bootstrap.mjs";
import {openRevisionJournal} from "../../arch-01/src/arch05-revision/sqlite.mjs";
import {initial,plan} from "../../arch-01/src/arch05-revision/transaction.mjs";
import {decodeContent,canonical} from "../../learning/revision-manifest.mjs";
import {payload,aggregateCommand,checkNew,project,initialFixture} from "../../alpha-world/adapter.mjs";
import fixture from "../../lexicon/alpha01/fixture.json";
import assets from "../../alpha-world/assets.json";
const T=1796439600000,partition="alpha01-test-only-v1",LIMIT=64;
const ok=(p,m)=>{if(!p)throw Error(m)};
const id=(v,p)=>typeof v==="string"&&new RegExp("^"+p+"_[0-9a-f]{16}$").test(v);
const equal=(a,b)=>canonical(a)===canonical(b);
const keys=(v,ks)=>v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
function times(rev){return {event:T+rev*1000,accepted:T+rev*1000+20};}
function checkFixture(){
 ok(fixture.partition===partition&&fixture.mode==="synthetic-test"&&fixture.releaseEligible===false&&fixture.records.length===13,"fixture");
 const s=initial();
 const rows=s.cards.map(decodeContent).map(({card,content})=>({...card,prompt:content.cue,answer:content.answer,status:"SYNTHETIC_TEST"}));
 ok(equal(rows,fixture.records),"genesis-fixture");
 ok(equal(project(s.world,assets),initialFixture(assets)),"world-genesis");
}
checkFixture();
function make(e,s){
 ok(keys(e,["id","expectedRevision","expectedBoundary","kind","data"])&&id(e.id,"cmd")&&Number.isSafeInteger(e.expectedRevision)&&e.expectedRevision>=0&&e.expectedRevision<LIMIT&&/^[0-9a-f]{64}$/.test(e.expectedBoundary),"intent");
 const d=e.data,c={id:e.id,kind:e.kind};
 if(["start","end","cancel"].includes(e.kind)){ok(keys(d,[]),"intent-data");return c;}
 if(e.kind==="expose"){ok(keys(d,["cardId"])&&id(d.cardId,"crd"),"expose-intent");return {...c,cardId:d.cardId};}
 if(e.kind==="prepare"){ok(keys(d,["cardId","unaided"])&&id(d.cardId,"crd")&&typeof d.unaided==="boolean","prepare-intent");return {...c,cardId:d.cardId,unaided:d.unaided};}
 if(e.kind==="recall"){
  ok(keys(d,["attemptId","cardId","grade"])&&id(d.attemptId,"cmd")&&id(d.cardId,"crd")&&["again","good"].includes(d.grade),"recall-intent");
  return {...c,attemptId:d.attemptId,event:{eventId:"evt_"+e.id.slice(4),cardId:d.cardId,contentRevision:1,occurredAtMs:times(e.expectedRevision).event,grade:d.grade}};
 }
 if(e.kind==="build"){
  ok(keys(d,["expectedWorldRevision"])&&Number.isSafeInteger(d.expectedWorldRevision)&&d.expectedWorldRevision>=0,"build-intent");
  const p=payload({kind:"build",instanceId:"bld_"+e.id.slice(4),typeId:"research",x:0,z:0,turn:0},e.id);
  return aggregateCommand(p,d.expectedWorldRevision);
 }
 throw Error("unsupported-alpha-intent");
}
function envelope(c,row){const d=c.kind==="recall"?{attemptId:c.attemptId,cardId:c.event.cardId,grade:c.event.grade}:c.kind==="world"?{expectedWorldRevision:c.expectedWorldRevision}:c.kind==="prepare"?{cardId:c.cardId,unaided:c.unaided}:c.kind==="expose"?{cardId:c.cardId}:{};
 return {id:c.id,expectedRevision:row.ordinal-1,expectedBoundary:row.previous,kind:c.kind==="world"?"build":c.kind,data:d};
}
function historical(s,backup,e){
 const i=s.commands.findIndex(x=>x.command.id===e.id);if(i<0)return null;
 const row=backup.records[i],old=s.commands[i],c=make(e,s);
 ok(row.previous===e.expectedBoundary&&row.ordinal===e.expectedRevision+1&&equal(old.command,c),"historical-intent-conflict");
 return {command:old.command,acceptedAtMs:old.acceptedAtMs,head:{ordinal:row.ordinal,boundary:row.digest}};
}
function verifiedRead(j){
 const s=j.load();ok(s,"not-initialized");
 const backup=JSON.parse(j.exportBackup());
 ok(s.revision<=LIMIT&&s.revisions.length===0,"unsupported-history");
 for(let i=0;i<s.commands.length;i++){
  const x=s.commands[i],c=x.command;
  ok(x.acceptedAtMs===times(i).accepted,"synthetic-time-history");
  const e=envelope(c,backup.records[i]);
  ok(equal(make(e,s),c),"unsupported-command-history");
 }
 return {s,backup,head:backup.head};
}
function view(v,receipt=null,duplicate=false){
 const {s,head,backup}=v,p=plan(s,times(s.revision).accepted),card=s.pending?.cardId??p.next;
 const record=fixture.records.find(x=>x.cardId===card)??null;
 const latest=s.commands.length?envelope(s.commands.at(-1).command,backup.records.at(-1)):null;
 return {status:"ready",partition,time:"synthetic-fixture-v1",utc:"untrusted-no-utc-evidence",head,revision:s.revision,events:s.events.length,states:s.states,day:s.day,session:s.session,pending:s.pending,next:record,exposed:s.exposed.includes(card),world:project(s.world,assets),receipt,duplicate,latest};
}
globalThis.alphaDispatch=raw=>{
 try{
  const input=JSON.parse(raw),mode=input.op==="create"?"create":"existing";
  let accepted=null;
  const j=openRevisionJournal("native-owned",{mode,clock:()=>{ok(accepted!==null,"native-time-not-admitted");return accepted;},checkpointEvery:128,expectedHead:()=>input.intent?.expectedBoundary});
  try{
   if(input.op==="create"){j.init();return JSON.stringify({ok:true,value:view(verifiedRead(j))});}
   const v=verifiedRead(j);
   if(input.op==="read")return JSON.stringify({ok:true,value:view(v)});
   if(input.op==="backup")return JSON.stringify({ok:true,value:{partition,backup:j.exportBackup()}});
   ok(input.op==="execute"||input.op==="lookup","op");
   const e=input.intent,c=make(e,v.s),prior=historical(v.s,v.backup,e);
   if(prior)return JSON.stringify({ok:true,value:view(v,prior,true)});
   ok(input.op==="execute","receipt-not-found");
   ok(v.head.ordinal===e.expectedRevision&&v.head.boundary===e.expectedBoundary,"head-conflict");
   ok(input.admission&&input.admission.event===times(e.expectedRevision).event&&input.admission.accepted===times(e.expectedRevision).accepted,"synthetic-admission");
   if(c.kind==="world")checkNew(v.s.world,c.payload);
   accepted=input.admission.accepted;
   const out=j.execute(e.expectedRevision,c);
   ok(out.status==="staged","unexpected-stage");
   const next=verifiedRead(j),receipt=historical(next.s,next.backup,e);
   ok(receipt&&next.head.ordinal===e.expectedRevision+1,"readback");
   return JSON.stringify({ok:true,value:view(next,receipt)});
  }finally{j.close();}
 }catch(e){return JSON.stringify({ok:false,error:String(e.message||e)});}
};
