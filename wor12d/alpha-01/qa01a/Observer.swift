#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit

// QA-only observer. Uses the existing app controller, UI and registered plugin.
final class QAAlphaA {
    static let shared = QAAlphaA()
    private weak var controller: ProofViewController?
    private var mode = ""
    private var prior = ""
    private var pending = false
    private var done = false
    private var last = ""
    func start(_ root: UIViewController?) {
        let args = ProcessInfo.processInfo.arguments
        guard mode.isEmpty, let i = args.firstIndex(of: "-QA_ALPHA_MODE"), i+1 < args.count else { return }
        mode = args[i+1]
        if let j = args.firstIndex(of: "-QA_ALPHA_PRIOR"), j+1 < args.count { prior = args[j+1] }
        guard let root = root as? ProofViewController, type(of: root) == ProofViewController.self,
              root.bridge != nil, root.webView != nil else { finish(["ok":false,"error":"actual-root-or-bridge"]); return }
        guard ["write","resume","missing","restored"].contains(mode),
              mode != "resume" || UUID(uuidString: prior) != nil else { finish(["ok":false,"error":"qa-args"]); return }
        controller = root
        DispatchQueue.main.asyncAfter(deadline:.now()+80){[weak self] in self?.finish(["ok":false,"error":"diagnostic-deadline","last":self?.last ?? ""])}
        poll()
    }
    private func finish(_ payload:[String:Any]) {
        guard !done else{return}; done=true
        var v=payload
        v["mode"]=mode;v["pid"]=ProcessInfo.processInfo.processIdentifier;v["ios"]=UIDevice.current.systemVersion
        do {
            let dir=try FileManager.default.url(for:.documentDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
            let url=dir.appendingPathComponent("qa-alpha-a.json")
            let bytes=try JSONSerialization.data(withJSONObject:v,options:[.sortedKeys])
            try bytes.write(to:url,options:.atomic)
            try require(Data(contentsOf:url)==bytes,"qa-alpha-readback")
            NSLog("QA_ALPHA_A_RESULT %@",String(decoding:bytes,as:UTF8.self))
        } catch { NSLog("QA_ALPHA_A_WRITE_FAIL %@",String(describing:error)) }
    }
    private func poll() {
        guard !done else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){[weak self] in self?.poll()}
        guard !pending,let view=controller?.webView else{return};pending=true
        view.evaluateJavaScript("""
        (() => {
          const s=document.querySelector('#store-status'), r=document.querySelector('#store-result'), g=document.querySelector('#render-status');
          const state={page:location.href,platform:window.Capacitor?.getPlatform?.(),native:window.Capacitor?.isNativePlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('AlphaPractice'),store:s?.dataset.state,graphics:g?.dataset.state,raw:r?.textContent};
          if(state.native&&state.plugin&&['fresh','ready','hold'].includes(state.store)&&!window.__qaAlphaStarted){
            window.__qaAlphaStarted=true;
            (async()=>{
              const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
              const el=id=>document.querySelector(id);
              const read=()=>JSON.parse(r.textContent);
              const assert=(ok,label)=>{if(!ok)throw Error(label)};
              async function wait(fn,label){for(let i=0;i<100;i++){if(fn())return;await delay(200)}throw Error(label)}
              async function click(id,test,label){assert(!el(id).disabled,'disabled '+id);el(id).click();await wait(()=>{try{return !el('#read').disabled&&test(read())}catch{return false}},label);return read()}
              function check(v,rev,correct){assert(v.status==='ready'&&v.partition==='alpha01a-synthetic-v1'&&v.revision===rev&&v.correct===correct&&v.time==='synthetic-ordinal-only'&&v.utc==='untrusted-no-utc-evidence','bad view '+JSON.stringify(v));}
              const controls=()=>({create:el('#create').disabled,answer0:el('#answer0').disabled,answer1:el('#answer1').disabled,retry:el('#retry-command').disabled});
              const mode='\(mode)', prior='\(prior)', e={};
              try {
                if(mode==='missing'){
                  assert(state.store==='hold'&&r.textContent==='', 'missing DB must HOLD');
                  e.controls=controls();
                  assert(Object.values(e.controls).every(Boolean),'record controls not disabled');
                  el('#practice').click();e.practice=el('#practice-result').textContent;
                  assert(e.practice.includes('저장하지 않은 연습'),'unrecorded practice');
                  el('#read').click();await wait(()=>s.dataset.state==='hold'&&!el('#read').disabled,'hold reread');
                  assert(r.textContent===''&&Object.values(controls()).every(Boolean),'hold changed');
                  e.hold=true;
                }else{
                  e.initial=read();
                  if(mode==='write'){
                    assert(e.initial.status==='fresh','not fresh');
                    e.created=await click('#create',v=>v.revision===0,'create');check(e.created,0,0);
                    e.answers=[];
                    for(const [i,answer] of [0,1,1].entries()){
                      const v=await click('#answer'+answer,v=>v.revision===i+1&&v.receiptSequence===i+1&&v.duplicate===false,'record '+i);
                      check(v,i+1,[1,2,2][i]);e.answers.push(v);
                    }
                  }else if(mode==='resume'){
                    check(e.initial,3,2);
                    const plugin=window.Capacitor.Plugins?.AlphaPractice;
                    assert(typeof plugin?.record==='function'&&typeof plugin?.read==='function','registered bridge API unavailable');
                    e.historical=await plugin.record({commandId:prior,expectedRevision:0,answer:0});
                    check(e.historical,3,2);assert(e.historical.duplicate===true&&e.historical.receiptSequence===1,'historical receipt');
                    const reject=async(intent)=>{try{await plugin.record(intent);throw Error('unexpected acceptance')}catch(err){assert(err.message==='alpha-storage-hold','unexpected error '+err.message);return err.message}};
                    e.changedAnswer=await reject({commandId:prior,expectedRevision:0,answer:1});
                    e.stale=await reject({commandId:'0a110000-0000-4000-8000-000000000001',expectedRevision:2,answer:0});
                    e.afterRejected=await plugin.read();check(e.afterRejected,3,2);
                    e.fourth=await click('#answer1',v=>v.revision===4&&v.receiptSequence===4&&v.duplicate===false,'new record');check(e.fourth,4,2);
                  }else{check(e.initial,4,2);}
                  el('#practice').click();e.practice=el('#practice-result').textContent;
                  assert(e.practice.includes('저장하지 않은 연습'),'unrecorded practice');
                  e.final=await click('#read',v=>v.revision===(mode==='write'?3:4)&&!('receiptSequence' in v),'readback');
                  check(e.final,mode==='write'?3:4,2);
                }
                window.__qaAlphaResult={ok:true,...e,page:location.href,platform:state.platform,native:state.native,plugin:state.plugin,graphics:g.dataset.state,graphicsText:g.textContent};
              }catch(err){window.__qaAlphaResult={ok:false,error:String(err),...e,state,raw:r.textContent}}
            })()
          }
          state.result=window.__qaAlphaResult||null;return JSON.stringify(state);
        })()
        """){[weak self] value,error in
            guard let self=self,!self.done else{return};self.pending=false
            if let error=error{self.last=String(describing:error);return}
            guard let raw=value as? String,let data=raw.data(using:.utf8),let state=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            if raw != self.last {self.last=raw;NSLog("QA_ALPHA_A_STAGE %@",raw)}
            if let result=state["result"] as? [String:Any]{self.finish(result)}
        }
    }
}
#endif
