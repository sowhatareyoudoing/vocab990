// QA-01 targeted real IndexedDB + mobile-sized browser tests; not native device proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const base=process.env.WOR12D_TEST_URL||'http://127.0.0.1:5173';
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' QA01-IDB: missing and explicit undefined records must fail closed',{timeout:90000},async()=>{
  const b=await engine.launch();
  try{
   const p=await b.newPage();await p.goto(base+'/core-loop.html');
   await p.getByRole('status').filter({hasText:'통합 저장소 준비'}).waitFor();
   const result=await p.evaluate(async()=>{
    const {openStore}=await import('/src/core-loop/store.mjs');
    const {catalog}=await import('/src/core-loop/content.mjs');
    const now=Date.parse('2026-12-05T00:00:00+09:00'),clock=()=>now,cardId=catalog.keys().next().value;
    const out=[];
    for(const fault of ['deleted','undefined']){
     const n='qa01-idb-'+fault+'-'+crypto.randomUUID();
     const d=await openStore(n,{clock});let s=await d.init(),i=0;
     const id=p=>p+'_'+(++i).toString(16).padStart(16,'0');
     const run=async(kind,fields={})=>{const c={id:id('cmd'),kind,...fields};s=(await d.execute(s.revision,c)).snapshot;return c;};
     await run('start');await run('expose',{cardId});
     const prep=await run('prepare',{cardId,unaided:true});
     await run('recall',{attemptId:prep.id,event:{eventId:id('evt'),cardId,contentRevision:1,occurredAtMs:now,grade:'good'}});
     d.close();
     const raw=await new Promise((resolve,reject)=>{const q=indexedDB.open(n,1);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
     await new Promise((resolve,reject)=>{const t=raw.transaction('snapshot','readwrite'),o=t.objectStore('snapshot');if(fault==='deleted')o.delete('state');else o.put(undefined,'state');t.oncomplete=resolve;t.onabort=()=>reject(t.error);});
     const count=await new Promise((resolve,reject)=>{const q=raw.transaction('snapshot').objectStore('snapshot').count('state');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
     raw.close();const a=await openStore(n,{clock});
     try{
      let rejected=false,after,loaded,loadRejected=false;
      try{loaded=await a.load();}catch{loadRejected=true;}
      try{after=await a.init();}catch{rejected=true;}
      out.push({fault,count,priorRevision:s.revision,priorCredits:s.world.credits,loadWasNull:loaded===null,loadRejected,initRejected:rejected,afterRevision:after?.revision,afterCredits:after?.world.credits});
     }finally{a.close();}
    }
    return out;
   });
   console.log('QA01_IDB '+name+' '+JSON.stringify(result));
   assert.ok(result.every(x=>x.initRejected),'previously initialized DB must not overwrite missing/invalid snapshot');
  }finally{await b.close();}
 });
 test(name+' QA01-UI: narrow viewport, keyboard recall step and focus continuity',{timeout:90000},async()=>{
  const b=await engine.launch();
  try{
   const p=await b.newPage({viewport:{width:320,height:568}});
   await p.clock.setFixedTime(new Date('2026-12-05T00:00:00+09:00'));
   await p.goto(base+'/core-loop.html');await p.getByRole('status').filter({hasText:'통합 저장소 준비'}).waitFor();
   await p.getByRole('button',{name:'학습 시작',exact:true}).click();
   const key=async name=>{const button=p.getByRole('button',{name,exact:true});await button.focus();await p.keyboard.press('Enter');};
   await key('세션 시작');await p.getByRole('button',{name:'최초 노출 완료',exact:true}).waitFor();
   await key('최초 노출 완료');
   await p.getByRole('button',{name:'회상 시도 후 정답 보기',exact:true}).waitFor();
   const afterExposure=await p.evaluate(()=>({tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.slice(0,80)}));
   await key('모르겠음 · 정답 보기');await p.getByRole('button',{name:'Again',exact:true}).waitFor();
   assert.equal(await p.getByRole('button',{name:'Good',exact:true}).isDisabled(),true);
   const afterReveal=await p.evaluate(()=>({tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.slice(0,80),width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}));
   await key('Again');await p.getByTestId('credits').filter({hasText:'Credits 1'}).waitFor();
   const afterGrade=await p.evaluate(()=>({tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.slice(0,80)}));
   const details={afterExposure,afterReveal,afterGrade,assistedGoodDisabled:true};
   console.log('QA01_UI '+name+' '+JSON.stringify(details));
   assert.ok(afterReveal.scrollWidth<=afterReveal.width,'narrow screen horizontal overflow');
   assert.ok([afterExposure,afterReveal,afterGrade].every(x=>x.tag!=='BODY'),'keyboard focus lost after recall transition');
  }finally{await b.close();}
 });
}
