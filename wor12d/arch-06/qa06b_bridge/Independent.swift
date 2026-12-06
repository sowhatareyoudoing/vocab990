// Independent QA only: observe the live scene's original controller. No replacement root.
import UIKit
import WebKit
import Capacitor

@available(iOS 16.0, *)
final class Independent06B {
    static let shared = Independent06B()
    private weak var window: UIWindow?
    private var pending = false
    private var finished = false
    private var calls = [[String: Any]]()
    private var phase = "waiting"
    private var identity = [String: Any]()
    private var last = ""
    private var startTime = 0.0
    private func note(_ message: String) {
        NSLog("QA06B_BRIDGE_ONLY %@", message)
    }
    func start(_ window: UIWindow?) {
        guard startTime == 0 else { return }
        startTime = ProcessInfo.processInfo.systemUptime
        self.window = window
        note("scene observer started")
        tick()
    }
    private func finish(_ error: String? = nil) {
        guard !finished else { return }
        finished = true
        var data: [String: Any] = ["gate": "native-bridge-only", "ok": error == nil, "pid": ProcessInfo.processInfo.processIdentifier,
            "iosVersion": UIDevice.current.systemVersion, "identity": identity, "calls": calls, "phase": phase]
        if let error = error { data["error"] = error; data["last"] = last }
        do {
            let dir = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let url = dir.appendingPathComponent("qa06b-bridge-only.json")
            let bytes = try JSONSerialization.data(withJSONObject: data, options: [.sortedKeys])
            try bytes.write(to: url, options: .atomic)
            guard try Data(contentsOf: url) == bytes else { throw ProofError.failed("qa-readback") }
            note("result-write-readback-ok")
        } catch { note("result-write-failed " + String(describing: error)) }
    }
    private func tick() {
        guard !finished else { return }
        if ProcessInfo.processInfo.systemUptime - startTime >= 80 {
            finish("independent diagnostic deadline")
            return
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.tick() }
        guard let window = window, let scene = window.windowScene else { return }
        let connected = UIApplication.shared.connectedScenes.contains(scene)
        guard connected, scene.windows.contains(where: { $0 === window }), window.isKeyWindow,
              scene.activationState == .foregroundActive else { return }
        guard let root = window.rootViewController else { finish("active scene root missing"); return }
        let actual = NSStringFromClass(type(of: root))
        guard let controller = root as? ProofViewController, type(of: controller) == ProofViewController.self,
              NSClassFromString("App.ProofViewController") == ProofViewController.self,
              Bundle.main.url(forResource: "Main", withExtension: "storyboardc") != nil else {
            finish("actual root identity " + actual); return
        }
        guard let view = controller.webView, controller.bridge != nil else { return }
        if identity.isEmpty {
            identity = ["actual": actual, "compiledMain": true, "scene": true, "keyWindow": true,
                "foregroundActive": true, "bridge": true, "webView": true,
                "qualifiedMatches": true, "rootIsWindowController": root === window.rootViewController]
            note("actual scene root " + actual)
        }
        guard !pending, !view.isLoading, view.url?.absoluteString.hasPrefix("capacitor://localhost") == true else { return }
        pending = true
        // Invoke only the real existing DOM button, then inspect its response.
        // No direct Swift method or fake JavaScript plugin.
        // Renderer runs unmodified; its UI status is observed but never gates the native call.
        let script = """
        (() => {
          const button = document.querySelector('#native');
          const output = document.querySelector('#native-result');
          const ui = document.querySelector('#result')?.textContent || '';
          const state = {page:location.href, ready:document.readyState,
            platform:window.Capacitor?.getPlatform?.() || '',
            native:window.Capacitor?.isNativePlatform?.() === true,
            plugin:window.Capacitor?.isPluginAvailable?.('PlatformProof') === true,
            ui, handler:typeof button?.onclick === 'function', raw:output?.textContent || ''};
          if ('\(phase)' === 'waiting' && state.ready === 'complete' && state.handler &&
              state.native && state.plugin && output) {
            output.textContent = '';
            button.click();
            state.clicked = true;
          }
          return JSON.stringify(state);
        })()
        """
        view.evaluateJavaScript(script) { [weak self] value, error in
            guard let self = self, !self.finished else { return }
            self.pending = false
            if let error = error { self.last = String(describing: error); self.note(self.last); return }
            guard let raw = value as? String, let bytes = raw.data(using: .utf8),
                  let s = (try? JSONSerialization.jsonObject(with: bytes)) as? [String: Any] else {
                self.finish("invalid WKWebView evidence"); return
            }
            if self.last != raw { self.last = raw; self.note(raw) }
            if self.phase == "waiting" {
                if s["clicked"] as? Bool == true { self.phase = "response" }
                return
            }
            guard let response = s["raw"] as? String, !response.isEmpty else { return }
            guard let payload = (try? JSONSerialization.jsonObject(with: Data(response.utf8))) as? [String: Any] else {
                self.finish("native button failed: " + response); return
            }
            var call = s
            call["probe"] = payload
            self.calls.append(call)
            if self.calls.count == 2 { self.finish(); return }
            self.phase = "waiting"
        }
    }
}
