import {readFileSync,appendFileSync,writeFileSync} from "node:fs";
const app=new URL("ios/App/App/",import.meta.url),delegate=new URL("AppDelegate.swift",app);
const controller=`import UIKit
import Capacitor
public class DeviceTrialViewController: CAPBridgeViewController {
    override public func capacitorDidLoad(){
        super.capacitorDidLoad()
        guard let bridge=bridge else{return}
        bridge.registerPluginInstance(DeviceTrialDomainPlugin())
    }
}
`;
appendFileSync(delegate,"\n"+controller+"\n"+["TrialSQL.swift","DeviceTrialStore.swift","DeviceTrialDomainPlugin.swift"].map(p=>readFileSync(new URL("native/"+p,import.meta.url),"utf8")).join("\n"));
const storyboard=new URL("Base.lproj/Main.storyboard",app);
let s=readFileSync(storyboard,"utf8");
const old=/customClass="CAPBridgeViewController"\s+customModule="Capacitor"(?:\s+customModuleProvider="target")?/g;
if([...s.matchAll(old)].length!==1)throw Error("storyboard-template");
s=s.replace(old,'customClass="DeviceTrialViewController" customModule="App" customModuleProvider="target"');
writeFileSync(storyboard,s);
if ((s.match(/customClass="DeviceTrialViewController" customModule="App" customModuleProvider="target"/g)||[]).length!==1)throw Error("controller-wiring");
console.log("ARCH06B_STORYBOARD_GENERATED DeviceTrialViewController module App");

// Capacitor 8.6.3 SPM scene template constructs a base controller directly,
// bypassing Main.storyboard's custom controller. Use the actual compiled
// initial storyboard controller, never an unregistered fallback.
const scene=new URL("SceneDelegate.swift",app);
let sc=readFileSync(scene,"utf8");
const rootAssignment="window?.rootViewController = CAPBridgeViewController()";
if(sc.split(rootAssignment).length!==2)throw Error("scene-root-template");
sc=sc.replace(rootAssignment,`guard let proof = UIStoryboard(name: "Main", bundle: nil).instantiateInitialViewController() as? DeviceTrialViewController else {
            fatalError("ARCH06B unexpected storyboard initial controller")
        }
        window?.rootViewController = proof
        NSLog("ARCH06B_SCENE_ROOT %@", NSStringFromClass(type(of: proof)))`);
writeFileSync(scene,sc);
console.log("ARCH06B_SCENE_GENERATED compiled Main storyboard initial controller");
