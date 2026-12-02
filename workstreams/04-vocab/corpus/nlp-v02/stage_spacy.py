"""Acquisition-only preflight. No model import, no test data and no output of model files.
Run only in the dedicated approved CI job; wheel metadata and digests are the sole log output.
"""
import email, hashlib, json, os, pathlib, subprocess, sys, tempfile, urllib.request, zipfile

URL="https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
REF_SHA="1932429db727d4bff3deed6b34cfc05df17794f4a52eeb26cf8928f7c1a0fb85"
def sha(path):
    with path.open("rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
def metadata(path):
    with zipfile.ZipFile(path) as z:
        names=[n for n in z.namelist() if n.endswith(".dist-info/METADATA")]
        if len(names)!=1: raise ValueError("wheel metadata ambiguity")
        m=email.message_from_bytes(z.read(names[0]))
    return {"name":m["Name"],"version":m["Version"],"file":path.name,"sha256":sha(path),"bytes":path.stat().st_size,"licenseMetadata":m["License-Expression"] or m["License"],"requiresDist":m.get_all("Requires-Dist",[])}
def main():
    if len(sys.argv)!=1 or sys.version_info[:3]!=(3,11,9): raise SystemExit("fixed Python 3.11.9 acquisition-only preflight")
    with tempfile.TemporaryDirectory(prefix="voc03-model-stage-") as tmp:
        p=pathlib.Path(tmp); wheel=p/"en_core_web_sm-3.8.0-py3-none-any.whl"
        # Fetch only the publisher URL, then verify the previously observed release size.
        with urllib.request.urlopen(URL,timeout=45) as response, wheel.open("wb") as f:
            total=0
            while chunk:=response.read(65536):
                total+=len(chunk)
                if total>12806118: raise ValueError("unexpected model size")
                f.write(chunk)
        if wheel.stat().st_size!=12806118 or sha(wheel)!=REF_SHA: raise ValueError("model checksum/size differs from recorded reference")
        env={**os.environ,"PIP_CONFIG_FILE":os.devnull,"PIP_DISABLE_PIP_VERSION_CHECK":"1"}
        for k in ["PIP_EXTRA_INDEX_URL","PIP_INDEX_URL","PIP_TRUSTED_HOST","PIP_FIND_LINKS"]:
            env.pop(k,None)
        subprocess.run([sys.executable,"-m","pip","download","--only-binary=:all:","--no-cache-dir","--index-url","https://pypi.org/simple","--dest",tmp,"spacy==3.8.7"],env=env,check=True,timeout=240)
        rows=sorted((metadata(x) for x in p.glob("*.whl")),key=lambda x:x["name"].lower())
        if not any(x["name"].lower()=="spacy" and x["version"]=="3.8.7" for x in rows):raise ValueError("package version")
        print("MODEL_STAGING_LOCK_PROPOSAL "+json.dumps({"python":sys.version,"index":"https://pypi.org/simple","modelSource":URL,"referenceChecksumAuthority":"third-party reference, not official signed hash; downloaded official URL must be independently reviewed","wheels":rows,"requirements":[x["name"]+"=="+x["version"]+" --hash=sha256:"+x["sha256"] for x in rows],"status":"ACQUISITION_ONLY_REVIEW_REQUIRED","installed":False,"modelExecuted":False,"stanza":"NOT RUN: unresolved pretrain terms and SHA256 pins"},ensure_ascii=True))
if __name__=="__main__":main()
