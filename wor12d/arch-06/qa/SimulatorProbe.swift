// QA-only generated simulator target. Original ProofViewController registers
// the actual PlatformProofPlugin; this subclass only drives the existing web UI.
import UIKit
import WebKit

@available(iOS 16.0, *)
@objc(QAProofViewController)
class QAProofViewController: ProofViewController {
    private var qaStarted = false
    private var qaTicks = 0
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in self?.qaPoll() }
    }
    private func qaWrite(_ payload: [String: Any]) {
        var result = payload
        result["pid"] = ProcessInfo.processInfo.processIdentifier
        result["iosVersion"] = UIDevice.current.systemVersion
        result["deviceModel"] = UIDevice.current.model
        do {
            let folder = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let bytes = try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])
            try bytes.write(to: folder.appendingPathComponent("qa-arch06-result.json"), options: .atomic)
        } catch {
            NSLog("ARCH06 QA evidence write failed: %@", String(describing: error))
        }
    }
    private func qaPoll() {
        qaTicks += 1
        if qaTicks > 160 {
            qaWrite(["ok": false, "error": "WKWebView probe timed out"])
            return
        }
        guard let view = webView else { qaNext(); return }
        if !qaStarted {
            view.evaluateJavaScript("""
            (() => {
              const button = document.querySelector('#native');
              if (!button || typeof button.onclick !== 'function') return false;
              if (window.__arch06QAStarted) return true;
              window.__arch06QAStarted = true;
              (async () => {
                const output = document.querySelector('#native-result');
                const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
                async function probe() {
                  output.textContent = '';
                  button.click();
                  for (let i=0; i<120; i++) {
                    if (output.textContent) return JSON.parse(output.textContent);
                    await delay(250);
                  }
                  throw Error('native button did not return');
                }
                try {
                  const first = await probe();
                  await delay(120);
                  const second = await probe();
                  window.__arch06QAResult = JSON.stringify({
                    ok: true, platform: window.Capacitor?.getPlatform(),
                    native: window.Capacitor?.isNativePlatform(),
                    origin: location.origin, page: location.href,
                    first, second, ui: document.querySelector('#result')?.textContent
                  });
                } catch (e) {
                  window.__arch06QAResult = JSON.stringify({ok:false,error:String(e),ui:document.querySelector('#result')?.textContent});
                }
              })();
              return true;
            })()
            """) { [weak self] value, _ in
                guard let self = self else { return }
                self.qaStarted = (value as? Bool) == true
                self.qaNext()
            }
        } else {
            view.evaluateJavaScript("window.__arch06QAResult || null") { [weak self] value, _ in
                guard let self = self else { return }
                if let raw = value as? String,
                   let bytes = raw.data(using: .utf8),
                   let payload = (try? JSONSerialization.jsonObject(with: bytes)) as? [String: Any] {
                    self.qaWrite(payload)
                } else { self.qaNext() }
            }
        }
    }
    private func qaNext() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.qaPoll() }
    }
}
