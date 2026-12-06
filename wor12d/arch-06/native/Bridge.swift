import Capacitor
@available(iOS 16.0, *)
@objc(PlatformProofPlugin)
public class PlatformProofPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PlatformProofPlugin"
    public let jsName = "PlatformProof"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name:"probe",returnType:CAPPluginReturnPromise)]
    @objc func probe(_ call: CAPPluginCall) {
        do {
            let storage = try PlatformProbe.storage()
            call.resolve(["storage":storage,"time":PlatformProbe.timeSample()])
        } catch { call.reject("synthetic-probe-failed") }
    }
}
@available(iOS 16.0, *)
@objc(ProofViewController)
public class ProofViewController: CAPBridgeViewController {
    override public func capacitorDidLoad() {
        bridge?.registerPluginInstance(PlatformProofPlugin())
    }
}
