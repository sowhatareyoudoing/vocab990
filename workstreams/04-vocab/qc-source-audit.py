"""ADR014: pinned source read, exact POS/lemma and candidate gloss/IPA extraction.
No automatic sense certification; IPA-dict US is CMU-derived, not independent.
"""
import hashlib,json,re,urllib.request,zipfile,io,pathlib,csv
ROOT=pathlib.Path(__file__).resolve().parent
WN="https://raw.githubusercontent.com/nltk/nltk_data/550b6625bcef1f2abff2ff770a5a0d272c9c6b2a/packages/corpora/wordnet.zip"
WN_HASH="cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59"
IPA="https://raw.githubusercontent.com/open-dict-data/ipa-dict/972cd67dd5f96bc5660e28070cde26e3928abcd7/data/en_US.txt"
LISTS={"NGSL":("https://www.newgeneralservicelist.com/s/NGSL_12_stats.csv","2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44","utf-8-sig",2809),"TSL":("https://www.newgeneralservicelist.com/s/TSL_12_stats.csv","2259df25a1077b04067ef0c0e9e4c98b46c91e4d539741dfaceba88651ff486d","cp1252",1250)}
def get(url,limit,digest=None):
    req=urllib.request.Request(url,headers={"User-Agent":"VOCAB990-QC-source-audit/1"})
    with urllib.request.urlopen(req,timeout=30) as r:
        b=r.read(limit+1)
    assert len(b)<=limit
    h=hashlib.sha256(b).hexdigest()
    if digest:assert h==digest,"pinned source hash changed"
    return b,h
def emit(tag,x):print(tag+" "+json.dumps(x,ensure_ascii=False,separators=(",",":")))
def load(n):return json.loads((ROOT/n).read_text(encoding="utf-8"))
d=load("catalog500.json")
words=[(r["id"],r["headword"],[(s["id"],s["pos"],s["meaningKo"]) for s in r["senses"]]) for r in d["existingEntries"]]
words += [(r["temporaryId"],r["headword"],([(r["temporaryId"]+":g",r["general"]["pos"],r["general"]["meaningKo"])] if r["general"] else [])+[(r["temporaryId"]+":t",r["target"]["pos"],r["target"]["meaningKo"])]) for r in d["newEntries"]]
lookup={}
ipa={}
membership=None
meta={}
try:
    data,h=get(WN,20_000_000,WN_HASH)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for p,pfull in [("noun","noun"),("verb","verb"),("adj","adjective"),("adv","adverb")]:
            gl={}
            for line in z.read(next(n for n in z.namelist() if n.endswith("/data."+p))).decode().splitlines():
                if not line or line.startswith(" "):continue
                pre,sep,defn=line.partition("|")
                if sep:gl[pre.split()[0]]=defn.strip().split('; "')[0]
            for line in z.read(next(n for n in z.namelist() if n.endswith("/index."+p))).decode().splitlines():
                if not line or line.startswith(" "):continue
                t=line.split()
                if len(t)<6:continue
                offsets=t[-int(t[2]):]
                lookup[(t[0],pfull)]=[[x,gl.get(x)] for x in offsets]
    meta["wordnet"]={"status":"retrieved","url":WN,"sha256":h,"version":"3.0","scope":"indexed POS and direct gloss candidates; no semantic certification"}
except Exception as e:meta["wordnet"]={"status":"unavailable","error":str(e)[:200]}
try:
    data,h=get(IPA,5_000_000)
    for line in data.decode("utf-8").splitlines():
        if "\t" not in line:continue
        w,v=line.split("\t",1)
        if w.lower() in ipa:ipa[w.lower()]+=[s.strip() for s in v.split(",")]
        else:ipa[w.lower()]=[s.strip() for s in v.split(",")]
    meta["ipa"]={"status":"retrieved","url":IPA,"sha256":h,"revision":"972cd67dd5f96bc5660e28070cde26e3928abcd7","scope":"General American headword candidates; derived from CMU, not independent or POS-tagged"}
except Exception as e:meta["ipa"]={"status":"unavailable","error":str(e)[:200]}
try:
    membership=set()
    for name,(url,digest,enc,count) in LISTS.items():
        b,h=get(url,8_000_000,digest)
        rows=list(csv.reader(io.StringIO(b.decode(enc))))
        assert len(rows)==count+1
        membership.update(x[0].strip().lower() for x in rows[1:])
    meta["lists"]={"status":"retrieved","scope":"exact match only; no raw list or ranks output"}
except Exception as e:membership=None;meta["lists"]={"status":"unavailable","error":str(e)[:200]}
emit("QC_SOURCE_META",meta)
for rid,w,ss in words:
    emit("QC_WORD",{"id":rid,"word":w,"ipaCandidates":ipa.get(w,[]),"exactListMatch":None if membership is None else w in membership,"senses":[{"id":sid,"pos":p,"meaningKo":k,"matches":lookup.get((w,p),[])} for sid,p,k in ss]})
for p in d["existingProposals"]:
    emit("QC_PROPOSAL",{"id":p["proposalId"],"word":p["headword"],"pos":p["pos"],"meaningKo":p["meaningKo"],"matches":lookup.get((p["headword"],p["pos"]),[]),"ipaCandidates":ipa.get(p["headword"],[])})
emit("QC_SOURCE_SUMMARY",{"words":len(words),"ipaMatched":sum(bool(ipa.get(w)) for _,w,_ in words),"senseRows":sum(len(ss) for _,_,ss in words),"wordnetSenseRows":sum(bool(lookup.get((w,p))) for _,w,ss in words for _,p,_ in ss),"proposals":len(d["existingProposals"]),"nonmatches":None if membership is None else sum(w not in membership for _,w,_ in words)})
