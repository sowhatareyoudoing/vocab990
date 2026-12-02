"""Exact lexical index screen, not a sense or TOEIC certification. Python stdlib only."""
import hashlib,json,re,sys,urllib.request,zipfile,io,pathlib
ROOT=pathlib.Path(__file__).resolve().parent
WN_URL="https://raw.githubusercontent.com/nltk/nltk_data/550b6625bcef1f2abff2ff770a5a0d272c9c6b2a/packages/corpora/wordnet.zip"
WN_SHA="cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59"
CMU_URL="https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict"
def get(url,limit):
    req=urllib.request.Request(url,headers={"User-Agent":"VOCAB990-source-audit/1"})
    with urllib.request.urlopen(req,timeout=30) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError("source size limit")
    return data
def sha(b): return hashlib.sha256(b).hexdigest()
def load(n): return json.loads((ROOT/n).read_text(encoding="utf-8"))
def index(data):
    out={}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for p in ["noun","verb","adj","adv"]:
            fname=next(n for n in z.namelist() if n.endswith("/index."+p))
            for line in z.read(fname).decode("utf-8").splitlines():
                if not line or line.startswith(" "): continue
                tok=line.split()
                if len(tok)<6:continue
                cnt=int(tok[2]); out[(tok[0],{"adj":"adjective","adv":"adverb"}.get(p,p))]=tok[-cnt:]
    return out
def cmu(data):
    out={}
    for l in data.decode("utf-8").splitlines():
        if not l or l.startswith(";;;"):continue
        line=l.split("#",1)[0].split()
        if len(line)<2:continue
        w=re.sub(r"\(\d+\)$","",line[0]).lower()
        out.setdefault(w,[]).append(" ".join(line[1:]))
    return out
def run():
    base=load("catalog-candidate-v03.json")
    entries=[(r["id"],r["headword"],sorted({s["pos"] for s in r["senses"]})) for r in base["entries"]]
    for i in range(1,5):
        b=load("catalog500-batch-%02d.json"%i)
        for r in b["records"]:
            entries.append((r["temporaryId"],r["headword"],sorted({s["pos"] for s in [r["general"],r["target"]] if s})))
    source={"wordnet":{"url":WN_URL,"version":"3.0","expectedSha256":WN_SHA,"status":"not-run"},"cmudict":{"url":CMU_URL,"revision":"74790861f652b15e4ac49015a90074ad62a27690","status":"not-run"}}
    wn=None; cp=None; wn_data=None
    try:
        data=get(WN_URL,20_000_000)
        if sha(data)!=WN_SHA:raise ValueError("WordNet checksum mismatch")
        wn_data=data; wn=index(data);source["wordnet"].update(status="retrieved",sha256=sha(data))
    except Exception as e: source["wordnet"].update(status="unavailable",error=str(e)[:200])
    try:
        data=get(CMU_URL,10_000_000);cp=cmu(data);source["cmudict"].update(status="retrieved",sha256=sha(data))
    except Exception as e:source["cmudict"].update(status="unavailable",error=str(e)[:200])
    print("LEXICAL_META "+json.dumps(source,separators=(",",":")))
    totals={"entries":len(entries),"wordnetAllRequestedPOS":0,"wordnetAnyRequestedPOS":0,"cmuHeadwords":0}
    for rid,w,poses in entries:
        matches={p:wn.get((w,p),[]) for p in poses} if wn is not None else None
        variants=cp.get(w,[]) if cp is not None else None
        # WordNet does not index prepositions; no match is not an error or evidence of absence.
        if matches is not None:
            totals["wordnetAllRequestedPOS"]+=all(bool(x) for x in matches.values())
            totals["wordnetAnyRequestedPOS"]+=any(bool(x) for x in matches.values())
        if variants:totals["cmuHeadwords"]+=1
        print("LEXICAL_ROW "+json.dumps({"id":rid,"word":w,"wordnetPOSOffsets":matches,"cmuARPAbet":variants,"ipaUS":None,"senseVerified":False},separators=(",",":")))
    print("LEXICAL_SUMMARY "+json.dumps(totals,separators=(",",":")))
    if wn_data is not None:
        with zipfile.ZipFile(io.BytesIO(wn_data)) as z:
            license_name=next(n for n in z.namelist() if n.upper().endswith("/LICENSE"))
            print("WORDNET_LICENSE "+json.dumps(z.read(license_name).decode("utf-8")))
            gloss={}
            for p in ["noun","verb","adj","adv"]:
                filename=next(n for n in z.namelist() if n.endswith("/data."+p))
                for line in z.read(filename).decode("utf-8").splitlines():
                    if not line or line.startswith(" "):continue
                    pre,sep,definition=line.partition("|")
                    if sep:gloss[(p,pre.split()[0])]=definition.strip()
            requests=[(s["id"],r["headword"],s["pos"]) for r in base["entries"] for s in r["senses"] if s["toeic"]["grade"]=="U"]
            requests += [(r["proposalId"],r["headword"],r["pos"]) for r in base["proposedSenses"]]
            for key,w,p in requests:
                offsets=wn.get((w,p),[])
                print("GLOSS_ROW "+json.dumps({"id":key,"word":w,"pos":p,"matches":[[off,gloss.get(({"adjective":"adj","adverb":"adv"}.get(p,p),off))] for off in offsets]},separators=(",",":")))
if __name__=="__main__":run()
