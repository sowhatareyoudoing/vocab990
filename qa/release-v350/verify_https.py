"""Read-only HTTPS release gate. Run only against an explicitly approved NEW QA origin.
Usage: python3 verify_https.py BASE_URL VERIFIED_SHA256_MANIFEST RELEASE
Manifest must be the independently verified artifact of the successful exact-candidate CI.
This does not install or activate a worker or read/write any browser data.
"""
import hashlib
import json
import re
import ssl
import struct
import sys
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, HTTPSHandler, HTTPRedirectHandler

BASE_FILES = ('index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg')
ICONS = {'engram-xv-icon-512.png':(512,512),'engram-xv-icon-192.png':(192,192),
         'engram-xv-apple-touch-icon-180.png':(180,180),'engram-xv-icon-maskable-512.png':(512,512)}
FORBIDDEN = {'sowhatareyoudoing.github.io','vocab990-qa.pages.dev','localhost'}
MAX_BYTES = 8*1024*1024

def origin(u):
    p=urlsplit(u)
    return (p.scheme,p.hostname,p.port or 443)

def run(base,manifest,release):
    p=urlsplit(base)
    if (p.scheme!='https' or not p.hostname or p.hostname.lower() in FORBIDDEN
        or p.username or p.password or p.port not in (None,443) or p.query or p.fragment
        or p.path not in ('/','/vocab990/')):
        raise ValueError('Only a separately approved HTTPS QA origin with root or /vocab990/ is allowed')
    if release not in ('v3.4.1-stability-1','v3.5.0'):
        raise ValueError('Unapproved release identity')
    data=json.loads(Path(manifest).read_bytes())
    if data.get('status')!='ISOLATED QA ONLY / PRODUCTION HOLD':
        raise ValueError('Expected approved isolated-QA manifest')
    records=[r for r in data['packages'] if r['release']==release]
    if len(records)!=1: raise ValueError('Missing/duplicate release manifest')
    record=records[0]; expected=record['files']
    files=BASE_FILES+(tuple(ICONS) if release=='v3.5.0' else ())
    if set(expected)!=set(files) or not all(re.fullmatch(r'[0-9a-f]{64}',h) for h in expected.values()):
        raise ValueError('Manifest member/hash contract mismatch')
    class SameOriginRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if origin(newurl)!=origin(base) or urlsplit(newurl).username or urlsplit(newurl).password:
                raise ValueError('Redirect left approved origin')
            return super().redirect_request(req,fp,code,msg,headers,newurl)
    client=build_opener(HTTPSHandler(context=ssl.create_default_context()),SameOriginRedirect())
    def get(url,file,finals):
        if origin(url)!=origin(base): raise ValueError('Cross-origin GET')
        with client.open(Request(url,headers={'Accept-Encoding':'identity','Cache-Control':'no-cache','Pragma':'no-cache'},method='GET'),timeout=25) as r:
            end=r.geturl()
            if r.status!=200 or end not in finals or r.headers.get('Content-Range'):
                raise ValueError('Unexpected response for '+url+': '+str(r.status)+' '+end)
            mime=r.headers.get_content_type()
            allowed={'index.html':{'text/html'},'data-safety.js':{'application/javascript','text/javascript'},
                     'sw.js':{'application/javascript','text/javascript'},'manifest.webmanifest':{'application/manifest+json'},
                     'icon.svg':{'image/svg+xml'}}.get(file,{'image/png'})
            if mime not in allowed: raise ValueError('Unexpected MIME '+mime+' for '+file)
            b=r.read(MAX_BYTES+1)
            if len(b)>MAX_BYTES: raise ValueError('Response exceeds safety limit')
            h=hashlib.sha256(b).hexdigest()
            if h!=expected[file]: raise ValueError('SHA256 mismatch '+file+' '+h)
            if file in ICONS:
                if len(b)<24 or b[:8]!=b'\x89PNG\r\n\x1a\n' or b[12:16]!=b'IHDR' or struct.unpack('>II',b[16:24])!=ICONS[file]:
                    raise ValueError('PNG dimensions/signature mismatch '+file)
            print('HTTP 200',url,'FINAL',end,'MIME',mime,'SHA256',h,
                  'cache-control',r.headers.get('Cache-Control'),'worker-allowed',r.headers.get('Service-Worker-Allowed'))
            return b
    bodies={}
    for f in files:
        suffix='' if f=='index.html' else f+('?release='+release if f=='data-safety.js' else '?v=1' if f in ICONS else '')
        url=urljoin(base,suffix)
        bodies[f]=get(url,f,{url})
    # Exact canonical root, both aliases, and root recheck.
    get(base.rstrip('/'),'index.html',{base,base.rstrip('/')} if p.path=='/' else {base})
    get(urljoin(base,'index.html'),'index.html',{base,urljoin(base,'index.html')})
    get(base,'index.html',{base})
    manifest_body=json.loads(bodies['manifest.webmanifest'])
    if urljoin(base,manifest_body['scope'])!=base or urljoin(base,manifest_body['start_url'])!=base:
        raise ValueError('Scope/start_url mismatch')
    html=bodies['index.html'].decode('utf-8')
    module=bodies['data-safety.js'].decode('utf-8')
    sw=bodies['sw.js'].decode('utf-8')
    if 'data-vocab-release="'+release+'"' not in html or 'data-safety.js?release='+release not in html:
        raise ValueError('HTML identity mismatch')
    if "RELEASE='"+release+"'" not in module or "RELEASE='"+release+"'" not in sw:
        raise ValueError('Module/worker identity mismatch')
    if "navigator.serviceWorker.register('./sw.js'" not in html:
        raise ValueError('Unexpected worker registration path')
    pins=json.loads(re.search(r'^const ASSET_HASHES=(\{[^\n]+\});$',sw,re.M)[1])
    if pins!={f:expected[f] for f in files if f!='sw.js'}:
        raise ValueError('Worker pins mismatch')
    print('PASS',release,record['commit'],str(len(files))+'/'+str(len(files))+' exact HTTPS hashes; aliases 2/2; root recheck; scope/start_url/worker path; SW pins',len(pins))
    print('SERVER ONLY: actual iPhone activation, data and boot remain separate; production HOLD')

if __name__=='__main__':
    if len(sys.argv)!=4: raise SystemExit(__doc__)
    run(*sys.argv[1:])
