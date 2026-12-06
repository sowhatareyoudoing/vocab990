#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit
// Opt-in simulator-only observer; no direct native API invocation or test data in packaged app.
final class DeviceTrialSmoke {
    static let shared=DeviceTrialSmoke()
    private weak var controller: DeviceTrialViewController?
    private var mode=""
    private var pending=false
    private var done=false
    private var last=""
    func start(_ root: UIViewController?) {
        let args=ProcessInfo.processInfo.arguments
        guard ["-DEVICE_TRIAL_SMOKE_WRITE","-DEVICE_TRIAL_SMOKE_REOPEN","-DEVICE_TRIAL_SMOKE_HOLD"].contains(where:{args.contains($0)}),mode.isEmpty else{return}
        mode=args.contains("-DEVICE_TRIAL_SMOKE_WRITE") ? "write" : args.contains("-DEVICE_TRIAL_SMOKE_HOLD") ? "hold" : "reopen"
        guard let root=root as? DeviceTrialViewController,type(of:root)==DeviceTrialViewController.self,root.bridge != nil,root.webView != nil else{finish(["ok":false,"error":"root-or-bridge"]);return}
        controller=root
        DispatchQueue.main.asyncAfter(deadline:.now()+80){[weak self] in self?.finish(["ok":false,"error":"diagnostic-deadline","last":self?.last ?? ""])}
        poll()
    }
    private func finish(_ payload:[String:Any]){
        guard !done else{return};done=true
        var result=payload;result["pid"]=ProcessInfo.processInfo.processIdentifier;result["mode"]=mode;result["ios"]=UIDevice.current.systemVersion
        do{
            let dir=try FileManager.default.url(for:.documentDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
            let url=dir.appendingPathComponent("device-trial-smoke.json")
            let data=try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])
            try data.write(to:url,options:.atomic);try require(Data(contentsOf:url)==data,"alpha-smoke-readback")
            NSLog("DEVICE_TRIAL_SMOKE_RESULT %@ %@",mode,String(describing:result["ok"]))
        }catch{NSLog("DEVICE_TRIAL_SMOKE_WRITE_FAIL %@",String(describing:error))}
    }
    private func poll(){
        guard !done else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){[weak self] in self?.poll()}
        guard !pending,let view=controller?.webView else{return};pending=true
        view.evaluateJavaScript("""
        (() => {
          const s=document.querySelector('#domain-status'),r=document.querySelector('#domain-result'),g=document.querySelector('#render-status');
          const state={page:location.href,platform:window.Capacitor?.getPlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('DeviceTrialDomain'),store:s?.dataset.state,graphics:g?.dataset.state};
          if(state.plugin&&['fresh','ready','hold'].includes(state.store)&&!window.__alphaSmokeStarted){
            window.__alphaSmokeStarted=true;
            (async()=>{
              const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
              async function wait(fn,label){for(let i=0;i<100;i++){if(fn())return;await delay(100);}throw Error(label);}
              function read(){return JSON.parse(r.textContent);}
              function require(ok,label){if(!ok)throw Error(label);}
              // JSON object member order is not semantic across Swift/Capacitor serialization.
              // Arrays, keys, primitive types and values must still be exactly equal.
              function same(a,b){if(Object.is(a,b))return true;if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&same(a[k],b[k]));}
              function projection(v){const {duplicate,receipt,...rest}=v;return rest;}
              function unchanged(a,b,label){require(same(projection(a),projection(b)),label+' projection '+JSON.stringify({before:projection(a),after:projection(b)}));}
              async function click(id,test,label){const b=document.querySelector(id);await wait(()=>!b.disabled,label+' disabled');b.click();await wait(()=>{try{return test(read());}catch{return false;}},label);return read();}
              async function advance(id){const prev=read().revision;return click(id,v=>v.revision===prev+1&&v.duplicate===false,id);}
              function tab(id){document.querySelector('[data-tab="'+id+'"]').click();require(!document.querySelector('#'+id).hidden,'tab '+id);}
              function text(id){return document.querySelector('#'+id).textContent.trim();}
              function layout(){const w=document.documentElement.clientWidth;require(document.documentElement.scrollWidth<=w+1,'horizontal overflow');return {width:w,scroll:document.documentElement.scrollWidth};}
              function metrics(events,credits,buildings){require(text('home-count')===String(events)&&text('home-credits')===String(credits)&&text('world-credits')===String(credits)&&text('world-count')===String(buildings)&&text('stat-total')===String(events),'visible metrics');}
              async function lookup(v){const x=await click('#retry-command',q=>q.duplicate===true,'lookup');require(x.revision===v.revision&&same(x.head,v.head)&&same(x.receipt,v.receipt),'lookup mismatch '+JSON.stringify({before:v.receipt,after:x.receipt}));unchanged(v,x,'lookup');return x;}
              try{
                require(!window.Capacitor.isPluginAvailable('AlphaDomain')&&!window.Capacitor.isPluginAvailable('PlatformProof'),'foreign plugin');
                if('\(mode)'==='hold'){
                  require(s.dataset.state==='hold'&&document.querySelector('#create').disabled&&document.querySelector('#start').disabled&&document.querySelector('#build').disabled,'missing-store did not hold');
                  document.querySelector('#unrecorded').click();require(document.querySelector('#unrecorded-result').textContent.includes('저장하지 않는'),'unrecorded practice');
                  window.__alphaSmokeResult={ok:true,hold:true,page:location.href,platform:state.platform,plugin:state.plugin};return;
                }
                const initial=read(), evidence={initial};
                require(initial.partition==='device-trial-synthetic-v1'&&initial.profile===initial.partition&&initial.time==='virtual-ordinal-v1'&&initial.utc==='untrusted-no-utc-evidence','trial identity');
                if('\(mode)'==='write'){
                  require(initial.status==='fresh','not fresh');
                  evidence.created=await click('#create',v=>v.status==='ready'&&v.revision===0,'create');
                  tab('lexicon');document.querySelector('#search').value='orbit';document.querySelector('#search').dispatchEvent(new Event('input'));require(document.querySelectorAll('#word-list .word').length===1&&text('lex-count').startsWith('1'),'lexicon search');evidence.lexicon=layout();document.querySelector('#search').value='';document.querySelector('#search').dispatchEvent(new Event('input'));require(document.querySelectorAll('#word-list .word').length===12,'recognition cards');
                  await advance('#lex-start');await wait(()=>!document.querySelector('#practice').hidden,'practice tab');evidence.practice=layout();
                  const recalls=[];
                  for(let i=0;i<10;i++){
                    await advance('#expose');require(document.querySelector('#study-answer').hidden,'answer shown before recall');await advance(i===0?'#assisted':'#prepare');require(!document.querySelector('#study-answer').hidden,'answer not revealed');if(i===0)require(!document.querySelector('#good'),'assisted Good exposed');
                    const v=await advance(i===0?'#again':'#good');
                    require(v.events===i+1&&v.world.credits===i+1,'recall credit '+i);
                    recalls.push({events:v.events,credits:v.world.credits,receipt:v.receipt,state:v.states[v.receipt.command.event.cardId]});
                    if(i===0)await lookup(v);
                  }
                  evidence.recalls=recalls;
                  evidence.beforeBuild=read();tab('home');metrics(10,10,6);evidence.home=layout();tab('stats');require(text('stat-good')==='9'&&text('stat-again')==='1','stats grades');evidence.stats=layout();tab('world');evidence.world=layout();
                  evidence.built=await advance('#build');metrics(10,0,7);require(document.querySelectorAll('#buildings button').length===7,'visible facilities');
                  require(evidence.built.world.credits===0&&evidence.built.world.buildings.length===7,'build');
                  evidence.duplicate=await lookup(evidence.built);
                }else{
                  require(initial.status==='ready'&&initial.revision===32&&initial.events===10&&initial.world.credits===0&&initial.world.buildings.length===7,'reopen-state');
                  const x=await click('#retry-command',v=>v.duplicate===true,'historical lookup after reopen');
                  require(x.revision===initial.revision&&same(x.head,initial.head),'reopen lookup changed head');unchanged(initial,x,'reopen lookup');
                  evidence.reopenedReceipt=x.receipt;tab('home');metrics(10,0,7);evidence.home=layout();tab('stats');require(text('stat-good')==='9'&&text('stat-again')==='1','reopened stats');evidence.stats=layout();tab('world');evidence.world=layout();require(document.querySelectorAll('#buildings button').length===7,'reopened facilities');
                }
                await wait(()=>['ready','failed'].includes(g.dataset.state),'graphics pending');
                const graphics=g.dataset.state,graphicsText=g.textContent;require(graphics==='ready'&&graphicsText.startsWith('GLB 19/19')&&document.querySelectorAll('#scene canvas').length===1,'19 GLB renderer '+graphicsText);
                const facility=document.querySelector('#buildings button:last-child');facility.click();require(facility.getAttribute('aria-pressed')==='true','facility selection');document.querySelector('#zoom-in').click();require(g.dataset.state==='ready','camera');
                tab('stats');document.querySelector('#backup').click();
                await wait(()=>{try{return JSON.parse(document.querySelector('#backup-result').textContent).head.ordinal===32;}catch{return false;}},'backup');
                window.__alphaSmokeResult={ok:true,...evidence,final:read(),backup:document.querySelector('#backup-result').textContent,graphics,graphicsText,page:location.href,platform:state.platform,plugin:state.plugin};
              }catch(e){window.__alphaSmokeResult={ok:false,error:String(e),state,raw:r.textContent,graphics:g?.textContent};}
            })();
          }
          state.result=window.__alphaSmokeResult||null;return JSON.stringify(state);
        })()
        """){[weak self] value,error in
            guard let self=self,!self.done else{return};self.pending=false
            if let error=error{self.last=String(describing:error);return}
            guard let raw=value as? String,let data=raw.data(using:.utf8),let state=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            if raw != self.last {self.last=String(raw.prefix(1500));NSLog("DEVICE_TRIAL_SMOKE_STAGE %@",String(raw.prefix(1500)))}
            if let result=state["result"] as? [String:Any]{self.finish(result)}
        }
    }
}
#endif
