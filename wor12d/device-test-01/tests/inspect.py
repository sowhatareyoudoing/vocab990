import pathlib,sys,plistlib,json,hashlib
from pathlib import Path
PROFILE="device-trial-synthetic-v1"
BUNDLE="com.gongbuowl.wor12d.devicetest01"
ENGINE="37b0c77ab467bd25be280d9fd14e2aa48152d97cace1eaaed6d2196da7b65d49"
def require(v,m):
    if not v:raise AssertionError(m)
if sys.argv[1]=="source":
    src=Path("ios/App/App/AppDelegate.swift").read_text()
    require("bridge.registerPluginInstance(DeviceTrialDomainPlugin())" in src,"trial registration")
    require("bridge.registerPluginInstance(AlphaDomainPlugin())" not in src and "bridge.registerPluginInstance(PlatformProofPlugin())" not in src,"foreign plugin registration")
    require("#if DEVICE_TRIAL" in src and "trial-profile-disabled-HOLD" in src and "DeviceTrialSmoke" not in src,"trial guard/smoke exclusion")
    require("com.gongbuowl.wor12d.devicetest01" in src and "device-trial-synthetic-v1" in src,"identity")
    for p in Path("ios").rglob("*.entitlements"):
        e=plistlib.loads(p.read_bytes())
        require(not any(e.get(k) for k in ("com.apple.security.application-groups","keychain-access-groups","com.apple.developer.icloud-container-identifiers","com.apple.developer.ubiquity-container-identifiers")),"shared entitlement")
    print("DEVICE_TRIAL_SOURCE_ISOLATION_PASS")
else:
    app=Path(sys.argv[1]);info=plistlib.loads((app/"Info.plist").read_bytes())
    require(info["CFBundleIdentifier"]==BUNDLE,"bundle ID")
    require((app/"Base.lproj/Main.storyboardc").is_dir(),"storyboard")
    web=app/"public";p=json.loads((web/"device-profile.json").read_text())
    require(p["bundle"]==BUNDLE and p["profile"]==PROFILE and p["clock"]=="virtual-ordinal-v1" and p["production"] is False and p["maxCommands"]==64 and p["engine"]==ENGINE,"profile")
    require(hashlib.sha256((web/"native-engine.js").read_bytes()).hexdigest()==ENGINE,"engine pin")
    require(len(list((web/"models").glob("*.glb")))==19,"GLB count")
    require(not (app/"embedded.mobileprovision").exists(),"must remain unsigned")
    print("DEVICE_TRIAL_PACKAGE_PROFILE_PASS",info.get("DTPlatformName"),info["CFBundleIdentifier"])
