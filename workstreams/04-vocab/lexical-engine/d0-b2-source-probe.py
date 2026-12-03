"""One-shot ADR028 D0-B2 source-interface diagnostic. No source expression output."""
import hashlib, io, json, os, re, stat, sys, time, urllib.request, urllib.error, urllib.parse, zipfile
from pathlib import Path
from datetime import datetime, timezone

BASE=Path(__file__).parent
WN_URL="https://raw.githubusercontent.com/nltk/nltk_data/550b6625bcef1f2abff2ff770a5a0d272c9c6b2a/packages/corpora/wordnet.zip"
WN_SHA="cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59"
UA="Vocab990-D0B2Bot/1.0 (https://github.com/sowhatareyoudoing/vocab990/issues) Python/"+sys.version.split()[0]
RESULT={"executionSha":os.environ.get("GITHUB_SHA"),"runId":os.environ.get("GITHUB_RUN_ID"),"attempt":os.environ.get("GITHUB_RUN_ATTEMPT"),"pythonVersion":sys.version.split()[0],"userAgent":UA,"wordnet":{"status":"NOT_RUN","requests":0,"rows":[]},"wiktionary":{"status":"NOT_RUN","requests":[],"pages":[]},"actualUseApproved":False,"linguisticCertification":False}
class Stop(Exception): pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**kw): return None
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
def require(ok,code):
    if not ok: raise Stop(code)
def utc(): return datetime.now(timezone.utc).isoformat()
def fetch(url,cap,rec,json_only=False):
    rec["startedAt"]=utc()
    try:
        with opener.open(urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"application/json" if json_only else "application/octet-stream","Accept-Encoding":"identity"}),timeout=20) as r:
            rec["httpStatus"]=r.status
            require(r.status==200,"HTTP_ERROR")
            require(not r.headers.get("Retry-After"),"RETRY_AFTER_STOP")
            require(r.headers.get("Content-Encoding","identity").lower() in ("","identity"),"ENCODING_STOP")
            if json_only: require("application/json" in r.headers.get("Content-Type","").lower(),"NON_JSON")
            b=r.read(cap+1)
            require(len(b)<=cap,"SIZE_LIMIT")
            rec["bytes"]=len(b)
            return b
    except urllib.error.HTTPError as e:
        rec["httpStatus"]=e.code
        e.close()
        raise Stop("HTTP_ERROR") from None
    finally: rec["finishedAt"]=utc()

