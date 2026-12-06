import Foundation
import Capacitor
@available(iOS 16.0, *)
@objc(PlatformProofPlugin)
public class PlatformProofPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PlatformProofPlugin"
    public let jsName = "PlatformProof"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name:"probe",returnType:CAPPluginReturnPromise)]
    @objc func probe(_ call: CAPPluginCall) {
        NSLog("ARCH06B_NATIVE_ENTER")
        do {
            let storage = try PlatformProbe.storage()
            call.resolve(["storage":storage,"time":PlatformProbe.timeSample()])
            NSLog("ARCH06B_NATIVE_RESOLVE")
        } catch { NSLog("ARCH06B_NATIVE_REJECT %@", String(describing: error)); call.reject("synthetic-probe-failed") }
    }
}
@available(iOS 16.0, *)
public class ProofViewController: CAPBridgeViewController {
    override public func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let bridge = bridge else {
            NSLog("ARCH06B_REGISTRATION_FAILED missing bridge")
            return
        }
        bridge.registerPluginInstance(PlatformProofPlugin())
        NSLog("ARCH06B_REGISTERED %@", NSStringFromClass(type(of: self)))
    }
}
