import json, pathlib, plistlib, re, subprocess, sys, time
APP="com.gongbuowl.wor12d.arch06proof"
def run(*args, timeout=120):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT, timeout=timeout).strip()
def require(ok, message):
    if not ok: raise AssertionError(message)
if sys.argv[1]=="select":
    devices=json.loads(run("xcrun","simctl","list","devices","available","-j"))["devices"]
    candidates=[(tuple(map(int,k.split("iOS-")[-1].split("-"))),d) for k,ds in devices.items() if ".iOS-" in k for d in ds if d.get("isAvailable") and d["name"].startswith("iPhone")]
    require(candidates,"no available iPhone simulator")
    print(max(candidates,key=lambda x:(x[0],x[1]["state"]=="Booted",x[1]["name"]))[1]["udid"])
    sys.exit(0)
udid, app=sys.argv[1:]
bundle=pathlib.Path(app)
info=plistlib.loads((bundle/"Info.plist").read_bytes())
require(info["CFBundleIdentifier"]==APP,"wrong bundle")
require(info.get("UIMainStoryboardFile")=="Main","wrong main storyboard")
manifest=info["UIApplicationSceneManifest"]
configs=manifest["UISceneConfigurations"]["UIWindowSceneSessionRoleApplication"]
require(any(c.get("UISceneDelegateClassName","").endswith(".SceneDelegate") for c in configs),"missing scene delegate")
storyboard=bundle/"Base.lproj/Main.storyboardc"
require(storyboard.is_dir() and any(storyboard.glob("*.nib")),"compiled storyboard missing")
require((bundle/"public/index.html").is_file(),"missing packaged page")
print("QA06B_COMPILED_SCENE_PASS",flush=True)
run("xcrun","simctl","install",udid,app)
print("QA06B_INSTALL_PASS",flush=True)
container=pathlib.Path(run("xcrun","simctl","get_app_container",udid,APP,"data"))
path=container/"Documents/qa06b-bridge-only.json"
def launch():
    path.unlink(missing_ok=True)
    line=run("xcrun","simctl","launch",udid,APP)
    pid=int(line.rsplit(":",1)[1].strip())
    print("QA06B_LAUNCH",pid,flush=True)
    deadline=time.monotonic()+110
    try:
        while time.monotonic()<deadline:
            if path.exists():
                result=json.loads(path.read_text())
                print("QA06B_RESULT",json.dumps(result,sort_keys=True),flush=True)
                require(result["gate"]=="native-bridge-only" and result["pid"]==pid and result["ok"],result)
                identity=result["identity"]
                require(identity["actual"]=="App.ProofViewController","wrong runtime root")
                for k in ["compiledMain","scene","keyWindow","foregroundActive","bridge","webView","qualifiedMatches","rootIsWindowController"]:
                    require(identity[k] is True,k)
                require(len(result["calls"])==2,"expected two calls")
                for call in result["calls"]:
                    require(call["page"].startswith("capacitor://localhost") and call["ready"]=="complete","page not ready")
                    require(call["platform"]=="ios" and call["native"] is True and call["plugin"] is True and call["handler"] is True,"bridge unavailable")
                    require(isinstance(call["ui"],str),"renderer status missing")
                    print("QA06B_RENDERER_OBSERVATION",json.dumps({"pid":pid,"status":call["ui"]}),flush=True)
                    probe=call["probe"]
                    for k in ["wal","full","cas","duplicateRollback","backup","reopen"]:
                        require(probe["storage"][k] is True,k)
                    require(bool(probe["storage"]["sqliteVersion"]),"SQLite version missing")
                    sample=probe["time"]
                    require(sample["status"]=="untrusted-no-utc-evidence" and bool(sample["domain"]) and sample["elapsedMs"]>=0,"time sample")
                first,second=[c["probe"]["time"] for c in result["calls"]]
                require(first["domain"]==second["domain"] and first["elapsedMs"]<=second["elapsedMs"],"same process domain")
                return result
            time.sleep(1)
        raise RuntimeError("no completed evidence within original 110 seconds")
    finally:
        try:
            logs=run("xcrun","simctl","spawn",udid,"log","show","--last","5m","--style","compact","--predicate",f'processIdentifier == {pid} AND (eventMessage CONTAINS "ARCH06B_" OR eventMessage CONTAINS "QA06B_BRIDGE_ONLY")',timeout=30)
            print("QA06B_NATIVE_LOG",logs,flush=True)
        except Exception as e:
            print("QA06B_LOG_UNAVAILABLE",str(e),flush=True)
            logs=""
        # Actual native entry and resolution markers, not just DOM output.
        if sys.exc_info()[0] is None:
            require(len(re.findall(r"ARCH06B_NATIVE_ENTER",logs))==2,"two native entries not observed")
            require(len(re.findall(r"ARCH06B_NATIVE_RESOLVE",logs))==2,"two native resolutions not observed")
            require("ARCH06B_REGISTERED App.ProofViewController" in logs,"registration missing")
            require("ARCH06B_SCENE_ROOT App.ProofViewController" in logs,"scene root missing")
            require("result-write-readback-ok" in logs,"result readback missing")
            require("ARCH06B_NATIVE_REJECT" not in logs,"native rejection")
first=launch()
run("xcrun","simctl","terminate",udid,APP)
second=launch()
require(first["pid"]!=second["pid"],"same process")
require(first["calls"][0]["probe"]["time"]["domain"]!=second["calls"][0]["probe"]["time"]["domain"],"domain not renewed")
print("QA06B_BRIDGE_ONLY_PASS 4/4 real native UI calls; 2/2 launches; renderer not a gate",flush=True)