def wordnet(rows):
    r=RESULT["wordnet"]
    r.update({"url":WN_URL,"expectedSha256":WN_SHA,"requests":1,"status":"INCOMPLETE"})
    blob=fetch(WN_URL,12*1024*1024,r)
    r["observedSha256"]=hashlib.sha256(blob).hexdigest()
    require(r["observedSha256"]==WN_SHA,"HASH_MISMATCH")
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        infos=z.infolist()
        require(len(infos)<=100 and sum(i.file_size for i in infos)<=40*1024*1024,"ARCHIVE_SIZE_LIMIT")
        names=set()
        for i in infos:
            parts=i.filename.rstrip("/").split("/")
            require(parts[0]=="wordnet" and all(x not in ("","..",".") for x in parts) and "\\" not in i.filename and i.filename not in names and not stat.S_ISLNK(i.external_attr>>16) and not (i.flag_bits&1),"UNSAFE_ARCHIVE")
            names.add(i.filename)
        lic=z.read("wordnet/LICENSE")
        require(b"Princeton University" in lic and b"Permission to use, copy, modify and distribute" in lic and b"disclaimer" in lic.lower(),"LICENSE_UNVERIFIED")
        r["licenseSha256"]=hashlib.sha256(lic).hexdigest()
        r["licenseNoticePresent"]=True
        # Retain the license with the in-memory archive; no extraction or persistence.
        for pos,code in (("noun","n"),("verb","v")):
            wanted={x["headword"]:(s["slotId"],s["wordnet"]["historicalCandidateCount"]) for x in rows for s in x["slots"] if s["pos"]==pos}
            index=z.read("wordnet/index."+pos)
            data=z.read("wordnet/data."+pos)
            entries={}
            for line in index.splitlines():
                if line.startswith(b" "): continue
                fields=line.split()
                if not fields: continue
                key=fields[0].decode("ascii")
                if key not in wanted: continue
                require(key not in entries,"DUPLICATE_INDEX")
                n=int(fields[2]); pointers=int(fields[3])
                offsets=[int(x) for x in fields[6+pointers:]]
                require(fields[1].decode()==code and len(offsets)==n,"INDEX_FORMAT")
                entries[key]=offsets
            for head,(slot,cap) in wanted.items():
                offsets=entries.get(head,[])
                require(len(offsets)==cap,"HISTORICAL_COUNT_MISMATCH")
                selected=[]
                for off in offsets:
                    require(sum(len(x["records"]) for x in r["rows"])+len(selected)<37,"ROW_LIMIT")
                    end=data.find(b"\n",off)
                    require(end>off,"OFFSET_RANGE")
                    f=data[off:end].split(b"|",1)[0].split()
                    require(int(f[0])==off and f[2].decode()==code,"OFFSET_OR_POS_MISMATCH")
                    count=int(f[3],16)
                    lemmas=[f[4+2*j].decode("ascii") for j in range(count)]
                    require(head in lemmas,"LEMMA_MISMATCH")
                    selected.append({"offset":off,"lemma":head,"pos":code,"file":"wordnet/data."+pos})
                r["rows"].append({"slotId":slot,"headword":head,"historicalCount":cap,"records":selected,"status":"CANDIDATE_LOCATORS_ONLY" if cap else "HISTORICAL_GAP"})
        require(sum(len(x["records"]) for x in r["rows"])==37,"TOTAL_MISMATCH")
    r["status"]="PASS_CANDIDATE_LOCATORS"

def wiki(rows):
    r=RESULT["wiktionary"]
    r["status"]="INCOMPLETE"
    for x in rows:
        if r["requests"]: time.sleep(1)
        w=x["wiktionary"]
        q={"action":"query","format":"json","formatversion":"2","maxlag":"5","prop":"revisions","revids":str(w["revisionId"]),"rvprop":"ids|timestamp|sha1|content","rvslots":"main"}
        rec={"headword":x["headword"],"revisionId":w["revisionId"],"httpStatus":None,"outcome":"ATTEMPTED"}
        r["requests"].append(rec)
        try:
            obj=json.loads(fetch("https://en.wiktionary.org/w/api.php?"+urllib.parse.urlencode(q),2*1024*1024,rec,True))
            require(isinstance(obj,dict),"INVALID_RESPONSE")
            require(not any(k in obj for k in ("error","errors","warnings","continue")),"API_ERROR_OR_WARNING")
            pages=obj.get("query",{}).get("pages",[])
            require(len(pages)==1,"PAGE_COUNT")
            page=pages[0]; require(page.get("pageid")==w["pageId"] and page.get("title")==x["headword"] and page.get("ns")==0,"PAGE_IDENTITY")
            revs=page.get("revisions",[]);require(len(revs)==1,"REVISION_COUNT")
            rev=revs[0]
            require(rev.get("revid")==w["revisionId"] and rev.get("timestamp")==w["timestamp"] and rev.get("sha1")==w["providerSha1"],"REVISION_PIN_MISMATCH")
            main=rev.get("slots",{}).get("main",{})
            require(main.get("contentmodel")=="wikitext" and isinstance(main.get("content"),str),"CONTENT_UNAVAILABLE")
            body=main["content"]
            # Line indices refer to raw wikitext, not rendered section IDs. Exclude quoted examples,
            # non-English text, audio, comments, nested definitions, and arbitrary template values.
            en=False; etym=0; section=None; found=[]; englishCount=0
            posmap={"Noun":"noun","Verb":"verb"}; needed={s["pos"] for s in x["slots"]}
            for num,line in enumerate(body.splitlines(),1):
                h=re.fullmatch(r"(={2,6})\s*([^=\n]+?)\s*\1\s*",line)
                if h:
                    level=len(h[1]); label=h[2].strip()
                    if level==2:
                        en=label=="English";englishCount+=int(en);etym=0
                    if section and level<=section["level"]: section=None
                    if not en: continue
                    if re.fullmatch(r"Etymology(?: [0-9]+)?",label):
                        etym=int(label.split()[-1]) if label.split()[-1].isdigit() else 1
                    if label in posmap and posmap[label] in needed:
                        section={"pos":posmap[label],"etymologyOrdinal":etym,"headingLine":num,"level":level,"topLevelDefinitionLines":[],"importMarkerCategories":[]}
                        found.append(section)
                    continue
                if not en or section is None: continue
                if re.match(r"^#(?![#*:])\s*\S",line):
                    section["topLevelDefinitionLines"].append(num)
                for cat,pat in (("WEBSTER",r"\b(?:Webster|Webster's|1913 Webster)\b"),("GCIDE",r"\bGCIDE\b"),("WORDNET",r"\bWordNet\b"),("COPYRIGHT_OR_IMPORT",r"\{\{\s*(?:copyright|copied|imported|attribution|fair use|rfcopyvio)\b")):
                    if re.search(pat,line,re.I) and cat not in section["importMarkerCategories"]:section["importMarkerCategories"].append(cat)
            require(englishCount==1,"ENGLISH_SECTION_AMBIGUOUS")
            require(len(found)<=30 and sum(len(s["topLevelDefinitionLines"]) for s in found)<=200,"LOCATOR_LIMIT")
            r["pages"].append({"headword":x["headword"],"pageId":w["pageId"],"revisionId":w["revisionId"],"providerSha1":w["providerSha1"],"providerHashRecomputed":False,"sections":found,"slotExactSenseLocators":[{"slotId":s["slotId"],"exactSenseLocator":None,"status":"HOLD"} for s in x["slots"]],"licenseExceptionStatus":"UNKNOWN","independence":"UNKNOWN","status":"CANDIDATE_LOCATORS_ONLY"})
            rec["outcome"]="PASS_PINNED_CONTENT_METADATA"
            del body,main,rev,revs,page,pages,obj
        except Stop as e:
            rec["outcome"]=str(e);raise
        except Exception:
            rec["outcome"]="LOCAL_OR_RESPONSE_ERROR";raise
    r["status"]="COMPLETE_WITH_HOLD"

