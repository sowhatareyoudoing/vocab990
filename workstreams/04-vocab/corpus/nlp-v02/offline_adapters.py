"""Offline adapter prototype. No actual TOEIC input or automatic downloads.
CLI deliberately blocked until VERIFIED_MODEL_LOCK.json exists with reviewed hashes.
Not executed with either trained model in this revision.
"""
import hashlib, importlib.metadata as im, json, os, pathlib, sys, time
ROOT=pathlib.Path(__file__).resolve().parent
PINS={"development.json":"444e977d0c47fc9043ad929fe67e17a23cfbcdd8","final-holdout.json":"213a3071e39c3583373b2c6364e4560f3cbc60db"}
def require(ok,message):
    if not ok: raise ValueError(message)
def read_fixture(name):
    require(name in PINS,"fixed fixture only")
    b=(ROOT/name).read_bytes()
    require(hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==PINS[name],"fixture pin")
    data=json.loads(b)
    require(data["class"]=="synthetic","synthetic only")
    return data
def utf16(text,n): return len(text[:n].encode("utf-16-le"))//2
def row(text,a,b,lemma,upos,sub=0,alignment="exact"):
    require(0<=a<b<=len(text),"invalid source span")
    return {"surface":text[a:b],"start":utf16(text,a),"end":utf16(text,b),"sub":sub,"lemma":lemma,"upos":upos,"alignment":alignment,"sense":None,"senseStatus":"separate WSD not run"}
def sha(path):
    with path.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def gate(model):
    require(model in ("spacy","stanza"),"fixed model identifiers")
    require(sys.version_info[:3]==(3,11,9),"Python pin")
    lockpath=ROOT/"VERIFIED_MODEL_LOCK.json"
    require(lockpath.is_file(),"BLOCKED: reviewed wheel/model lock missing")
    lock=json.loads(lockpath.read_text())
    require(lock.get("status")=="VERIFIED_RESEARCH_ONLY" and lock.get("actualInputAllowed") is False,"lock scope")
    entry=lock["models"][model]
    require(entry["rightsReviewed"] is True and entry["dependencyClosureVerified"] is True,"rights or dependency closure")
    for package,version in entry["installedVersions"].items():
        require(im.version(package)==version,"installed version mismatch")
    # The acquisition review must pin every installed model file and every wheel.
    # Runtime version checks alone are not a substitute for environment integrity.
    require(os.environ.get("VOC03_OFFLINE_ROOT"),"isolated offline staging root missing")
    root=pathlib.Path(os.environ["VOC03_OFFLINE_ROOT"]).resolve(strict=True)
    require(entry.get("files") and entry.get("wheels"),"complete hash inventory required")
    for items in (entry["files"],entry["wheels"]):
        for rel,digest in items.items():
            path=(root/rel).resolve(strict=True)
            require(path.is_relative_to(root) and path.is_file() and sha(path)==digest,"file hash mismatch")
    # Caller must enforce OS-level network isolation; environment variable does not prove it.
    modelroot=(root/entry["modelDirectory"]).resolve(strict=True)
    require(modelroot.is_relative_to(root) and modelroot.is_dir(),"model path")
    return modelroot
def load(model):
    modelroot=gate(model)
    if model=="spacy":
        import spacy
        require(im.version("spacy")=="3.8.7","spaCy version")
        nlp=spacy.load(modelroot,exclude=["ner"])
        require(nlp.meta["version"]=="3.8.0","spaCy model version")
        def analyze(text):
            return [row(text,t.idx,t.idx+len(t.text),t.lemma_,t.pos_) for t in nlp(text) if not t.is_space and not t.is_punct]
        return analyze
    import stanza
    require(im.version("stanza")=="1.10.1","Stanza version")
    nlp=stanza.Pipeline("en",dir=str(modelroot),processors={"tokenize":"ewt","mwt":"ewt","pos":"ewt_nocharlm","lemma":"ewt_nocharlm"},download_method=None,use_gpu=False,verbose=False)
    def analyze(text):
        out=[]
        for sentence in nlp(text).sentences:
            for tok in sentence.tokens:
                for i,w in enumerate(tok.words):
                    a=getattr(w,"start_char",None);b=getattr(w,"end_char",None)
                    if a is not None and b is not None and tok.start_char<=a<b<=tok.end_char:
                        out.append(row(text,a,b,w.lemma,w.upos,i))
                    else:
                        out.append(row(text,tok.start_char,tok.end_char,w.lemma,w.upos,i,"group_span"))
        return out
    return analyze
def main():
    require(len(sys.argv)==2 and sys.argv[1] in ("spacy","stanza"),"fixed synthetic probe only")
    model=sys.argv[1];t=time.perf_counter();analyze=load(model);cold=time.perf_counter()-t
    # Visible development probe only. Final holdout has already been exposed to the rule candidate;
    # use newly frozen holdout after external model selection for a true final evaluation.
    f=read_fixture("development.json");counts={"n":0,"aligned":0,"lemmaCorrect":0,"posCorrect":0}
    t=time.perf_counter()
    for c in f["lexical"]:
        counts["n"]+=1
        matches=[x for x in analyze(c["text"]) if x["start"]==c["start"] and x["end"]==c["end"] and x["alignment"]=="exact"]
        if len(matches)==1:
            x=matches[0];counts["aligned"]+=1;counts["lemmaCorrect"]+=x["lemma"]==c["lemma"];counts["posCorrect"]+=x["upos"]==c["upos"]
    print(json.dumps({"model":model,"coldSeconds":cold,"developmentSeconds":time.perf_counter()-t,"metrics":counts,"sense":"NOT RUN","actualTokens":0,"releaseReady":False}))
if __name__=="__main__":
    try:main()
    except (ValueError,FileNotFoundError,im.PackageNotFoundError) as exc:
        print("BLOCKED:",exc,file=sys.stderr);sys.exit(1)
