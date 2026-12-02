# Experimental optional media IDB, real HTTP, synthetic bytes only.
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,socket,tempfile,traceback
root=Path(__file__).resolve().parent
outage={'active':False,'requests':0}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if outage['active']:
   outage['requests']+=1;self.close_connection=True
   try:self.connection.shutdown(socket.SHUT_RDWR)
   except OSError:pass
   self.connection.close();return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/mock-idb.html'
results=[]
def test(name,fn):
 try:results.append({'name':name,'status':'PASS','detail':fn()})
 except Exception as e:results.append({'name':name,'status':'FAIL','detail':repr(e),'trace':traceback.format_exc()})
 print(json.dumps(results[-1],ensure_ascii=False),flush=True)
def ready(q):
 q.wait_for_function('!!window.idb && !!window.gate',timeout=8000)
def down(q):
 outage['active']=True;before=outage['requests']
 assert q.evaluate("""async()=>{try{await fetch('/uncached?'+Date.now(),{cache:'no-store'});return false}catch{return true}}""") and outage['requests']>before
def prime(q,asset):
 r=q.evaluate("""async id=>idb.primeIDB(media.ASSETS.find(a=>a.id===id))""",asset)
 assert r['asset']==asset and r['bytes']>0,r
 return r
def verify(q,asset):
 return q.evaluate("""async id=>{const a=media.ASSETS.find(a=>a.id===id);return (await idb.readIDB(a)).byteLength}""",asset)
def corrupt(q):
 q.evaluate("""async()=>{const a=media.ASSETS[0];await new Promise((res,rej)=>{const r=indexedDB.open(idb.DB,1);r.onerror=()=>rej(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction(idb.STORE,'readwrite');t.oncomplete=()=>{d.close();res()};t.onabort=()=>{d.close();rej(t.error)};t.objectStore(idb.STORE).put(new ArrayBuffer(a.bytes),media.assetURL(a))}})}""")
def finish(q,reason):
 q.wait_for_function('!!window.openingResult',timeout=6500);r=q.evaluate('openingResult');f=r['events'][-1];assert r['finishCount']==1 and f['reason']==reason and q.locator('#overlay').is_hidden(),r
 if reason=='ended':assert f['nativeEnded'] and f['elapsed']<=5000 and f['mediaTime']>=4.89,f
 return f
with sync_playwright() as p:
 engine=os.environ.get('ENGINE','chromium');bt=getattr(p,engine);b=bt.launch();print('IDB_ENGINE',engine,b.version,flush=True)
 def lifecycle(persistent):
  with tempfile.TemporaryDirectory(prefix='ux02-idb-') as profile:
   c=bt.launch_persistent_context(profile) if persistent else b.new_context()
   try:
    q=c.pages[0] if c.pages else c.new_page();q.goto(url);ready(q);r=prime(q,'4K');q.reload();ready(q);assert verify(q,'4K')==r['bytes'];down(q);assert verify(q,'4K')==r['bytes'];return r
   finally:outage['active']=False;c.close()
 test('IDB ephemeral reload and origin-outage read',lambda:lifecycle(False))
 test('IDB persistent reload and origin-outage read',lambda:lifecycle(True))
 def playback(asset,damage=False):
  c=b.new_context()
  try:
   q=c.new_page();q.goto(url);ready(q)
   if asset:prime(q,asset)
   if damage:corrupt(q)
   q.goto(url+'?fresh=1');ready(q);down(q);before=outage['requests']
   prepared=q.evaluate('prep({network:false})');expect=bool(asset and not damage);assert prepared==expect,q.evaluate('gate.report()')
   q.click('#launch');f=finish(q,'ended' if expect else 'not-ready')
   if expect:assert q.evaluate('openingResult.chosen')==asset
   assert outage['requests']==before
   return f
  finally:outage['active']=False;c.close()
 test('IDB 4K cached cold-document playback',lambda:playback('4K'))
 test('IDB FHD cached cold-document playback',lambda:playback('FHD'))
 test('IDB missing asset safe entry',lambda:playback(None))
 test('IDB corrupt asset safe entry',lambda:playback('4K',True))
 def worker_range():
  c=b.new_context()
  try:
   q=c.new_page();q.goto(url);ready(q);r=prime(q,'4K')
   q.evaluate("""async()=>{await navigator.serviceWorker.register('./adr021-sw-idb.mjs',{type:'module'});await navigator.serviceWorker.ready}""")
   q.reload();ready(q);q.wait_for_function('!!navigator.serviceWorker.controller',timeout=10000);assert verify(q,'4K')==r['bytes'];down(q);before=outage['requests']
   actual=q.evaluate("""async()=>{const u=media.assetURL(media.ASSETS[0]),out=[];for(const x of [null,'bytes=0-1','bytes=999999999-']){const r=await fetch(u,x?{headers:{Range:x},cache:'no-store'}:{cache:'no-store'});out.push([r.status,(await r.arrayBuffer()).byteLength])}return out}""")
   assert actual==[[200,r['bytes']],[206,2],[416,0]],actual;assert outage['requests']==before
   corrupt(q);bad=q.evaluate("""async()=>{const r=await fetch(media.assetURL(media.ASSETS[0]),{headers:{Range:'bytes=0-1'},cache:'no-store'});return [r.status,(await r.arrayBuffer()).byteLength]}""");assert bad==[503,0],bad
   return {'ranges':actual,'corruptFallback':bad}
  finally:outage['active']=False;c.close()
 test('IDB worker range and corrupt fallback after reload',worker_range)
 b.close()
server.shutdown();(root/f'idb-http-{engine}.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('IDB_SUMMARY',sum(r['status']=='PASS' for r in results),'/',len(results),flush=True);raise SystemExit(any(r['status']!='PASS' for r in results))
