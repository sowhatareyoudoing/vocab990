import {readFileSync,appendFileSync,writeFileSync} from "node:fs";
const app=new URL("ios/App/App/",import.meta.url);
const delegate=new URL("AppDelegate.swift",app);
appendFileSync(delegate,"\n"+readFileSync(new URL("native/PlatformProbe.swift",import.meta.url),"utf8")+"\n"+readFileSync(new URL("native/Bridge.swift",import.meta.url),"utf8"));
const storyboard=new URL("Base.lproj/Main.storyboard",app);
let s=readFileSync(storyboard,"utf8");
const old=/customClass="CAPBridgeViewController"\s+customModule="Capacitor"(?:\s+customModuleProvider="target")?/g;
if([...s.matchAll(old)].length!==1)throw Error("storyboard-template");
s=s.replace(old,'customClass="ProofViewController" customModule="App" customModuleProvider="target"');
writeFileSync(storyboard,s);
if ((s.match(/customClass="ProofViewController" customModule="App" customModuleProvider="target"/g)||[]).length!==1)throw Error("controller-wiring");
console.log("ARCH06B_STORYBOARD_GENERATED ProofViewController module App");

// Capacitor 8.6.3 SPM scene template constructs a base controller directly,
// bypassing Main.storyboard's custom controller. Use the actual compiled
// initial storyboard controller, never an unregistered fallback.
const scene=new URL("SceneDelegate.swift",app);
let sc=readFileSync(scene,"utf8");
const rootAssignment="window?.rootViewController = CAPBridgeViewController()";
if(sc.split(rootAssignment).length!==2)throw Error("scene-root-template");
sc=sc.replace(rootAssignment,`guard let proof = UIStoryboard(name: "Main", bundle: nil).instantiateInitialViewController() as? ProofViewController else {
            fatalError("ARCH06B unexpected storyboard initial controller")
        }
        window?.rootViewController = proof
        NSLog("ARCH06B_SCENE_ROOT %@", NSStringFromClass(type(of: proof)))`);
writeFileSync(scene,sc);
console.log("ARCH06B_SCENE_GENERATED compiled Main storyboard initial controller");
