"""Build and independently read back the two approved BUG-UI-004 static archives."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from zipfile import ZipFile, ZipInfo

BASE = "e19e4a8e3b5300d8e8853c403e32cb64c379b3dc"
CANDIDATE = "9ccff7ee57088c238e7ebcc8abd11c24d9fe816c"
FILES = ("index.html", "data-safety.js", "sw.js", "manifest.webmanifest", "icon.svg")
RELEASES = {BASE: "v3.4.1-stability-1", CANDIDATE: "v3.4.1-ui004-1"}
APPROVED = {
    BASE: (
        "d4bb0290b9f0df0b532ff32be1fd66f7a35b6aef7ee381160cea998cb7b26952",
        "dae6029c052b3923de0a51f0da4222c98958ed11332c4455e7e39486e402ee89",
        "13cc5418010bf9aff5f005a0f08b6a59d08c356f78cab856a03301bb4ea09577",
    ),
    CANDIDATE: (
        "814d8305e190239a3794afea0b577cb75d0d0a9f2d4915794fa15c54b0547e41",
        "2032c6dedbc5a8ea2d5ef98c6bb6a2b1de817fc3c0926728b640861cd8ef2d5c",
        "643a07710097512ba9537ee51bc47d86c4cd75765008a4548ce07beff585b160",
    ),
}
SHARED = ("24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7",
          "5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def source(sha):
    data = {f: subprocess.check_output(["git", "cat-file", "blob", sha + ":" + f]) for f in FILES}
    hashes = {f: digest(data[f]) for f in FILES}
    if tuple(hashes.values()) != APPROVED[sha] + SHARED:
        raise ValueError("Unapproved runtime bytes " + sha)
    line = re.search(rb"^const ASSET_HASHES=(\{[^\n]+\});$", data["sw.js"], re.M)
    if not line or json.loads(line[1]) != {f: hashes[f] for f in FILES if f != "sw.js"}:
        raise ValueError("Service worker pins differ")
    for f in FILES[:3]:
        if RELEASES[sha].encode() not in data[f]:
            raise ValueError("Release identity mismatch " + f)
    return data


def build(out):
    sources = {sha: source(sha) for sha in RELEASES}
    old = sources[BASE]["data-safety.js"]
    if old.replace(RELEASES[BASE].encode(), RELEASES[CANDIDATE].encode()) != sources[CANDIDATE]["data-safety.js"]:
        raise ValueError("Storage implementation differs beyond release marker")
    out.mkdir(parents=True, exist_ok=False)
    manifest = {"status": "BUILD ONLY / HOLD", "archives": []}
    for sha, files in sources.items():
        archive = out / (RELEASES[sha] + ".zip")
        with ZipFile(archive, "x") as z:
            for name, data in files.items():
                entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                z.writestr(entry, data)
        with ZipFile(archive) as z:
            if tuple(z.namelist()) != FILES or any(z.read(f) != files[f] for f in FILES):
                raise ValueError("Archive readback mismatch")
        manifest["archives"].append({"commit": sha, "release": RELEASES[sha], "zip": archive.name,
                                    "sha256": digest(archive.read_bytes()),
                                    "files": {f: digest(files[f]) for f in FILES}})
    m = out / "SHA256-MANIFEST.json"
    m.write_bytes((json.dumps(manifest, indent=2) + "\n").encode())
    print(digest(m.read_bytes()), m.name)
    for item in manifest["archives"]:
        print(item["sha256"], item["zip"])


if __name__ == "__main__":
    build(Path(sys.argv[1]))
