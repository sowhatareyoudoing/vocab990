from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json,time,os,socket,traceback,tempfile
root=Path(__file__).resolve().parent
outage={'active':False,'requests':0}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  if outage['active']:
   outage['requests']+=1
   self.close_connection=True
   try:self.connection.shutdown(socket.SHUT_RDWR)
   except OSError:pass
   self.connection.close();return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/mock-idb.html'
results=[]
def test(name,fn):
 try: results.append(dict(name=name,status='PASS',detail=fn()))
 except Exception as e: results.append(dict(name=name,status='FAIL',detail=repr(e),trace=traceback.format_exc()))
 print(json.dumps(results[-1],ensure_ascii=False),flush=True)
with sync_playwright() as p:
 engine=os.environ.get('ENGINE','chromium'); opts={'executable_path':os.environ['CHROMIUM'],'args':['--no-sandbox']} if engine=='chromium' and 'CHROMIUM' in os.environ else {}; b=getattr(p,engine).launch(**opts);print('ENGINE',engine,b.version,'HTTP',url,flush=True);ctx=b.new_context(viewport={'width':390,'height':844});errors=[]
 def page(query=''):
  q=ctx.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url+query,timeout=8000);q.wait_for_function('!!window.gate',timeout=8000);return q
 def run_clean(name,fn):
  try:test(name,fn)
  finally:
   outage['active']=False
   for pg in list(ctx.pages):pg.close()
 def finish(q,reason=None):
  q.wait_for_function('!!window.openingResult',timeout=6500);r=q.evaluate('openingResult');f=r['events'][-1];assert r['finishCount']==1,r;assert q.locator('#overlay').is_hidden();assert f['elapsed']<=5050,f
  if reason:assert f['reason']==reason,f
  if reason=='ended':assert f['elapsed']<=5000 and f['nativeEnded'] and f['mediaTime']>=4.89,f
  return dict(asset=r['chosen'],**f)
 def ready(q,**opts):assert q.evaluate('(o)=>prep(o)',opts)
 def play4k():
  q=page('?first');ready(q,network=True);assert q.evaluate('gate.report().chosen')=='4K';q.click('#launch');f=finish(q,'ended');assert q.locator('#route').inner_text()=='최초 온보딩';q.close();return f
 run_clean('4K actual full playback',play4k)
 def playfhd():
  q=page('?resume');ready(q,network=True,allow4K=False);q.check('#sound');q.click('#launch');f=finish(q,'ended');assert f['asset']=='FHD' and not f['muted'];assert q.locator('#route').inner_text()=='기존 세션 복귀';q.close();return f
 run_clean('FHD actual full playback sound state',playfhd)
 def fallback():
  q=page();q.evaluate('async()=>{await new Promise((res,rej)=>{const r=indexedDB.deleteDatabase(idb.DB);r.onsuccess=res;r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error("blocked"))})}');q.route('**/*4K.mp4*',lambda r:r.fulfill(status=404));ready(q,network=True);assert q.evaluate('gate.report().chosen')=='FHD';q.click('#launch');q.click('#skip');f=finish(q,'skip');q.close();return f
 test('4K 404 then FHD before playback / skip',fallback)
 def cold():
  q=page();q.evaluate('window.prep({network:true});gate.launch()');f=finish(q,'not-ready');q.wait_for_timeout(250);assert q.evaluate('gate.report().finishCount')==1;q.close();return f
 test('slow or pending preparation no extra wait',cold)
 def reduced():
  # Establish native media preference before document/gate creation, not after page load.
  reduced_ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');q=reduced_ctx.new_page();q.on('pageerror',lambda e:errors.append(str(e)))
  try:
   q.goto(url);q.wait_for_function('!!window.gate');q.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches",timeout=5000);q.evaluate('gate.launch()');f=finish(q,'reduced-motion');return f
  finally:reduced_ctx.close()
 test('reduced motion',reduced)
 def reject(both):
  q=page();ready(q,network=True,allow4K=False);q.evaluate('both=>{const v=document.querySelector("video"),orig=v.play.bind(v);v.play=()=>both||!v.muted?Promise.reject(new DOMException("blocked","NotAllowedError")):orig()}',both);q.evaluate('gate.launch({sound:true})');f=finish(q,'play-rejected' if both else 'ended');assert f['muted'];q.close();return f
 test('injected audible denial -> muted playback',lambda:reject(False));test('injected audible and muted denial',lambda:reject(True))
 def failure():
  q=page();ready(q,network=True,allow4K=False);q.evaluate('gate.launch();document.querySelector("video").dispatchEvent(new Event("error"));gate.launch()');f=finish(q,'media-error');q.close();return f
 test('injected media error / duplicate launch',failure)
 def stalled():
  q=page();ready(q,network=True,allow4K=False);q.evaluate('document.querySelector("video").play=()=>new Promise(()=>{});gate.launch()');f=finish(q,'deadline');q.close();return f
 test('injected stalled play deadline',stalled)
 def background():
  q=page();ready(q,network=True,allow4K=False);q.evaluate('gate.launch();Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));gate.launch()');f=finish(q,'background');q.close();return f
 test('injected background / no replay',background)
 def ranges():
  q=page();r=q.evaluate('''async()=>{const a=media.ASSETS[0],b=await idb.readOptionalIDB(a,{network:true});const cases=[null,'bytes=0-1','bytes=-2','bytes=10-','bytes=999999999-','bytes=5-2','bytes=0-1,3-4'];return Promise.all(cases.map(async x=>{const r=media.rangeResponse(b,x);return [x,r.status,(await r.arrayBuffer()).byteLength,r.headers.get('Content-Range')]}))}''');assert [v[1] for v in r]==[200,206,206,206,416,416,416];assert r[1][2]==r[2][2]==2;q.close();return r
 test('range helper actual verified bytes',ranges)
 def layout():
  q=page();ready(q,network=True,allow4K=False);q.evaluate('gate.launch()');r=[]
  for w in [320,375,390,430]:
   q.set_viewport_size({'width':w,'height':844});x=q.locator('#skip').bounding_box();assert x['x']>=0 and x['x']+x['width']<=w and x['height']>=44;x['viewport']=w;r.append(x)
  q.click('#skip');finish(q,'skip');q.close();return r
 test('320–430px skip layout',layout)
 def hostfail():
  q=page();q.evaluate('gate.launch({hostSafe:false})');f=finish(q,'host-protection');q.close();return f
 test('host protection priority',hostfail)
 def stale():
  q=page();ready(q,network=True,allow4K=False);q.evaluate('''()=>{const v=document.querySelector('video');v.play=()=>new Promise((_,rej)=>window.late=rej);gate.launch({sound:true});gate.stop();late(new DOMException('blocked','NotAllowedError'));gate.launch()}''');f=finish(q,'host-stop');q.wait_for_timeout(50);assert q.evaluate('gate.report().finishCount')==1;q.close();return f
 test('late rejected play / duplicate launch',stale)
 def clear(q):
  q.evaluate("""async()=>{await new Promise((res,rej)=>{const r=indexedDB.deleteDatabase(idb.DB);r.onsuccess=res;r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('blocked'))})}""")
 def poison(q):
  q.evaluate("""async()=>{const a=media.ASSETS[0];await new Promise((res,rej)=>{const r=indexedDB.open(idb.DB,1);r.onerror=()=>rej(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction(idb.STORE,'readwrite');t.oncomplete=()=>{d.close();res()};t.onabort=()=>{d.close();rej(t.error)};t.objectStore(idb.STORE).put(new ArrayBuffer(a.bytes),media.assetURL(a))}})}""")
 def corrupt4k():
  q=page();clear(q)
  try:
   q.evaluate("""async()=>{for(const a of media.ASSETS)await idb.primeIDB(a)}""");poison(q)
   ready(q,network=False);assert q.evaluate('gate.report().chosen')=='FHD';q.click('#launch');q.click('#skip');return finish(q,'skip')
  finally:clear(q);q.close()
 run_clean('corrupt IDB 4K falls back to verified FHD before playback',corrupt4k)
 def repair():
  q=page();clear(q)
  try:
   result=q.evaluate("""async()=>{const a=media.ASSETS[0];await idb.primeIDB(a);return a.bytes}""");poison(q)
   repaired=q.evaluate("""async()=>idb.primeIDB(media.ASSETS[0])""");assert repaired['source']=='network' and repaired['bytes']==result,repaired
   assert q.evaluate("""async()=> (await idb.readIDB(media.ASSETS[0])).byteLength""")==result
   return repaired
  finally:clear(q);q.close()
 run_clean('corrupt IDB record verified network repair',repair)
 def denied_storage(network):
  q=page();clear(q)
  try:
   q.evaluate("""()=>{IDBFactory.prototype.open=()=>{throw new DOMException('injected storage denial','SecurityError')}}""")
   prepared=q.evaluate('(network)=>prep({network})',network)
   assert prepared==network,q.evaluate('gate.report()')
   q.evaluate('gate.launch()')
   return finish(q,'ended' if network else 'not-ready')
  finally:q.close()
 run_clean('IDB denied cache-only safe exit',lambda:denied_storage(False))
 run_clean('IDB denied explicitly permitted network decode',lambda:denied_storage(True))
 def abort_prime():
  q=page();clear(q)
  try:
   result=q.evaluate("""async()=>{const a=media.ASSETS[0],c=new AbortController();let requests=0;c.abort();try{await idb.primeIDB(a,{signal:c.signal,request:async()=>{requests++;throw Error('unexpected')}});return {rejected:false,requests}}catch(e){return {rejected:true,requests,error:e.message}}}""")
   assert result=={'rejected':True,'requests':0,'error':'aborted'},result;return result
  finally:q.close()
 run_clean('pre-aborted prime has no fetch',abort_prime)
 def noncold():
  q=page();q.reload();q.wait_for_function('!!window.gate');ready(q,network=True,allow4K=False);q.click('#launch');return finish(q,'non-cold-navigation')
 run_clean('reload never replays prepared video',noncold)
 def pagehide():
  q=page();ready(q,network=True,allow4K=False);q.evaluate("gate.launch();window.dispatchEvent(new Event('pagehide'));gate.launch()");return finish(q,'pagehide')
 run_clean('pagehide ends once and prevents replay',pagehide)
 def play4kaudible():
  q=page();ready(q,network=True);q.check('#sound');q.click('#launch');f=finish(q,'ended');assert f['asset']=='4K' and not f['muted'];return f
 run_clean('4K audible user-gesture playback',play4kaudible)
 # Sequential repeat runs; failure cleanup prevents leftover video tabs from burdening later runs.
 for i in range(1,4):
  run_clean('4K playback repeat '+str(i),play4k)
  run_clean('FHD audible playback repeat '+str(i),playfhd)
 test('page errors',lambda: (errors if not errors else (_ for _ in ()).throw(AssertionError(errors))))
 b.close()
(root/f'adr021-idb-gate-{engine}.json').write_text(json.dumps({'engine':engine,'results':results},ensure_ascii=False,indent=2));server.shutdown();print('IDB_GATE_SUMMARY',sum(x['status']=='PASS' for x in results),'/',len(results),flush=True);raise SystemExit(any(x['status']!='PASS' for x in results))
