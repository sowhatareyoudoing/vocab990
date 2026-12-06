#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit
// Opt-in simulator-only observer; no direct native API invocation or test data in packaged app.
final class QAAlphaC {
    static let shared=QAAlphaC()
    private weak var controller: ProofViewController?
    private var mode=""
    private var pending=false
    private var done=false
    private var last=""
    func start(_ root: UIViewController?) {
        let args=ProcessInfo.processInfo.arguments
        guard mode.isEmpty,let i=args.firstIndex(of:"-QA_ALPHA_C_MODE"),i+1<args.count else{return}
        mode=args[i+1]
        guard ["first","resume","final"].contains(mode) else{return}
        guard let root=root as? ProofViewController,type(of:root)==ProofViewController.self,root.bridge != nil,root.webView != nil else{finish(["ok":false,"error":"root-or-bridge"]);return}
        controller=root
        DispatchQueue.main.asyncAfter(deadline:.now()+80){[weak self] in self?.finish(["ok":false,"error":"diagnostic-deadline","last":self?.last ?? ""])}
        poll()
    }
    private func finish(_ payload:[String:Any]){
        guard !done else{return};done=true
        var result=payload;result["pid"]=ProcessInfo.processInfo.processIdentifier;result["mode"]=mode;result["ios"]=UIDevice.current.systemVersion
        do{
            let dir=try FileManager.default.url(for:.documentDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
            let url=dir.appendingPathComponent("qa-alpha-c.json")
            let data=try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])
            try data.write(to:url,options:.atomic);try require(Data(contentsOf:url)==data,"alpha-smoke-readback")
            NSLog("QA_ALPHA_C_RESULT %@ %@",mode,String(describing:result["ok"]))
        }catch{NSLog("QA_ALPHA_C_WRITE_FAIL %@",String(describing:error))}
    }
    private func poll(){
        guard !done else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){[weak self] in self?.poll()}
        guard !pending,let view=controller?.webView else{return};pending=true
        view.evaluateJavaScript("""
        (() => {
          const el=id=>document.querySelector(id), s=el('#domain-status'), r=el('#domain-result'), g=el('#render-status');
          const state={page:location.href,platform:window.Capacitor?.getPlatform?.(),native:window.Capacitor?.isNativePlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('AlphaDomain'),store:s?.dataset.state};
          if(state.native&&state.plugin&&['fresh','ready','hold'].includes(state.store)&&!window.__qaCStarted){
            window.__qaCStarted=true;
            (async()=>{
              const mode='\(mode)', e={};
              const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)), read=()=>JSON.parse(r.textContent);
              const check=(ok,label)=>{if(!ok)throw Error(label)};
              const same=(a,b)=>Object.is(a,b)||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
              const projection=({receipt,duplicate,...rest})=>rest;
              async function wait(fn,label){for(let i=0;i<100;i++){if(fn())return;await delay(100)}throw Error(label)}
              async function click(id,pred){await wait(()=>el(id)&&!el(id).disabled,'disabled '+id);el(id).click();await wait(()=>{try{return !el('#read').disabled&&pred(read())}catch{return false}},'result '+id);return read()}
              async function advance(id){const n=read().revision;return click(id,v=>v.revision===n+1&&v.duplicate===false)}
              const text=id=>el('#'+id).textContent.trim();
              function tab(id){el('[data-tab="'+id+'"]').click();check(!el('#'+id).hidden&&el('[data-tab="'+id+'"]').getAttribute('aria-current')==='page','tab '+id);const w=document.documentElement.clientWidth;check(document.documentElement.scrollWidth<=w+1,'overflow '+id);return w}
              function metrics(n,c,b){check(text('home-count')===String(n)&&text('home-credits')===String(c)&&text('world-credits')===String(c)&&text('world-count')===String(b)&&text('stat-total')===String(n),'visible metrics')}
              function verify(v,n,c,b){check(v.status==='ready'&&v.partition==='alpha01-test-only-v1'&&v.time==='synthetic-fixture-v1'&&v.utc==='untrusted-no-utc-evidence'&&v.events===n&&v.world.credits===c&&v.world.buildings.length===b,'native projection')}
              async function retry(v){const x=await click('#retry-command',q=>q.duplicate===true);check(same(projection(x),projection(v))&&same(x.receipt,v.receipt),'duplicate changed projection or receipt');return x}
              async function backup(){tab('stats');el('#backup-result').textContent='';el('#backup').click();await wait(()=>{try{return !el('#read').disabled&&JSON.parse(text('backup-result')).head.ordinal===read().revision}catch{return false}},'backup');return text('backup-result')}
              async function recall(i,prepared=false){if(!prepared){await advance('#expose');check(el('#study-answer').hidden,'answer leaked');await advance(i===0?'#assisted':'#prepare')}
                check(!el('#study-answer').hidden,'answer not revealed');if(i===0)check(!el('#good'),'assisted Good');const v=await advance(i===0?'#again':'#good');verify(v,i+1,i+1,6);const evt=v.receipt.command.event,fs=v.states[evt.cardId];check(fs.reps===1&&fs.last===evt.occurredAtMs&&v.receipt.acceptedAtMs-fs.last===20&&fs.lastGrade===(i===0?'again':'good'),'FSRS');return {state:fs,receipt:v.receipt}}
              try{
                e.initial=read();e.recalls=[];
                if(mode==='first'){
                  check(e.initial.status==='fresh','not fresh');check(el('#start').disabled&&el('#build').disabled,'fresh permits recording');
                  el('#unrecorded').click();check(text('unrecorded-result').includes('저장하지 않는 연습'),'unrecorded label');check(same(read(),e.initial),'unrecorded changed state');
                  e.created=await click('#create',v=>v.status==='ready'&&v.revision===0);verify(e.created,0,0,6);
                  e.lexicon=tab('lexicon');el('#search').value='궤도';el('#search').dispatchEvent(new Event('input'));check(el('#word-list').children.length===1&&text('word-list').includes('orbit'),'Korean search');el('#search').value='';el('#search').dispatchEvent(new Event('input'));check(el('#word-list').children.length===12,'fixture list');
                  await advance('#lex-start');await wait(()=>!el('#practice').hidden,'practice');
                  for(let i=0;i<5;i++)e.recalls.push(await recall(i));
                  e.world=tab('world');metrics(5,5,6);check(el('#build').disabled,'premature build enabled');
                  const before=read();el('#build').click();check(same(read(),before),'disabled build changed state');
                  tab('home');el('#start').click();await wait(()=>!el('#practice').hidden,'continue');
                  await advance('#expose');e.mid=await advance('#prepare');verify(e.mid,5,5,6);check(e.mid.revision===18&&e.mid.pending?.unaided===true,'pending boundary');e.backup=await backup();
                }else if(mode==='resume'){
                  verify(e.initial,5,5,6);check(e.initial.revision===18&&e.initial.pending?.unaided===true,'lost pending');
                  e.midBackup=await backup();tab('home');el('#start').click();await wait(()=>!el('#practice').hidden,'resume practice');
                  check(el('#good')&&!el('#good').disabled&&!el('#study-answer').hidden,'pending UI not restored');
                  e.recalls.push(await recall(5,true));
                  for(let i=6;i<10;i++)e.recalls.push(await recall(i));
                  e.beforeBuild=read();check(e.beforeBuild.revision===31,'before build');e.home=tab('home');metrics(10,10,6);e.stats=tab('stats');check(text('stat-good')==='9'&&text('stat-again')==='1','grade totals');
                  e.world=tab('world');await wait(()=>['ready','failed'].includes(g.dataset.state),'renderer');e.graphics=g.dataset.state;e.graphicsText=g.textContent;
                  check(e.graphics==='ready'&&e.graphicsText.startsWith('GLB 19/19')&&document.querySelectorAll('#scene canvas').length===1,'renderer '+e.graphicsText);
                  // Leave/re-enter the world: observe disposal and fresh scene lifecycle.
                  tab('stats');check(document.querySelectorAll('#scene canvas').length===0,'canvas not disposed');tab('world');
                  await wait(()=>['ready','failed'].includes(g.dataset.state),'renderer reentry');check(g.dataset.state==='ready'&&document.querySelectorAll('#scene canvas').length===1,'renderer reentry failed');
                  e.built=await advance('#build');verify(e.built,10,0,7);metrics(10,0,7);check(e.built.revision===32&&el('#build').disabled,'build cost/limit');
                  e.duplicate=await retry(e.built);check(el('#buildings').children.length===7,'facility list');
                  const b=el('#buildings button:last-child');b.click();check(b.getAttribute('aria-pressed')==='true','facility selection');el('#rotate-right').click();el('#reset-camera').click();check(g.dataset.state==='ready','camera');
                  e.backup=await backup();
                }else{
                  verify(e.initial,10,0,7);check(e.initial.revision===32,'reopen revision');e.duplicate=await click('#retry-command',q=>q.duplicate===true);check(same(projection(e.initial),projection(e.duplicate)),'reopen duplicate mutated');
                  // Existing registered native bridge, historical normal command; no mock or direct Swift call.
                  const api=window.Capacitor.Plugins?.AlphaDomain;check(typeof api?.execute==='function','registered API');
                  const d=e.initial, intent={id:'cmd_fffffffffffffff0',kind:'build',data:{expectedWorldRevision:d.world.worldRevision},expectedRevision:d.revision,expectedBoundary:d.head.boundary};
                  let denied=false;try{await api.execute({intent:JSON.stringify(intent)})}catch(err){denied=err.message==='alpha-domain-hold'}check(denied,'second build not rejected');
                  const reread=await api.read();check(same(projection(d),projection(reread)),'rejected build changed native state');e.denied=true;
                  e.home=tab('home');metrics(10,0,7);e.stats=tab('stats');e.lexicon=tab('lexicon');e.world=tab('world');check(el('#build').disabled&&el('#buildings').children.length===7,'reopened world');e.backup=await backup();
                }
                window.__qaCResult={ok:true,...e,final:read(),page:location.href,platform:state.platform,native:state.native,plugin:state.plugin};
              }catch(err){window.__qaCResult={ok:false,error:String(err),...e,state,raw:r.textContent,graphics:g?.textContent}}
            })()
          }
          state.result=window.__qaCResult||null;return JSON.stringify(state);
        })()
        """){[weak self] value,error in
            guard let self=self,!self.done else{return};self.pending=false
            if let error=error{self.last=String(describing:error);return}
            guard let raw=value as? String,let data=raw.data(using:.utf8),let state=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            if raw != self.last {self.last=String(raw.prefix(1500));NSLog("QA_ALPHA_C_STAGE %@",String(raw.prefix(1500)))}
            if let result=state["result"] as? [String:Any]{self.finish(result)}
        }
    }
}
#endif
