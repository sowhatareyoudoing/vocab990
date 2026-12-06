from pathlib import Path
import xml.etree.ElementTree as ET
root=Path("ios/App/App")
doc=ET.parse(root/"Base.lproj/Main.storyboard").getroot()
initial=doc.attrib["initialViewController"]
matches=[v for v in doc.iter("viewController") if v.get("id")==initial]
assert len(matches)==1 and matches[0].get("customClass")=="ProofViewController"
assert matches[0].get("customModule")=="App" and matches[0].get("customModuleProvider")=="target"
scene=root/"SceneDelegate.swift"
s=scene.read_text()
assert "window?.rootViewController = proof" in s and 'UIStoryboard(name: "Main", bundle: nil)' in s
anchor="window?.makeKeyAndVisible()"
assert s.count(anchor)==1
# No owner observer, no AppDelegate early window access or subclass.
scene.write_text(s.replace(anchor,anchor+'\n        DispatchQueue.main.async { Independent06B.shared.start(self.window) }'))
delegate=root/"AppDelegate.swift"
with delegate.open("a") as f:
    f.write("\n"+Path("qa06b_bridge/Independent.swift").read_text())
print("QA06B_GENERATED_WIRING_PASS")
