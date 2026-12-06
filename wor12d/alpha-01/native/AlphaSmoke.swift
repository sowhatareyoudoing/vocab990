#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit
// Opt-in simulator-only observer; no direct native API invocation or test data in packaged app.
final class AlphaSmoke {
    static let shared=AlphaSmoke()
    private weak var controller: ProofViewController?
    private var mode=""
    private var pending=false
    private var done=false
    private var last=""
    func start(_ root: UIViewController?) {
        let args=ProcessInfo.processInfo.arguments
        guard args.contains("-ALPHA_SMOKE_WRITE") || args.contains("-ALPHA_SMOKE_REOPEN"),mode.isEmpty else{return}
        mode=args.contains("-ALPHA_SMOKE_WRITE") ? "write" : "reopen"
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
            let url=dir.appendingPathComponent("alpha-smoke.json")
            let data=try JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])
            try data.write(to:url,options:.atomic);try require(Data(contentsOf:url)==data,"alpha-smoke-readback")
            NSLog("ALPHA_SMOKE_RESULT %@",String(decoding:data,as:UTF8.self))
        }catch{NSLog("ALPHA_SMOKE_WRITE_FAIL %@",String(describing:error))}
    }
    private func poll(){
        guard !done else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){[weak self] in self?.poll()}
        guard !pending,let view=controller?.webView else{return};pending=true
        view.evaluateJavaScript("""
        (() => {
          const s=document.querySelector('#store-status'), r=document.querySelector('#store-result'), g=document.querySelector('#render-status');
          const state={page:location.href,platform:window.Capacitor?.getPlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('AlphaPractice'),store:s?.dataset.state,graphics:g?.dataset.state,raw:r?.textContent};
          if(state.plugin&&['fresh','ready','hold'].includes(state.store)&&!window.__alphaSmokeStarted){
            window.__alphaSmokeStarted=true;
            (async()=>{
              const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
              async function wait(fn,label){for(let i=0;i<100;i++){if(fn())return;await delay(200);}throw Error(label);}
              function read(){return JSON.parse(r.textContent);}
              async function click(id,test,label){document.querySelector(id).click();await wait(()=>{try{return test(read());}catch{return false;}},label);return read();}
              try{
                const initial=read(), evidence={initial};
                if('\(mode)'==='write'){
                  if(initial.status!=='fresh')throw Error('not fresh');
                  evidence.created=await click('#create',v=>v.status==='ready'&&v.revision===0,'create');
                  evidence.first=await click('#answer0',v=>v.revision===1&&v.receiptSequence===1&&v.duplicate===false,'first');
                  evidence.retry=await click('#retry-command',v=>v.revision===1&&v.receiptSequence===1&&v.duplicate===true,'retry');
                  evidence.second=await click('#answer0',v=>v.revision===2&&v.receiptSequence===2&&v.duplicate===false,'second');
                }else if(initial.status!=='ready'||initial.revision!==2||initial.correct!==1)throw Error('relaunch-state');
                await wait(()=>['ready','failed'].includes(g.dataset.state),'graphics pending');
                window.__alphaSmokeResult={ok:true,...evidence,final:read(),graphics:g.dataset.state,graphicsText:g.textContent,page:location.href,platform:state.platform,plugin:state.plugin};
              }catch(e){window.__alphaSmokeResult={ok:false,error:String(e),state,raw:r.textContent,graphics:g?.textContent};}
            })();
          }
          state.result=window.__alphaSmokeResult||null;return JSON.stringify(state);
        })()
        """){[weak self] value,error in
            guard let self=self,!self.done else{return};self.pending=false
            if let error=error{self.last=String(describing:error);return}
            guard let raw=value as? String,let data=raw.data(using:.utf8),let state=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            if raw != self.last {self.last=raw;NSLog("ALPHA_SMOKE_STAGE %@",raw)}
            if let result=state["result"] as? [String:Any]{self.finish(result)}
        }
    }
}
#endif
