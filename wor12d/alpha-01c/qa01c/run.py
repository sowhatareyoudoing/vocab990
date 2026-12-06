import hashlib,json,pathlib,plistlib,sqlite3,subprocess,sys,time,shutil
APP="com.gongbuowl.wor12d.alpha01c"
PIN="8315cb4d39dd350a9fbc2808f2c7a25b6a89a642"
def run(*args,timeout=120):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT,timeout=timeout).strip()
def require(ok,msg):
    if not ok:raise AssertionError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def bundle(app,platform):
    info=plistlib.loads((app/"Info.plist").read_bytes())
    require(info["CFBundleIdentifier"]==APP and platform in info["CFBundleSupportedPlatforms"],"bundle/platform")
    require((app/info["CFBundleExecutable"]).is_file() and (app/"Base.lproj/Main.storyboardc").is_dir(),"executable/storyboard")
    pub=app/"public";require((pub/"index.html").is_file(),"page")
    require(sha(pub/"native-engine.js")=="37b0c77ab467bd25be280d9fd14e2aa48152d97cace1eaaed6d2196da7b65d49","native engine")
    pins=json.loads(pathlib.Path("asset-pin.json").read_text())["assets"]
    models=pub/"models";require({x.name for x in models.glob("*.glb")}=={a["id"]+".glb" for a in pins} and len(pins)==19,"asset inventory")
    for a in pins:
        b=(models/(a["id"]+".glb")).read_bytes()
        require(len(b)==a["bytes"] and hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==a["gitBlobSha"],a["id"])
    require(sum(a["bytes"] for a in pins)==892388,"asset bytes")
    return {str(x.relative_to(pub)):sha(x) for x in pub.rglob("*") if x.is_file()}
if sys.argv[1]=="package":
    archive,out=map(pathlib.Path,sys.argv[2:4])
    require(sha(archive)=="ccb057082873dabc45df0c8c45577f3ca1da33650b35f6d14407bc45807b5313","outer artifact")
    out.mkdir(parents=True,exist_ok=True);run("ditto","-x","-k",str(archive),str(out))
    require((out/"COMMIT.txt").read_text().strip()==PIN,"commit")
    sums={line.split()[1].lstrip("*"):line.split()[0] for line in (out/"SHA256SUMS.txt").read_text().splitlines() if line.strip()}
    names=[("WOR12D-AlphaC-Simulator.app.zip","iPhoneSimulator","sim"),("WOR12D-AlphaC-Device-UNSIGNED.app.zip","iPhoneOS","device")]
    require(set(sums)=={n[0] for n in names},"manifest inventory")
    require(sums[names[0][0]]=="cb05e3103d63448cc739574c9780dbc7f43dfb3b0f1442e3da62374661366361","original simulator hash")
    for name,platform,folder in names:
        require(sha(out/name)==sums[name],"inner hash "+name)
        dst=out/folder;dst.mkdir();run("ditto","-x","-k",str(out/name),str(dst))
        bundle(dst/"App.app",platform)
    print("QA_C_PACKAGE_PASS outer/inner hashes, commit, both platform bundles, engine, 19/19 assets each; 892388 bytes per bundle",flush=True);sys.exit(0)
