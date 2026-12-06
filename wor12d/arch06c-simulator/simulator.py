#!/usr/bin/env python3
"""Actual simulator execution evidence, no mock plugin or direct Swift probe."""
import json, pathlib, subprocess, time, sys

APP = "com.gongbuowl.wor12d.arch06proof"
def run(*args, timeout=120):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT, timeout=timeout).strip()

def require(ok, reason):
    if not ok:
        raise AssertionError(reason)

if sys.argv[1] == "select":
    devices = json.loads(run("xcrun", "simctl", "list", "devices", "available", "-j"))["devices"]
    candidates = [(tuple(int(x) for x in runtime.split("iOS-")[-1].split("-")), d)
                  for runtime, entries in devices.items() if ".iOS-" in runtime
                  for d in entries if d.get("isAvailable") and d["name"].startswith("iPhone")]
    if not candidates:
        print("ARCH06_SIMULATOR_BLOCKED: no available iPhone simulator", file=sys.stderr)
        sys.exit(2)
    _, device = max(candidates, key=lambda item: (item[0], item[1]["state"] == "Booted", item[1]["name"]))
    print(device["udid"])
    sys.exit(0)

udid, app_path = sys.argv[1:3]
run("xcrun", "simctl", "install", udid, app_path)
print("ARCH06_QA_INSTALL_OK", flush=True)

def paths():
    container = pathlib.Path(run("xcrun", "simctl", "get_app_container", udid, APP, "data"))
    return container / "Documents" / "qa-arch06-result.json", container / "Documents" / "qa-arch06-stage.json"

def diagnostics(pid, stage):
    print("ARCH06_QA_DIAGNOSTICS", "pid", pid, "stage", str(stage), flush=True)
    if stage.is_file():
        print("ARCH06_QA_LAST_STAGE", stage.read_text(), flush=True)
    try:
        logs = run("xcrun", "simctl", "spawn", udid, "log", "show", "--last", "5m", "--style", "compact",
                   "--predicate", f'processIdentifier == {pid} AND (eventMessage CONTAINS "ARCH06B" OR eventMessage CONTAINS "ARCH06_QA" OR eventMessage CONTAINS "Capacitor" OR eventMessage CONTAINS "WebView" OR eventMessage CONTAINS "WebContent" OR eventMessage CONTAINS "JavaScript" OR eventMessage CONTAINS "PlatformProof" OR messageType == 16 OR messageType == 17)', timeout=30)
        print("ARCH06_QA_APP_LOG", "\n".join(logs.splitlines()[-180:]), flush=True)
    except Exception as e:
        print("ARCH06_QA_LOG_UNAVAILABLE", str(e), flush=True)
    try:
        ls = run("xcrun", "simctl", "spawn", udid, "launchctl", "list", timeout=20)
        print("ARCH06_QA_PROCESS", [x for x in ls.splitlines() if APP in x], flush=True)
    except Exception as e:
        print("ARCH06_QA_PROCESS_STATUS_UNAVAILABLE", str(e), flush=True)

def launch():
    evidence, stage = paths()
    evidence.unlink(missing_ok=True)
    stage.unlink(missing_ok=True)
    response = run("xcrun", "simctl", "launch", udid, APP)
    print("ARCH06_SIM_LAUNCH", response, flush=True)
    pid = int(response.rsplit(":", 1)[1].strip())
    actual_evidence, actual_stage = paths()
    print("ARCH06_QA_CONTAINER", str(actual_evidence.parent), "same", actual_evidence == evidence, flush=True)
    require(actual_evidence == evidence, "app data container changed after launch")
    deadline = time.monotonic() + 110
    seen = 0
    result = None
    try:
        while time.monotonic() < deadline:
            if stage.is_file():
                report = json.loads(stage.read_text())
                require(report["pid"] == pid, "stale stage evidence")
                rows = report["stages"]
                for row in rows[seen:]:
                    print("ARCH06_QA_STAGE_FILE", json.dumps(row, sort_keys=True), flush=True)
                seen = len(rows)
                if evidence.is_file() and any(row["stage"] == "result-write-readback-ok" for row in rows):
                    result = json.loads(evidence.read_text())
                    print("ARCH06_SIM_EVIDENCE", json.dumps(result, sort_keys=True), flush=True)
                    require(result["pid"] == pid, "evidence PID differs from launched app")
                    check(result)
                    return result
                if any(row["stage"] == "result-write-failed" for row in rows):
                    raise RuntimeError("Native evidence file write failed")
            time.sleep(1)
        raise RuntimeError("No completed WKWebView evidence within original 110 seconds")
    finally:
        diagnostics(pid, stage)

def check(result):
    require(result.get("ok") is True,result)
    identity=result["identity"]
    require(identity["actual"]==identity["expected"]=="App.ProofViewController" and identity["qualifiedMatches"] and identity["compiledMain"], "wrong root")
    require(result["platform"]=="ios" and result["native"] is True and result["page"].startswith("capacitor://localhost"),"not actual iOS local page")
    expected={"events":10,"credits":0,"buildings":7,"mode":"memory-only"}
    require(result["learned"]==expected and result["after"]==expected,"domain state mismatch")
    for name in ("wal","full","cas","duplicateRollback","backup","reopen"):
        require(result["probe"]["storage"].get(name) is True,name)
    require(result["probe"]["storage"].get("sqliteVersion"),"sqlite-version")
    require(result["probe"]["time"]["status"]=="untrusted-no-utc-evidence","clock")
    require(result["probe"]["time"]["domain"] and result["probe"]["time"]["elapsedMs"]>=0,"sample")
    print("ARCH06C_ISOLATION", "PASS" if result["failedBeforeLearning"] else "NOT_RUN", "actual UI learning/native probe, preserved memory state",flush=True)
    print("ARCH06C_RENDER_START",result["initial"],result["initialText"],flush=True)
    print("ARCH06C_RENDER_RECOVERY",result["recovery"],result["recoveryText"],flush=True)
    require(result["initial"]=="ready" and result["initialText"].startswith("GLB 6/6"),"natural startup failure retained")
    require(result["induced"] and result["failedBeforeLearning"] and not result["lossUnavailable"],"actual context loss not demonstrated")
    require(result["recovery"]=="ready" and result["recoveryText"].startswith("GLB 6/6") and result["canvasCount"]==1,"fresh rendering failed")
    print("ARCH06C_SIM_RENDER_PASS actual initial GLB6/6, context loss, learning and native SQLite probe, retry GLB6/6",flush=True)
launch()
