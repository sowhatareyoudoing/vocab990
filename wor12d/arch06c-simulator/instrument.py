#!/usr/bin/env python3
"""Instrument generated proof app, not a replacement controller; verify exact storyboard wiring."""
from pathlib import Path
import re, xml.etree.ElementTree as ET
root=Path("ios/App/App")
p=root/"Base.lproj/Main.storyboard"
doc=ET.parse(p).getroot()
initial=doc.attrib["initialViewController"]
vc=[v for v in doc.iter("viewController") if v.attrib.get("id")==initial]
assert len(vc)==1 and vc[0].attrib.get("customClass")=="ProofViewController"
assert vc[0].attrib.get("customModule")=="App" and vc[0].attrib.get("customModuleProvider")=="target"
print("ARCH06B_GENERATED_MAIN",initial,vc[0].attrib)
p=root/"AppDelegate.swift"
s=p.read_text()
# Observe either active lifecycle. AppDelegate.window is nil in scene-based apps;
# do not conclude failure before SceneDelegate has installed its window.
s,n=re.subn(r'(func application\([^\n]*didFinishLaunchingWithOptions[^\n]*-> Bool\s*\{)',r'\1\n        NSLog("ARCH06B_APP_DID_FINISH_LAUNCHING")\n        DispatchQueue.main.async { if let root = self.window?.rootViewController { ARCH06BObserver.shared.start(root, source: "app-delegate") } }',s)
assert n==1,"AppDelegate template changed"
p.write_text(s+"\n"+Path("../arch06c-simulator/Observer.swift").read_text())

p=root/"SceneDelegate.swift"
s=p.read_text()
old="window?.makeKeyAndVisible()"
assert s.count(old)==1 and "window?.rootViewController = proof" in s
s=s.replace(old,old+'\n        NSLog("ARCH06B_SCENE_DID_CONNECT")\n        DispatchQueue.main.async { ARCH06BObserver.shared.start(self.window?.rootViewController, source: "scene-delegate") }')
p.write_text(s)
print("ARCH06B_GENERATED_SCENE uses compiled storyboard, original proxy retained")
