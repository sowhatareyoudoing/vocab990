import Foundation
import Capacitor

@objc(AlphaDomainPlugin)
public class AlphaDomainPlugin:CAPPlugin,CAPBridgedPlugin{
    public let identifier="AlphaDomainPlugin"
    public let jsName="AlphaDomain"
    public let pluginMethods:[CAPPluginMethod]=[
        CAPPluginMethod(name:"read",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"create",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"execute",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"lookup",returnType:CAPPluginReturnPromise),
        CAPPluginMethod(name:"backup",returnType:CAPPluginReturnPromise)
    ]
    private func run(_ call:CAPPluginCall,_ op:String,_ intent:[String:Any]?=nil){
        AlphaDomainStore.queue.async{
            do{let v=try AlphaDomainStore.handle(op,intent:intent);call.resolve(v);NSLog("ALPHA01B_ACK %@",op)}
            catch{NSLog("ALPHA01B_HOLD %@ %@",op,String(describing:error));call.reject("alpha-domain-hold")}
        }
    }
    @objc func read(_ call:CAPPluginCall){run(call,"read")}
    @objc func create(_ call:CAPPluginCall){run(call,"create")}
    @objc func backup(_ call:CAPPluginCall){run(call,"backup")}
    @objc func execute(_ call:CAPPluginCall){submit(call,"execute")}
    @objc func lookup(_ call:CAPPluginCall){submit(call,"lookup")}
    private func submit(_ call:CAPPluginCall,_ op:String){
        guard let raw=call.getString("intent"),raw.utf8.count<=4096,
              let v=(try? AlphaDomainStore.decode(raw)) as? [String:Any] else{call.reject("invalid-intent");return}
        run(call,op,v)
    }
}
