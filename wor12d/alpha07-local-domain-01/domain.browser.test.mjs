import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "../arch-01/node_modules/playwright/index.mjs";import {serve} from "./server.mjs";
const T=1796439600000,D=86400000;
async function run(engine){const {server,url}=await serve();let b;
 try{b=await engine.launch();const p=await b.newPage();await p.goto(url);await p.waitForFunction(()=>window.domainTest);
 const result=await p.evaluate(async({T,D})=>{
  const R=(t,domain="A",wall=T+t)=>({domain,wall,before:t,after:t,continuous:true});
  const s=await domainTest.connect("primary",{create:true,testOnly:true});let t=100,domain="A",wall0=T;
  const op=async i=>{const c=R(t,domain,wall0+t),m=R(t+20,domain,wall0+t+20);t+=100;const o=await s.dispatch(i,()=>({capture:c,commit:m}));if(o.outcome!=="staged")throw Error(o.reason);return o;};
  const grade=async()=>{const cardId=s.get().plan.next;if(!s.get().exposed.includes(cardId))await op({kind:"expose",cardId});await op({kind:"prepare",cardId,unaided:true});await op({kind:"grade",cardId,grade:"good"});};
  await s.clock("open",()=>R(0),()=>true);await op({kind:"start"});for(let i=0;i<10;i++)await grade();await op({kind:"end"});const built=await op({kind:"build"}),instanceId=built.receipt.command.payload.instanceId;
  const before=s.snapshot();await s.clock("observe",()=>R(t,"A",T+30*D));await s.clock("open",()=>R(0,"B",T+t+1000));
  const recovery=await s.recover("0000000000000001",async()=>({first:R(0,"C",T+t+10000),second:R(10000,"C",T+t+20000)}),()=>true,d=>d==="C");
  if(recovery.outcome!=="ready")throw Error(recovery.reason);const after=s.snapshot();if(JSON.stringify(before.snapshot)!==JSON.stringify(after.snapshot))throw Error("recovery-mutated");
  const repeat=await s.retryRecovery(recovery.request);if(!repeat.duplicate)throw Error("recovery-retry");
  // Reopen new generation for the original due schedule; no cross-domain pending.
  domain="D";wall0=T+3*D;t=100;await s.clock("open",()=>R(0,domain,wall0),()=>true);await op({kind:"start"});for(let i=0;i<10;i++)await grade();await op({kind:"end"});const upgrade=await op({kind:"upgrade",instanceId});
  const final=s.snapshot(),e=final.journal.findLast(j=>j.receipt).action.envelope;
  const dup=await s.retry(e);if(!dup.duplicate)throw Error("duplicate");
  const backup=await s.backup();s.close();const reopened=await domainTest.connect("primary",{testOnly:true}),restored=await domainTest.connect("restored",{testOnly:true,restore:backup});const same=JSON.stringify(reopened.snapshot().snapshot)===JSON.stringify(final.snapshot)&&JSON.stringify(restored.snapshot().journal)===JSON.stringify(final.journal);
  const out={recalls:final.snapshot.events.length,credits:final.snapshot.world.credits,model:upgrade.world.buildings.find(x=>x.id===instanceId).model,recoverySame:true,duplicate:true,restored:same,noGuard:final.safety.guard===null,utc:final.utcVerified};reopened.close();restored.close();return out;
 },{T,D});assert.deepEqual(result,{recalls:20,credits:0,model:"std-research-l2",recoverySame:true,duplicate:true,restored:true,noGuard:true,utc:false});console.log("ALPHA07_LOCAL_DOMAIN_PASS "+JSON.stringify(result));
 }finally{await b?.close();await new Promise(r=>server.close(r));}}
test("Chromium local domain critical path",{timeout:180000},()=>run(chromium));test("WebKit local domain critical path",{timeout:180000},()=>run(webkit));
