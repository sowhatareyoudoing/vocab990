#!/usr/bin/env python3
import json, pathlib, subprocess, sys, time
APP="com.gongbuowl.wor12d.alpha01"
def run(*args,timeout=120):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT,timeout=timeout).strip()
def require(ok,detail):
    if not ok: raise AssertionError(detail)
if sys.argv[1]=="select":
    runtimes=json.loads(run("xcrun","simctl","list","devices","available","-j"))["devices"]
    devices=[(tuple(map(int,r.split("iOS-")[-1].split("-"))),d) for r,ds in runtimes.items() if ".iOS-" in r for d in ds if d.get("isAvailable") and d["name"].startswith("iPhone")]
    require(devices,"no iPhone simulator")
    print(max(devices,key=lambda x:(x[0],x[1]["state"]=="Booted",x[1]["name"]))[1]["udid"]);sys.exit(0)
udid,app=sys.argv[1:3]
run("xcrun","simctl","install",udid,app)
def container():return pathlib.Path(run("xcrun","simctl","get_app_container",udid,APP,"data"))
original=container()
evidence=original/"Documents"/"alpha-smoke.json"
def launch(mode):
    evidence.unlink(missing_ok=True)
    response=run("xcrun","simctl","launch",udid,APP,"-ALPHA_SMOKE_"+mode.upper())
    pid=int(response.rsplit(":",1)[1].strip())
    require(container()==original,"container changed")
    deadline=time.monotonic()+110
    try:
        while time.monotonic()<deadline:
            if evidence.is_file():
                result=json.loads(evidence.read_text());print("ALPHA_SMOKE_EVIDENCE",json.dumps(result,sort_keys=True),flush=True)
                require(result["pid"]==pid and result["mode"]==mode,"stale evidence")
                require(result.get("ok") is True,result)
                require(result["page"].startswith("capacitor://localhost") and result["platform"]=="ios" and result["plugin"],"not actual native UI")
                return result
            time.sleep(1)
        raise RuntimeError("original 110s deadline: no UI evidence")
    finally:
        try:
            logs=run("xcrun","simctl","spawn",udid,"log","show","--last","5m","--style","compact","--predicate",f'processIdentifier == {pid} AND (eventMessage CONTAINS "ALPHA_" OR eventMessage CONTAINS "ARCH06B")',timeout=30)
            print(logs[-20000:],flush=True)
        except Exception as e:print("ALPHA_LOG_UNAVAILABLE",str(e),flush=True)
def check(v,rev,correct):
    require(v["status"]=="ready" and v["partition"]=="alpha01a-synthetic-v1" and v["revision"]==rev and v["correct"]==correct and v["time"]=="synthetic-ordinal-only" and v["utc"]=="untrusted-no-utc-evidence",v)
first=launch("write")
check(first["created"],0,0);check(first["first"],1,1);check(first["retry"],1,1);require(first["retry"]["duplicate"] is True,"retry")
check(first["second"],2,1);check(first["final"],2,1)
db=original/"Library"/"Application Support"/"alpha01a-synthetic-v1"/"practice.sqlite"
require(db.is_file() and db.stat().st_size>0,"native file missing")
run("xcrun","simctl","terminate",udid,APP)
second=launch("reopen")
require(first["pid"]!=second["pid"],"process not restarted")
check(second["initial"],2,1);check(second["final"],2,1)
print("ALPHA01A_PERSISTENCE_PASS actual DOM create, two answers, exact retry, same DB and new process readback",flush=True)
require(first["graphics"]==second["graphics"]=="ready" and all(x["graphicsText"].startswith("GLB 6/6") for x in (first,second)),"separate renderer startup HOLD")
print("ALPHA01A_RENDER_PASS GLB6/6 both launches",flush=True)
