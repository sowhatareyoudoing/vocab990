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
    require(result.get("ok") is True, result)
    identity = result["identity"]
    require(identity["actual"] == identity["expected"] == "App.ProofViewController", "wrong runtime root")
    require(identity["qualifiedMatches"] is True and identity["compiledMain"] is True, "class/bundle wiring")
    require(identity["lifecycle"] in ("scene-delegate", "app-delegate"), "unknown lifecycle")
    require(result.get("platform") == "ios" and result.get("native") is True, "not a native iOS result")
    require(result.get("page", "").startswith("capacitor://localhost"), "unexpected app page")
    require(result.get("ui", "").startswith("GLB 6/6"), "bundled UI failed to initialize")
    for k in ("first", "second"):
        probe = result[k]
        for name in ("wal", "full", "cas", "duplicateRollback", "backup", "reopen"):
            require(probe["storage"].get(name) is True, f"{k}: {name}")
        require(bool(probe["storage"].get("sqliteVersion")), "SQLite version missing")
        require(probe["time"]["status"] == "untrusted-no-utc-evidence", "unexpected clock authority")
        require(bool(probe["time"]["domain"]) and probe["time"]["elapsedMs"] >= 0, "bad process sample")
    require(result["first"]["time"]["domain"] == result["second"]["time"]["domain"], "process domain changed")
    require(result["second"]["time"]["elapsedMs"] >= result["first"]["time"]["elapsedMs"], "elapsed clock regressed")
    require(isinstance(result.get("pid"), int) and result["pid"] > 0, "missing native process id")

first = launch()
run("xcrun", "simctl", "terminate", udid, APP)
second = launch()
require(first["first"]["time"]["domain"] != second["first"]["time"]["domain"], "process domain not renewed")
require(first["pid"] != second["pid"], "process not restarted")
print("ARCH06B_SIM_BRIDGE_PASS 4/4 actual UI plugin calls; 2/2 launches; native process domain renewed", flush=True)
