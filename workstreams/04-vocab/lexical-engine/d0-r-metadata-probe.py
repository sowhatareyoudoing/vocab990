"""ADR-028 D0-R: one approved read-only metadata diagnostic; never retry."""
import gzip
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

UA = "Vocab990-D0RBot/1.0 (https://github.com/sowhatareyoudoing/vocab990/issues) Python/" + sys.version.split()[0]
W = "https://en.wiktionary.org/w/api.php"
C = "https://commons.wikimedia.org/w/api.php"
WORDS = "meeting submit confirm attend deliver contribute expertise feedback franchise interview request notice purchase discount refund director appropriate address conduct present approve receipt mandatory reimburse allocate goods retail despite bankruptcy insurance".split()
AUDIO = "meeting contribute conduct present goods bankruptcy".split()
LIMIT = 1024 * 1024
RESULT = {"schemaVersion": 1, "runId": os.environ.get("GITHUB_RUN_ID"), "executionSha": os.environ.get("GITHUB_SHA"), "runAttempt": os.environ.get("GITHUB_RUN_ATTEMPT"), "pythonVersion": sys.version.split()[0], "userAgent": UA, "requests": [], "wiktionary": [], "commons": [], "status": "INCOMPLETE", "actualUseApproved": False, "linguisticCertification": False, "rightsStatus": "HOLD"}

class Stop(Exception):
    pass

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

# No automatic retry, proxy, cookies, authentication, redirect or endpoint fallback.
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
def utc():
    return datetime.now(timezone.utc).isoformat()

def fail(row, code):
    row["outcome"] = code
    raise Stop(code)

def token(s):
    return s if isinstance(s, str) and re.fullmatch(r"[A-Za-z0-9_.:-]{1,100}", s) else "UNRECOGNIZED"

def fetch(endpoint, params, titles):
    if endpoint not in (W,C) or len(RESULT["requests"]) >= 9:
        raise Stop("REQUEST_SCOPE_LIMIT")
    if RESULT["requests"]:
        time.sleep(1)
    args = {"action": "query", "format": "json", "formatversion": "2", "maxlag": "5", **params}
    url = endpoint + "?" + urllib.parse.urlencode(args)
    row = {"number": len(RESULT["requests"])+1, "endpoint": endpoint, "params": args, "titles": titles, "startedAt": utc(), "httpStatus": None, "apiCode": None, "outcome": "ATTEMPTED"}
    RESULT["requests"].append(row)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json", "Accept-Encoding": "gzip"}, method="GET")
    try:
        with OPENER.open(req, timeout=15) as response:
            row["httpStatus"] = response.status
            if response.status != 200:
                fail(row, "HTTP_ERROR")
            if response.headers.get("Retry-After"):
                fail(row, "RETRY_AFTER_STOP")
            if "application/json" not in response.headers.get("Content-Type","").lower():
                fail(row, "NON_JSON_RESPONSE")
            data = response.read(LIMIT+1)
            if len(data)>LIMIT:
                fail(row, "RESPONSE_LIMIT")
            enc=response.headers.get("Content-Encoding","identity").lower()
            if enc=="gzip":
                with gzip.GzipFile(fileobj=io.BytesIO(data)) as stream:
                    data=stream.read(LIMIT+1)
            elif enc not in ("identity",""):
                fail(row,"UNSUPPORTED_ENCODING")
            if len(data)>LIMIT:
                fail(row,"RESPONSE_LIMIT")
            obj=json.loads(data)
    except urllib.error.HTTPError as e:
        row["httpStatus"]=e.code
        e.close()
        fail(row,"HTTP_ERROR")
    except Stop:
        raise
    except Exception as e:
        row["errorType"]=token(type(e).__name__)
        fail(row,"NETWORK_OR_RESPONSE_ERROR")
    finally:
        row["finishedAt"]=utc()
    if not isinstance(obj,dict):
        fail(row,"INVALID_API_RESPONSE")
    if "error" in obj or "errors" in obj:
        error=obj.get("error")
        row["apiCode"]=token(error.get("code")) if isinstance(error,dict) else "UNRECOGNIZED"
        fail(row,"API_ERROR")
    if obj.get("warnings"):
        fail(row,"API_WARNING_STOP")
    row["continuationPresent"]="continue" in obj
    row["outcome"]="HTTP_API_OK"
    return obj,row

