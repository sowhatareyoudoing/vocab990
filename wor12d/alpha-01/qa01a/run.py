import hashlib,json,pathlib,plistlib,sqlite3,subprocess,sys,time,uuid
APP="com.gongbuowl.wor12d.alpha01"
PIN="1146633a8a5ec3ae4167b17ebbeea9cc909d4638"
def run(*args,timeout=120):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT,timeout=timeout).strip()
def require(ok,detail):
    if not ok: raise AssertionError(detail)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify_bundle(bundle,platform):
    info=plistlib.loads((bundle/"Info.plist").read_bytes())
    require(info["CFBundleIdentifier"]==APP,"bundle ID")
    require(info["UIMainStoryboardFile"]=="Main","storyboard")
    require((bundle/"Base.lproj/Main.storyboardc").is_dir(),"compiled storyboard")
    require((bundle/"public/index.html").is_file(),"bundled page")
    require(platform in info["CFBundleSupportedPlatforms"],info["CFBundleSupportedPlatforms"])
    assets=bundle/"public/blender-assets"
    pins=json.loads(pathlib.Path("../arch-01/blender-assets/pin.json").read_text())["assets"]
    require(len(list(assets.glob("*.glb")))==len(pins)==6,"six assets")
    for a in pins:require(sha(assets/(a["id"]+".glb"))==a["sha256"],a["id"])
    require((bundle/info["CFBundleExecutable"]).is_file(),"executable missing")
if sys.argv[1]=="package":
    archive=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3])
    require(sha(archive)=="e2522f6396187dfaa1a5085a511988e804de63417e1f414c3a7d1b97e20fe69c","outer artifact SHA256")
    out.mkdir(parents=True,exist_ok=True);run("ditto","-x","-k",str(archive),str(out))
    require((out/"COMMIT.txt").read_text().strip()==PIN,"artifact commit")
    for name,digest,platform,folder in [
      ("WOR12D-Alpha-Simulator.app.zip","b5f0517461ea10931b7706432566db8c73dd3ebb7592bd1ef6a197bd16c06f4a","iPhoneSimulator","sim"),
      ("WOR12D-Alpha-Device-UNSIGNED.app.zip","44e84fcf0c152725a9a3b7c6fc4c94c088b8d8ebb069b28e85d461fe70ab75c0","iPhoneOS","device")]:
        p=out/name;require(sha(p)==digest,"inner package SHA256 "+name)
        require(digest in (out/"SHA256SUMS.txt").read_text(),"checksum manifest")
        dest=out/folder;dest.mkdir();run("ditto","-x","-k",str(p),str(dest))
        verify_bundle(dest/"App.app",platform)
    print("QA_ALPHA_PACKAGE_PASS original outer/inner hashes, commit, bundle/platform, executable, compiled storyboard, exact GLBs both packages",flush=True);sys.exit(0)
