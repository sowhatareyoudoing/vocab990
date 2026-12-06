import Foundation
import Capacitor
import UIKit

@objc(DeviceTrialDomainPlugin)
public class DeviceTrialDomainPlugin:CAPPlugin,CAPBridgedPlugin{
    public let identifier="DeviceTrialDomainPlugin"
    public let jsName="DeviceTrialDomain"
    public let pluginMethods:[CAPPluginMethod]=[
        CAPPluginMethod(name:"read",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"create",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"execute",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"lookup",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"backup",returnType:CAPPluginReturnPromise)
    ]
    private func run(_ call:CAPPluginCall,_ op:String,_ intent:[String:Any]?=nil){
        DispatchQueue.main.async{
            #if !targetEnvironment(simulator)
            guard UIApplication.shared.isProtectedDataAvailable else{call.reject("device-protected-data-HOLD");return}
            #endif
        DeviceTrialStore.queue.async{
            do{let v=try DeviceTrialStore.handle(op,intent:intent);call.resolve(v);NSLog("DEVICE_TRIAL_ACK %@",op)}
            catch{NSLog("DEVICE_TRIAL_HOLD %@ %@",op,String(describing:error));call.reject("device-trial-hold")}
        }
        }
    }
    @objc func read(_ call:CAPPluginCall){run(call,"read")}
    @objc func create(_ call:CAPPluginCall){run(call,"create")}
    @objc func backup(_ call:CAPPluginCall){run(call,"backup")}
    @objc func execute(_ call:CAPPluginCall){submit(call,"execute")}
    @objc func lookup(_ call:CAPPluginCall){submit(call,"lookup")}
    private func submit(_ call:CAPPluginCall,_ op:String){
        guard let raw=call.getString("intent"),raw.utf8.count<=4096,
              let v=(try? DeviceTrialStore.decode(raw)) as? [String:Any] else{call.reject("invalid-intent");return}
        run(call,op,v)
    }
}
