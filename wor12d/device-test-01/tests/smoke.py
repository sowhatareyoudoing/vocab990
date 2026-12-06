#!/usr/bin/env python3
import json,pathlib,subprocess,sys,time,shutil,hashlib
APP="com.gongbuowl.wor12d.devicetest01"
def run(*args,timeout=120):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT,timeout=timeout).strip()
def require(ok,detail):
    if not ok: raise AssertionError(detail)
if sys.argv[1]=="select":
    runtimes=json.loads(run("xcrun","simctl","list","devices","available","-j"))["devices"]
    devices=[(tuple(map(int,r.split("iOS-")[-1].split("-"))),d) for r,ds in runtimes.items() if ".iOS-" in r for d in ds if d.get("isAvailable") and d["name"].startswith("iPhone")]
    require(devices,"no iPhone simulator")
    print(max(devices,key=lambda x:(x[0],x[1]["state"]=="Booted",x[1]["name"]))[1]["udid"]);sys.exit(0)
udid,app,out=sys.argv[1:4]
out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
run("xcrun","simctl","install",udid,app)
def container():return pathlib.Path(run("xcrun","simctl","get_app_container",udid,APP,"data"))
original=container()
evidence=original/"Documents"/"device-trial-smoke.json"
def launch(mode):
    evidence.unlink(missing_ok=True)
    response=run("xcrun","simctl","launch",udid,APP,"-DEVICE_TRIAL_SMOKE_"+mode.upper())
    pid=int(response.rsplit(":",1)[1].strip())
    require(container()==original,"container changed")
    deadline=time.monotonic()+110
    try:
        while time.monotonic()<deadline:
            if evidence.is_file():
                result=json.loads(evidence.read_text())
                summary={k:v for k,v in result.items() if k not in ("backup","recalls","built","duplicate","beforeBuild","created","final","initial")}
                print("DEVICE_TRIAL_EVIDENCE",json.dumps(summary,sort_keys=True),flush=True)
                require(result["pid"]==pid and result["mode"]==mode,"stale evidence")
                require(result.get("ok") is True,result)
                require(result["page"].startswith("capacitor://localhost") and result["platform"]=="ios" and result["plugin"],"not actual native UI")
                (out/(mode+".json")).write_text(json.dumps(result,ensure_ascii=False),encoding="utf-8")
                return result
            time.sleep(1)
        raise RuntimeError("original 110s deadline: no UI evidence")
    finally:
        try:
            logs=run("xcrun","simctl","spawn",udid,"log","show","--last","5m","--style","compact","--predicate",f'processIdentifier == {pid} AND (eventMessage CONTAINS "ALPHA" OR eventMessage CONTAINS "ARCH06B")',timeout=30)
            print(logs[-24000:],flush=True)
        except Exception as e:print("DEVICE_TRIAL_LOG_UNAVAILABLE",str(e),flush=True)
def check(v,rev,events,credits,buildings):
    require(v["status"]=="ready" and v["profile"]=="device-trial-synthetic-v1" and v["partition"]=="device-trial-synthetic-v1" and v["revision"]==rev and v["events"]==events and v["world"]["credits"]==credits and len(v["world"]["buildings"])==buildings and v["time"]=="virtual-ordinal-v1" and v["utc"]=="untrusted-no-utc-evidence",v)
first=launch("write")
require(all(k in first for k in ("home","lexicon","practice","stats","world")),"four tabs and practice evidence")
check(first["created"],0,0,0,6);check(first["beforeBuild"],31,10,10,6);check(first["built"],32,10,0,7);check(first["duplicate"],32,10,0,7)
require(first["duplicate"]["duplicate"] is True and first["duplicate"]["receipt"]==first["built"]["receipt"],"original build receipt")
for i,x in enumerate(first["recalls"]):
    require(x["events"]==x["credits"]==i+1,"credit")
    require(x["state"]["reps"]==1 and x["state"]["last"]==x["receipt"]["command"]["event"]["occurredAtMs"] and x["receipt"]["acceptedAtMs"]-x["state"]["last"]==20,"FSRS/time")
    require(x["state"]["lastGrade"]==("again" if i==0 else "good"),"grade")
db=original/"Library"/"Application Support"/"device-trial-synthetic-v1"/"journal.sqlite"
require(db.is_file() and db.stat().st_size>0,"native journal missing")
run("xcrun","simctl","terminate",udid,APP)
second=launch("reopen")
require(first["pid"]!=second["pid"],"process not restarted")
require(all(k in second for k in ("home","stats","world")),"reopened tabs")
check(second["initial"],32,10,0,7);check(second["final"],32,10,0,7)
require(second["initial"]["head"]==first["built"]["head"] and second["reopenedReceipt"]==first["built"]["receipt"] and second["backup"]==first["backup"],"reopen parity")
print("DEVICE_TRIAL_NATIVE_PASS 10 recalls, FSRS, 10 credits, 1 research build, verified original retry, actual relaunch, exact backup",flush=True)
run("xcrun","simctl","terminate",udid,APP)
for suffix in ("","-wal","-shm"):
    src=pathlib.Path(str(db)+suffix)
    if src.exists():shutil.copy2(src,out/("native.sqlite"+suffix))
envelope=json.loads(first["backup"])
require(envelope["profile"]=="device-trial-synthetic-v1" and envelope["clock"]=="virtual-ordinal-v1" and envelope["utc"]=="untrusted-no-utc-evidence" and envelope["format"]==502 and envelope["head"]==first["built"]["head"],"tagged backup")
require(envelope["engine"]=="37b0c77ab467bd25be280d9fd14e2aa48152d97cace1eaaed6d2196da7b65d49" and envelope["fixture"]=="72b853a45ebd1e4ea40293e2edb89d2da2c1886f7ad496db773a7d7ed3c9dabd","backup pins")
payload=envelope["payload"].encode("utf-8")
require(hashlib.sha256(payload).hexdigest()==envelope["payloadSHA256"],"payload hash")
(out/"trial-envelope.json").write_bytes(first["backup"].encode("utf-8"))
(out/"native-backup.json").write_bytes(payload) # CI oracle only, no application import
support=db.parent.parent
require(not (support/"alpha01-test-only-v1").exists() and (db.parent/"profile.marker").is_file() and (support/"device-trial-simulator-install.marker").is_file(),"isolated synthetic directory")
# Ordinary missing-file fault; preserve original bytes, do not create a replacement.
saved=db.with_name("journal.sqlite.qa-preserved")
original_bytes=db.read_bytes()
db.rename(saved)
try:
    blocked=launch("hold")
    require(blocked.get("hold") is True and not db.exists(),"missing file replaced")
    run("xcrun","simctl","terminate",udid,APP)
finally:
    require(not db.exists(),"unexpected new database; preserve both")
    saved.rename(db)
require(db.read_bytes()==original_bytes,"original bytes changed")
print("DEVICE_TRIAL_ISOLATION_PASS separate profile/partition, foreign plugins absent, missing DB HOLD, original bytes preserved",flush=True)
print("DEVICE_TRIAL_BACKUP_SHA",hashlib.sha256(first["backup"].encode("utf-8")).hexdigest(),flush=True)
require(first["graphics"]==second["graphics"]=="ready" and all(x["graphicsText"].startswith("GLB 19/19") for x in (first,second)),"separate renderer startup HOLD")
print("DEVICE_TRIAL_RENDER_PASS GLB19/19 both launches",flush=True)
