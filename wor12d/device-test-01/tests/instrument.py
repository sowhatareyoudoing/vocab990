from pathlib import Path
root=Path("ios/App/App")
p=root/"AppDelegate.swift"
p.write_text(p.read_text()+"\n"+Path("native/DeviceTrialSmoke.swift").read_text())
p=root/"SceneDelegate.swift";s=p.read_text()
old="window?.makeKeyAndVisible()"
assert s.count(old)==1
s=s.replace(old,old+"""
        #if DEBUG && targetEnvironment(simulator)
        DispatchQueue.main.async { DeviceTrialSmoke.shared.start(self.window?.rootViewController) }
        #endif
""")
p.write_text(s)
