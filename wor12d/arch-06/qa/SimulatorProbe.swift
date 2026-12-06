// QA-only observation of the original controller, web button and plugin.
import UIKit
import WebKit

@available(iOS 16.0, *)
@objc(QAProofViewController)
class QAProofViewController: ProofViewController {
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
    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        note("webview-create")
        // Capacitor's own content controller and navigation delegate remain intact.
        configuration.userContentController.addUserScript(WKUserScript(source: """
        window.__arch06QAErrors = [];
        window.addEventListener('error', e => {
          if (window.__arch06QAErrors.length < 20) window.__arch06QAErrors.push(String(e.message || e.target?.src || 'resource error'));
        }, true);
        window.addEventListener('unhandledrejection', e => {
          if (window.__arch06QAErrors.length < 20) window.__arch06QAErrors.push(String(e.reason));
        });
        window.__arch06QADocumentStart = true;
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        return super.webView(with: frame, configuration: configuration)
    }
    override func capacitorDidLoad() {
        note("capacitor-before-registration", "webView=\(webView != nil) bridge=\(bridge != nil)")
        super.capacitorDidLoad()
        note("capacitor-after-registration")
    }
    override func viewDidLoad() {
        note("controller-viewDidLoad-before-super")
        super.viewDidLoad()
        note("controller-viewDidLoad-after-super")
        running = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 80) { [weak self] in
            guard let self = self, !self.done else { return }
            self.finish(["ok": false, "error": "diagnostic deadline", "lastStatus": self.lastStatus, "evaluationPending": self.evaluationPending])
        }
        qaPoll()
    }
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        note("controller-viewDidAppear")
    }
    private func finish(_ payload: [String: Any]) {
        guard !done else { return }
        done = true
        var result = payload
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
        guard let view = webView else {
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
          const button = document.querySelector('#native');
          const output = document.querySelector('#native-result');
          const ui = document.querySelector('#result')?.textContent || '';
          const state = {
            page: location.href, ready: document.readyState,
            documentStart: window.__arch06QADocumentStart === true,
            errors: window.__arch06QAErrors || [],
            scripts: Array.from(document.scripts, s => s.src).filter(Boolean),
            ui, handler: typeof button?.onclick === 'function',
            platform: window.Capacitor?.getPlatform?.() || '',
            native: window.Capacitor?.isNativePlatform?.() === true,
            pluginHeader: window.Capacitor?.isPluginAvailable?.('PlatformProof') === true
          };
          if (state.handler && output && !window.__arch06QAStarted) {
            window.__arch06QAStarted = true;
            window.__arch06QAProgress = 'button-ready';
            (async () => {
              const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
              async function probe(label) {
                window.__arch06QAProgress = label + '-click';
                output.textContent = '';
                button.click();
                for (let i=0; i<120; i++) {
                  if (output.textContent) {
                    window.__arch06QAProgress = label + '-response';
                    return JSON.parse(output.textContent);
                  }
                  await delay(250);
                }
                throw Error(label + ': native button did not return');
              }
              try {
                const first = await probe('first');
                await delay(120);
                const second = await probe('second');
                window.__arch06QAResult = {ok:true, platform:window.Capacitor?.getPlatform(), native:window.Capacitor?.isNativePlatform(), origin:location.origin, page:location.href, first, second, ui:document.querySelector('#result')?.textContent};
              } catch(e) {
                window.__arch06QAResult = {ok:false, error:String(e), raw:output.textContent, ui:document.querySelector('#result')?.textContent};
              }
            })();
          }
          state.progress = window.__arch06QAProgress || 'waiting-for-handler';
          state.result = window.__arch06QAResult || null;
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