udid,orig,qa,out=sys.argv[1:5];orig=pathlib.Path(orig);qa=pathlib.Path(qa);out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
require(bundle(orig,"iPhoneSimulator")==bundle(qa,"iPhoneSimulator"),"QA web payload differs from original")
print("QA_C_WEB_PAYLOAD_IDENTICAL",flush=True)
def container():return pathlib.Path(run("xcrun","simctl","get_app_container",udid,APP,"data"))
def stop():run("xcrun","simctl","terminate",udid,APP)
rel=pathlib.Path("Library/Application Support/alpha01-test-only-v1")
run("xcrun","simctl","install",udid,str(orig));before=container()
require(not (before/rel).exists(),"original not fresh")
print("QA_C_ORIGINAL_LAUNCH",run("xcrun","simctl","launch",udid,APP),flush=True)
time.sleep(12);stop();require(not (container()/rel).exists(),"normal launch created store")
run("xcrun","simctl","install",udid,str(qa));root=container()
require(root.is_dir() and not (root/rel).exists(),"QA partition not fresh")
print("QA_C_REINSTALL_CONTEXT",json.dumps({"relocated":root!=before,"fresh":True}),flush=True)
db=root/rel/"journal.sqlite";evidence=root/"Documents/qa-alpha-c.json"
def launch(mode):
    evidence.unlink(missing_ok=True)
    pid=int(run("xcrun","simctl","launch",udid,APP,"-QA_ALPHA_C_MODE",mode).rsplit(":",1)[1])
    require(container()==root,"ordinary relaunch changed container")
    deadline=time.monotonic()+110
    try:
        while time.monotonic()<deadline:
            if evidence.is_file():
                v=json.loads(evidence.read_text());(out/(mode+".json")).write_text(json.dumps(v,ensure_ascii=False))
                require(v["pid"]==pid and v["mode"]==mode and v["ok"],v)
                require(v["page"].startswith("capacitor://localhost") and v["platform"]=="ios" and v["native"] and v["plugin"],"not actual native UI")
                print("QA_C_PHASE",mode,pid,v["final"]["revision"],v["final"]["events"],v["final"]["world"]["credits"],len(v["final"]["world"]["buildings"]),flush=True)
                stop();return v
            time.sleep(1)
        raise RuntimeError("110s original deadline "+mode)
    finally:
        try:
            log=run("xcrun","simctl","spawn",udid,"log","show","--last","5m","--style","compact","--predicate",f'processIdentifier == {pid} AND (eventMessage CONTAINS "QA_ALPHA_C" OR eventMessage CONTAINS "ALPHA01B_")',timeout=30)
            print(log[-12000:],flush=True)
        except Exception as e:print("QA_C_LOG_UNAVAILABLE",str(e),flush=True)
def disk():
    require(db.is_file(),"journal missing")
    c=sqlite3.connect(db.as_uri()+"?mode=ro",uri=True)
    try:
        require(c.execute("pragma quick_check").fetchone()==("ok",),"quick_check")
        return list(c.iterdump())
    finally:c.close()
def projection(v):return {k:x for k,x in v.items() if k not in ("receipt","duplicate")}
a=launch("first");require(a["mid"]["revision"]==18 and a["mid"]["events"]==5 and a["mid"]["world"]["credits"]==5 and a["mid"]["pending"],"mid state")
require(json.loads(a["backup"])["head"]==a["mid"]["head"],"mid backup")
mid=disk();require(mid,"mid native rows")
b=launch("resume")
require(projection(a["mid"])==projection(b["initial"]) and a["backup"]==b["midBackup"],"pending reopen/backup mismatch")
require(b["built"]["revision"]==32 and b["built"]["events"]==10 and b["built"]["world"]["credits"]==0 and len(b["built"]["world"]["buildings"])==7,"build")
require(b["duplicate"]["receipt"]==b["built"]["receipt"] and projection(b["duplicate"])==projection(b["built"]),"build duplicate")
rows=disk()
c=launch("final")
require(len({a["pid"],b["pid"],c["pid"]})==3,"distinct PIDs")
require(projection(b["built"])==projection(c["initial"])==projection(c["final"]) and c["duplicate"]["receipt"]==b["built"]["receipt"] and c["denied"],"reopen/rejected build")
require(b["backup"]==c["backup"] and rows==disk(),"final backup/native rows changed")
recalls=a["recalls"]+b["recalls"];require(len(recalls)==10,"recall count")
for i,x in enumerate(recalls):
    f=x["state"];e=x["receipt"]["command"]["event"];require(f["reps"]==1 and f["last"]==e["occurredAtMs"] and x["receipt"]["acceptedAtMs"]-f["last"]==20 and f["lastGrade"]==("again" if i==0 else "good"),"FSRS")
for suffix in ("","-wal","-shm"):
    src=pathlib.Path(str(db)+suffix)
    if src.exists():shutil.copy2(src,out/("native.sqlite"+suffix))
(out/"native-backup.json").write_bytes(b["backup"].encode())
print("QA_C_INDEPENDENT_PASS pending resume, 10 recalls, FSRS, 10 credits, 1 build, duplicate and second build denial, three launches, exact backup/native rows; SHA",sha(out/"native-backup.json"),flush=True)