udid,original_app,qa_app=sys.argv[1:4]
def container():return pathlib.Path(run("xcrun","simctl","get_app_container",udid,APP,"data"))
def stop():run("xcrun","simctl","terminate",udid,APP)
run("xcrun","simctl","install",udid,original_app)
# Original artifact normal launch/no auto-create already proved by
# CI47648819710/job146079913465; retain its PASS, do not repeat it.
original_root=container()
partition_rel=pathlib.Path("Library/Application Support/alpha01a-synthetic-v1")
require(original_root.is_dir() and not (original_root/partition_rel).exists(),"original installation is not fresh")
run("xcrun","simctl","install",udid,qa_app)
# Installation may relocate the empty data container. Resolve the actual
# installed QA sandbox BEFORE any recorded data is created, never copy data
# or reset an existing partition to manufacture a fresh test.
root=container()
require(root.is_dir(),"QA data container missing")
part=root/partition_rel;db=part/"practice.sqlite"
require(not part.exists(),"QA test partition is not fresh after reinstall")
print("QA_ALPHA_REINSTALL_CONTEXT",json.dumps({"before":str(original_root),"after":str(root),"relocated":root!=original_root,"fresh":True}),flush=True)
print("QA_ALPHA_ORIGINAL_EVIDENCE_REUSED CI47648819710/job146079913465 package and normal launch; no recorded reinstall migration claim",flush=True)
evidence=root/"Documents/qa-alpha-a.json"
def launch(mode,*extra):
    evidence.unlink(missing_ok=True)
    pid=int(run("xcrun","simctl","launch",udid,APP,"-QA_ALPHA_MODE",mode,*extra).rsplit(":",1)[1])
    require(container()==root,"data container changed")
    deadline=time.monotonic()+110
    while time.monotonic()<deadline:
        if evidence.is_file():
            v=json.loads(evidence.read_text());print("QA_ALPHA_EVIDENCE",json.dumps(v,sort_keys=True),flush=True)
            require(v["pid"]==pid and v["mode"]==mode and v["ok"],v)
            require(v["page"].startswith("capacitor://localhost") and v["platform"]=="ios" and v["native"] and v["plugin"],"not native UI")
            stop();return v
        time.sleep(1)
    raise RuntimeError("original 110s deadline: missing evidence "+mode)
def disk():
    require(db.is_file(),"native SQLite missing")
    with sqlite3.connect(db.as_uri()+"?mode=ro",uri=True) as c:
        require(c.execute("pragma quick_check").fetchone()==("ok",),"SQLite integrity")
        meta=c.execute("select id,partition,revision from meta").fetchall()
        rows=c.execute("select seq,command,card,answer,correct from events order by seq").fetchall()
        require(c.execute("pragma user_version").fetchone()==(1,),"schema")
        require(len({r[1] for r in rows})==len(rows) and all(str(uuid.UUID(r[1]))==r[1] for r in rows),"command identity")
        return meta,rows
def check(v,n,correct,word):
    require(v["revision"]==n and v["correct"]==correct and v["word"]==word and v["utc"]=="untrusted-no-utc-evidence" and v["time"]=="synthetic-ordinal-only",v)
a=launch("write");check(a["final"],3,2,"orbit")
m,rows=disk();require(m==[(1,"alpha01a-synthetic-v1",3)] and [(r[0],*r[2:]) for r in rows]==[(1,0,0,1),(2,1,1,1),(3,2,1,0)],(m,rows))
b=launch("resume","-QA_ALPHA_PRIOR",rows[0][1]);check(b["historical"],3,2,"orbit");check(b["final"],4,2,"harbor")
m2,rows2=disk();require(m2==[(1,"alpha01a-synthetic-v1",4)] and rows2[:3]==rows and len(rows2)==4 and (rows2[3][0],*rows2[3][2:])==(4,0,1,0),(m2,rows2))
print("QA_ALPHA_RESTART_RETRY_PASS historical retry after restart, conflict/stale rejection, continued valid recording, exact retained event rows",flush=True)
# Only disposable synthetic simulator partition: hold original files intact while checking ordinary missing DB.
held=root/"qa-alpha-held-original";held.mkdir()
saved=list(part.iterdir());require(db in saved,"missing baseline")
try:
    for f in saved:f.rename(held/f.name)
    c=launch("missing")
    require(c["hold"] and not list(part.iterdir()),"missing store recreated or overwritten")
finally:
    for f in held.iterdir():
        require(not (part/f.name).exists(),"do not overwrite files")
        f.rename(part/f.name)
    held.rmdir()
d=launch("restored");check(d["final"],4,2,"harbor")
require(disk()==(m2,rows2),"restored original data differs")
require(len({x["pid"] for x in [a,b,c,d]})==4,"process identities not distinct")
print("QA_ALPHA_MISSING_HOLD_PASS missing native DB with retained partition, no reset/create; original files returned and exact event rows restored",flush=True)
print("QA_ALPHA_A_PASS four real QA app launches; original artifact package/launch evidence reused; native data preservation and historical command handling",flush=True)
