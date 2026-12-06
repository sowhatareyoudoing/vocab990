import Foundation
import Capacitor

@objc(AlphaPracticePlugin)
public class AlphaPracticePlugin: CAPPlugin,CAPBridgedPlugin {
    public let identifier="AlphaPracticePlugin"
    public let jsName="AlphaPractice"
    public let pluginMethods:[CAPPluginMethod]=[
        CAPPluginMethod(name:"read",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"create",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"record",returnType:CAPPluginReturnPromise)
    ]
    private func run(_ call: CAPPluginCall,_ work:@escaping ()throws->[String:Any]){
        AlphaStore.queue.async {
            do { let result=try work();call.resolve(result);NSLog("ALPHA_STORE_ACK %@",result["status"] as? String ?? "unknown") }
            catch { NSLog("ALPHA_STORE_HOLD %@",String(describing:error));call.reject("alpha-storage-hold") }
        }
    }
    @objc func read(_ call: CAPPluginCall){run(call){try AlphaStore.read()}}
    @objc func create(_ call: CAPPluginCall){run(call){try AlphaStore.create()}}
    @objc func record(_ call: CAPPluginCall){
        guard let id=call.getString("commandId"),let expected=call.getInt("expectedRevision"),let answer=call.getInt("answer") else {call.reject("invalid-intent");return}
        run(call){try AlphaStore.record(id,expected,answer)}
    }
}
