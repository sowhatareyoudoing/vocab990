// Owner-only observation of the actual production-proof controller. No alternate root, mock, or direct probe.
import UIKit
import WebKit
import Capacitor

@available(iOS 16.0, *)
final class ARCH06BObserver {
    static let shared = ARCH06BObserver()
    private weak var controller: ProofViewController?
    private var identity = [String: Any]()
    private var stages = [[String: Any]]()
    private var lastStatus = ""
    private var running = false
    private var done = false
    private var ticks = 0
    private var evaluationPending = false
    private func write(_ name: String, _ payload: [String: Any]) throws {
        let dir = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let url = dir.appendingPathComponent(name)
        let bytes = try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])
        try bytes.write(to: url, options: .atomic)
        try require(Data(contentsOf: url) == bytes, "qa-file-readback")
    }
    private func note(_ stage: String, _ detail: String = "") {
        stages.append(["stage": stage, "detail": detail, "uptime": ProcessInfo.processInfo.systemUptime])
        NSLog("ARCH06_QA_STAGE %@ %@", stage, detail)
        do { try write("qa-arch06-stage.json", ["pid": ProcessInfo.processInfo.processIdentifier, "stages": stages]) }
        catch { NSLog("ARCH06_QA_STAGE_WRITE_FAIL %@", String(describing: error)) }
    }
    // Called from the generated AppDelegate only in the simulator test build.
    // Never instantiate a replacement root or directly call the plugin.
    func start(_ root: UIViewController?, source: String) {
        guard !running, !done else { return }
        let actual = root.map { NSStringFromClass(type(of: $0)) } ?? "nil"
        let expected = NSStringFromClass(ProofViewController.self)
        let qualified = NSClassFromString("App.ProofViewController")
        let bare = NSClassFromString("ProofViewController")
        identity = ["actual": actual, "expected": expected, "lifecycle": source,
                    "qualifiedMatches": qualified == ProofViewController.self,
                    "bareMatches": bare == ProofViewController.self,
                    "compiledMain": Bundle.main.url(forResource: "Main", withExtension: "storyboardc") != nil]
        note("runtime-root", (try? String(decoding: JSONSerialization.data(withJSONObject: identity, options: [.sortedKeys]), as: UTF8.self)) ?? "identity-error")
        guard let root = root as? ProofViewController, type(of: root) == ProofViewController.self,
              qualified == ProofViewController.self, identity["compiledMain"] as? Bool == true else {
            finish(["ok":false,"error":"runtime-controller-identity"])
            return
        }
        controller = root
        note("actual-controller", "bridge=\(root.bridge != nil) webView=\(root.webView != nil)")
        running = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 80) { [weak self] in
            guard let self = self, !self.done else { return }
            self.finish(["ok": false, "error": "diagnostic deadline", "lastStatus": self.lastStatus, "evaluationPending": self.evaluationPending])
        }
        qaPoll()
    }
    private func finish(_ payload: [String: Any]) {
        guard !done else { return }
        done = true
        var result = payload
        result["identity"] = identity
        result["pid"] = ProcessInfo.processInfo.processIdentifier
        result["iosVersion"] = UIDevice.current.systemVersion
        result["deviceModel"] = UIDevice.current.model
        note("result-write-start")
        do {
            try write("qa-arch06-result.json", result)
            note("result-write-readback-ok")
        } catch {
            note("result-write-failed", String(describing: error))
        }
    }
    private func qaPoll() {
        guard running, !done else { return }
        ticks += 1
        // Schedule independently of the evaluation callback; a hung evaluation
        // must not silently stop stage reporting or the diagnostic deadline.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.qaPoll() }
        guard let view = controller?.webView else {
            if ticks == 1 || ticks % 20 == 0 { note("webview-missing") }
            return
        }
        if ticks == 1 || ticks % 20 == 0 {
            note("webview-status", "url=\(view.url?.absoluteString ?? "nil") loading=\(view.isLoading) pendingEval=\(evaluationPending)")
        }
        guard !evaluationPending else { return }
        evaluationPending = true
        view.evaluateJavaScript("""
        (() => {
          const button = document.querySelector('#native'), output = document.querySelector('#native-result');
          const graphics = document.querySelector('#render-status'), learning = document.querySelector('#result');
          const state = {page:location.href,ready:document.readyState,platform:window.Capacitor?.getPlatform?.(),native:window.Capacitor?.isNativePlatform?.(),plugin:window.Capacitor?.isPluginAvailable?.('PlatformProof'),handler:typeof button?.onclick==='function',graphics:graphics?.dataset.state,text:graphics?.textContent,learning:learning?.textContent,diagnostics:document.querySelector('#render-diagnostics')?.textContent};
          if(state.handler && state.plugin && typeof document.querySelector('#run')?.onclick==='function' && ['ready','failed'].includes(state.graphics) && !window.__arch06QAStarted){
            window.__arch06QAStarted=true;
            (async()=>{
              const delay=ms=>new Promise(r=>setTimeout(r,ms));
              async function wait(fn,label){for(let i=0;i<100;i++){if(fn())return;await delay(200);}throw Error(label);}
              const initial=state.graphics, initialText=state.text, initialDiagnostics=state.diagnostics;
              let induced=false,lossUnavailable=false;
              try{
                if(initial==='ready'){
                  const canvas=document.querySelector('#scene canvas'),gl=canvas?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_lose_context');
                  if(ext){ext.loseContext();induced=true;await wait(()=>graphics.dataset.state==='failed','context loss not handled');}
                  else lossUnavailable=true;
                }
                const failedBeforeLearning=graphics.dataset.state==='failed';
                const failureText=graphics.textContent, failureDiagnostics=document.querySelector('#render-diagnostics').textContent;
                document.querySelector('#run').click();
                const learned=JSON.parse(learning.textContent);
                button.click();await wait(()=>output.textContent.length>0,'native probe did not return');
                const probe=JSON.parse(output.textContent);
                let recovery='not-attempted',recoveryText='',recoveryDiagnostics='';
                if(failedBeforeLearning){
                  document.querySelector('#retry-render').click();
                  await wait(()=>['ready','failed'].includes(graphics.dataset.state),'renderer retry pending');
                  recovery=graphics.dataset.state;recoveryText=graphics.textContent;recoveryDiagnostics=document.querySelector('#render-diagnostics').textContent;
                }
                window.__arch06QAResult={ok:true,platform:state.platform,native:state.native,page:state.page,initial,initialText,initialDiagnostics,induced,lossUnavailable,failedBeforeLearning,failureText,failureDiagnostics,learned,probe,recovery,recoveryText,recoveryDiagnostics,after:JSON.parse(learning.textContent),canvasCount:document.querySelectorAll('#scene canvas').length};
              }catch(e){window.__arch06QAResult={ok:false,error:String(e),initial,initialText,initialDiagnostics,induced,graphics:graphics.textContent,diagnostics:document.querySelector('#render-diagnostics').textContent,learning:learning.textContent,raw:output.textContent};}
            })();
          }
          state.result=window.__arch06QAResult||null;
          return JSON.stringify(state);
        })()
        """) { [weak self] value, error in
            guard let self = self, !self.done else { return }
            self.evaluationPending = false
            if let error = error {
                let ns = error as NSError
                let detail = "\(ns.domain) \(ns.code): \(ns.localizedDescription)"
                if self.lastStatus != detail { self.lastStatus = detail; self.note("javascript-evaluation-error", detail) }
                return
            }
            guard let raw = value as? String, let bytes = raw.data(using: .utf8),
                  let state = (try? JSONSerialization.jsonObject(with: bytes)) as? [String: Any] else {
                self.note("javascript-invalid-diagnostic-result")
                return
            }
            if self.lastStatus != raw { self.lastStatus = raw; self.note("javascript-state", raw) }
            if let result = state["result"] as? [String: Any] { self.finish(result) }
        }
    }
}
