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
container = pathlib.Path(run("xcrun", "simctl", "get_app_container", udid, APP, "data"))
evidence = container / "Documents" / "qa-arch06-result.json"

def launch():
    evidence.unlink(missing_ok=True)
    print("ARCH06_SIM_LAUNCH", run("xcrun", "simctl", "launch", udid, APP), flush=True)
    deadline = time.monotonic() + 110
    while time.monotonic() < deadline:
        if evidence.is_file():
            result = json.loads(evidence.read_text())
            print("ARCH06_SIM_EVIDENCE", json.dumps(result, sort_keys=True), flush=True)
            return result
        time.sleep(1)
    raise RuntimeError("No evidence from actual WKWebView within 110 seconds")

def check(result):
    require(result.get("ok") is True, result)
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
check(first)
run("xcrun", "simctl", "terminate", udid, APP)
second = launch()
check(second)
require(first["first"]["time"]["domain"] != second["first"]["time"]["domain"], "process domain not renewed")
require(first["pid"] != second["pid"], "process not restarted")
print("ARCH06_SIM_BRIDGE_PASS 4/4 actual UI plugin calls; 2/2 launches; native process domain renewed", flush=True)