def rev(page):
    rs=page.get("revisions")
    if not isinstance(rs,list) or len(rs)!=1:
        return None
    v=rs[0]
    h=v.get("sha1")
    if not isinstance(v.get("revid"),int) or v["revid"]<=0 or not isinstance(v.get("timestamp"),str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ",v["timestamp"]) or not isinstance(h,str) or not re.fullmatch(r"[0-9a-zA-Z]{1,40}",h):
        return None
    return {"revisionId":v["revid"],"timestamp":v["timestamp"],"providerSha1":h,"hashScope":"MediaWiki revision content SHA-1 as returned; encoding retained; not locally verified"}

def pageid(p):
    return p.get("pageid") if isinstance(p.get("pageid"),int) and p["pageid"]>0 else None

def pages(obj,row,empty_ok=False):
    q=obj.get("query")
    if empty_ok and q is None and obj.get("batchcomplete") is True:
        return []
    if not isinstance(q,dict):
        fail(row,"INVALID_QUERY_SHAPE")
    ps=q.get("pages",[] if empty_ok else None)
    if not isinstance(ps,list) or any(not isinstance(p,dict) for p in ps):
        fail(row,"INVALID_PAGE_SHAPE")
    return ps

def wiki(titles,probe=False):
    obj,row=fetch(W,{"prop":"revisions","rvprop":"ids|timestamp|sha1","rvlimit":"1","titles":"|".join(titles)},titles)
    ps=pages(obj,row)
    if row["continuationPresent"]:
        fail(row,"UNEXPECTED_REVISION_CONTINUATION")
    by={}
    for p in ps:
        if p.get("title") not in titles or p["title"] in by or p.get("ns")!=0:
            fail(row,"UNEXPECTED_TITLE")
        by[p["title"]]=p
    if set(by)!=set(titles):
        fail(row,"INCOMPLETE_TITLE_RESPONSE")
    for t in titles:
        p=by[t]
        item={"title":t,"requestNumber":row["number"],"status":"HOLD","rights":"UNKNOWN","independence":"UNKNOWN","role":"DIRECT_DICTIONARY_CANDIDATE_ONLY","exactSenseLocator":None}
        if p.get("missing") is True or p.get("invalid") is True:
            item["metadataStatus"]="MISSING_OR_INVALID"
        else:
            v=rev(p)
            if not v or not pageid(p):
                fail(row,"INVALID_REVISION_METADATA")
            item.update(v)
            item.update({"pageId":pageid(p),"locator":"https://en.wiktionary.org/w/index.php?oldid="+str(v["revisionId"]),"metadataStatus":"REVISION_IDENTIFIED"})
        RESULT["wiktionary"].append(item)
        if probe and item["metadataStatus"]!="REVISION_IDENTIFIED":
            fail(row,"PROBE_NOT_VALID")
    row["outcome"]="VALID_METADATA_RESPONSE"

# Only short sanitized attribution/rights metadata, never content or binary URLs.
def clean(value):
    if not isinstance(value,str) or len(value)>1000:
        return None
    value=re.sub(r"<[^>]*>","",value)
    if re.search(r"[\x00-\x1f\x7f]|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",value):
        return None
    return value.strip()[:240] or None

def commons(title):
    obj,row=fetch(C,{"generator":"search","gsrnamespace":"6","gsrsearch":"intitle:"+title+" filetype:audio","gsrlimit":"3","prop":"imageinfo|revisions","iiprop":"timestamp|sha1|mime|extmetadata","iiextmetadatafilter":"LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired|UsageTerms","iilimit":"1","rvprop":"ids|timestamp|sha1","rvlimit":"1"},[title])
    ps=pages(obj,row,True)
    hits=[]
    for p in ps:
        t=clean(p.get("title"))
        if p.get("ns")!=6 or not t or not t.startswith("File:") or not pageid(p):
            fail(row,"INVALID_FILE_PAGE")
        ii=p.get("imageinfo",[])
        if not isinstance(ii,list) or len(ii)>1:
            fail(row,"INVALID_IMAGEINFO")
        if not ii:
            continue
        v=ii[0]
        mime=v.get("mime")
        # Search may yield unrelated results. Never treat it as pronunciation evidence.
        if not isinstance(mime,str) or not mime.startswith("audio/"):
            continue
        h=v.get("sha1")
        stamp=v.get("timestamp")
        if not isinstance(h,str) or not re.fullmatch(r"[0-9a-zA-Z]{1,40}",h) or not isinstance(stamp,str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ",stamp):
            fail(row,"INVALID_FILE_VERSION_METADATA")
        md=v.get("extmetadata",{})
        if not isinstance(md,dict):
            fail(row,"INVALID_EXTMETADATA")
        fields={}
        for key in ("LicenseShortName","LicenseUrl","Artist","Credit","AttributionRequired","UsageTerms"):
            value=md.get(key,{})
            fields[key]=clean(value.get("value")) if isinstance(value,dict) else None
        hits.append({"fileTitle":t,"pageId":pageid(p),"locator":"https://commons.wikimedia.org/wiki/"+urllib.parse.quote(t.replace(" ","_"),safe=":"),"descriptionRevision":rev(p),"fileTimestamp":stamp,"fileProviderSha1":h,"fileHashScope":"MediaWiki file binary SHA-1 as returned; no media retrieved or local hash","mime":mime,"reportedMetadata":fields,"creatorAndLineageVerified":False,"accent":None,"independence":"UNKNOWN","rights":"UNKNOWN","status":"HOLD"})
    RESULT["commons"].append({"title":title,"requestNumber":row["number"],"candidates":hits,"searchTruncated":row["continuationPresent"],"metadataStatus":"CANDIDATES_ONLY" if hits else "NO_AUDIO_CANDIDATE_IN_RESPONSE","status":"HOLD"})
    row["outcome"]="VALID_METADATA_RESPONSE"

def main():
    if os.environ.get("GITHUB_ACTIONS")!="true" or os.environ.get("GITHUB_REF")!="refs/heads/feature/lexical-engine-adr028-d0-r" or os.environ.get("GITHUB_RUN_ATTEMPT")!="1":
        raise Stop("RUNNER_OR_ATTEMPT_NOT_AUTHORIZED")
    m=json.loads(Path(__file__).with_name("c4-pilot-preregistration-v1.json").read_text(encoding="utf-8"))
    if [w["headword"] for w in m["sample"]]!=WORDS or len({s["slotId"] for w in m["sample"] for s in w["slots"]})!=35:
        raise Stop("FROZEN_SAMPLE_MISMATCH")
    wiki(WORDS[:1],True)
    wiki(WORDS[1:16])
    wiki(WORDS[16:])
    for t in AUDIO:
        commons(t)
    RESULT["status"]="METADATA_PROBE_COMPLETE_WITH_HOLD"

try:
    main()
except Stop as e:
    RESULT["stopReason"]=str(e)
except Exception as e:
    RESULT["stopReason"]="UNEXPECTED_LOCAL_ERROR"
    RESULT["errorType"]=token(type(e).__name__)
finally:
    RESULT["finishedAt"]=utc()
    RESULT["requestCount"]=len(RESULT["requests"])
    # Single structured line; no raw API response, exception body or media URL.
    print("D0_R_RESULT "+json.dumps(RESULT,ensure_ascii=True,separators=(",",":")))
sys.exit(0 if RESULT["status"]=="METADATA_PROBE_COMPLETE_WITH_HOLD" else 1)
