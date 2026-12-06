#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit
// Opt-in simulator-only observer; no direct native API invocation or test data in packaged app.
final class AlphaBSmoke {
    static let shared=AlphaBSmoke()
    private weak var controller: ProofViewController?
    private var mode=""
    private var pending=false
    private var done=false
    private var last=""
    func start(_ root: UIViewController?) {
        let args=ProcessInfo.processInfo.arguments
        guard args.contains("-ALPHA_B_SMOKE_WRITE") || args.contains("-ALPHA_B_SMOKE_REOPEN"),mode.isEmpty else{return}
        mode=args.contains("-ALPHA_B_SMOKE_WRITE") ? "write" : "reopen"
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
            let url=dir.appendingPathComponent("alpha-b-smoke.json")
            let data=try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])
            try data.write(to:url,options:.atomic);try require(Data(contentsOf:url)==data,"alpha-smoke-readback")
            NSLog("ALPHA_B_SMOKE_RESULT %@ %@",mode,String(describing:result["ok"]))
        }catch{NSLog("ALPHA_B_SMOKE_WRITE_FAIL %@",String(describing:error))}
    }
    private func poll(){
        guard !done else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){[weak self] in self?.poll()}
        guard !pending,let view=controller?.webView else{return};pending=true
        view.evaluateJavaScript("""
        (() => {
          const s=document.querySelector('#domain-status'),r=document.querySelector('#domain-result'),g=document.querySelector('#render-status');
          const state={page:location.href,platform:window.Capacitor?.getPlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('AlphaDomain'),store:s?.dataset.state,graphics:g?.dataset.state};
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
              async function lookup(v){const x=await click('#retry-command',q=>q.duplicate===true,'lookup');require(x.revision===v.revision&&same(x.head,v.head)&&same(x.receipt,v.receipt),'lookup mismatch '+JSON.stringify({before:v.receipt,after:x.receipt}));unchanged(v,x,'lookup');return x;}
              try{
                const initial=read(), evidence={initial};
                if('\(mode)'==='write'){
                  require(initial.status==='fresh','not fresh');
                  evidence.created=await click('#create',v=>v.status==='ready'&&v.revision===0,'create');
                  await advance('#start');
                  const recalls=[];
                  for(let i=0;i<10;i++){
                    await advance('#expose');await advance('#prepare');
                    document.querySelector('#reveal').click();
                    const v=await advance(i===0?'#again':'#good');
                    require(v.events===i+1&&v.world.credits===i+1,'recall credit '+i);
                    recalls.push({events:v.events,credits:v.world.credits,receipt:v.receipt,state:v.states[v.receipt.command.event.cardId]});
                    if(i===0)await lookup(v);
                  }
                  evidence.recalls=recalls;
                  evidence.beforeBuild=read();
                  evidence.built=await advance('#build');
                  require(evidence.built.world.credits===0&&evidence.built.world.buildings.length===7,'build');
                  evidence.duplicate=await lookup(evidence.built);
                }else{
                  require(initial.status==='ready'&&initial.revision===32&&initial.events===10&&initial.world.credits===0&&initial.world.buildings.length===7,'reopen-state');
                  const x=await click('#retry-command',v=>v.duplicate===true,'historical lookup after reopen');
                  require(x.revision===initial.revision&&same(x.head,initial.head),'reopen lookup changed head');unchanged(initial,x,'reopen lookup');
                  evidence.reopenedReceipt=x.receipt;
                }
                document.querySelector('#backup').click();
                await wait(()=>{try{return JSON.parse(document.querySelector('#backup-result').textContent).head.ordinal===32;}catch{return false;}},'backup');
                await wait(()=>['ready','failed'].includes(g.dataset.state),'graphics pending');
                window.__alphaSmokeResult={ok:true,...evidence,final:read(),backup:document.querySelector('#backup-result').textContent,graphics:g.dataset.state,graphicsText:g.textContent,page:location.href,platform:state.platform,plugin:state.plugin};
              }catch(e){window.__alphaSmokeResult={ok:false,error:String(e),state,raw:r.textContent,graphics:g?.textContent};}
            })();
          }
          state.result=window.__alphaSmokeResult||null;return JSON.stringify(state);
        })()
        """){[weak self] value,error in
            guard let self=self,!self.done else{return};self.pending=false
            if let error=error{self.last=String(describing:error);return}
            guard let raw=value as? String,let data=raw.data(using:.utf8),let state=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            if raw != self.last {self.last=String(raw.prefix(1500));NSLog("ALPHA_B_SMOKE_STAGE %@",String(raw.prefix(1500)))}
            if let result=state["result"] as? [String:Any]{self.finish(result)}
        }
    }
}
#endif