def main():
    require(os.environ.get("GITHUB_ACTIONS")=="true" and os.environ.get("GITHUB_RUN_ATTEMPT")=="1" and os.environ.get("GITHUB_REF")=="refs/heads/feature/lexical-engine-adr028-d0-b2" and os.environ.get("RUNNER_ENVIRONMENT")=="github-hosted","UNAUTHORIZED_RUNNER")
    b=(BASE/"d0-b1-source-inspection-v1.json").read_bytes()
    require(hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()=="880efe13ae92c220af6d20474ea29a73f13f2d74","B1_PIN")
    rows=json.loads(b)["rows"]
    require([(x["headword"],x["wiktionary"]["revisionId"]) for x in rows]==[("meeting",96102164),("contribute",95630985),("conduct",95591196),("present",95938053),("goods",93697608),("bankruptcy",90812125)] and sum(len(x["slots"]) for x in rows)==8,"SCOPE")
    for name,fn in (("wordnet",wordnet),("wiktionary",wiki)):
        try: fn(rows)
        except Stop as e: RESULT[name]["stopReason"]=str(e);RESULT[name]["status"]="INCOMPLETE"
        except Exception as e: RESULT[name]["stopReason"]="LOCAL_OR_NETWORK_ERROR";RESULT[name]["errorType"]=type(e).__name__;RESULT[name]["status"]="INCOMPLETE"
try:
    main()
except Exception:
    RESULT["preflight"]="FAIL"
finally:
    print("D0_B2_RESULT "+json.dumps(RESULT,ensure_ascii=True,separators=(",",":")))
sys.exit(0 if RESULT["wordnet"]["status"]=="PASS_CANDIDATE_LOCATORS" and RESULT["wiktionary"]["status"]=="COMPLETE_WITH_HOLD" else 1)
