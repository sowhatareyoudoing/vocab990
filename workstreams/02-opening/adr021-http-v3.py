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
Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/mock.html'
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
  q=page();q.evaluate('async()=>{await caches.delete(media.CACHE)}');q.route('**/*4K.mp4*',lambda r:r.fulfill(status=404));ready(q,network=True);assert q.evaluate('gate.report().chosen')=='FHD';q.click('#launch');q.click('#skip');f=finish(q,'skip');q.close();return f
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
 def network_down(q):
  outage['active']=True
  before=outage['requests']
  # Verify an uncached real network request fails, with the origin socket closed.
  blocked=q.evaluate("""async()=>{try{await fetch('/offline-probe?nonce='+Date.now(),{cache:'no-store'});return false}catch{return true}}""")
  assert blocked and outage['requests']>before,{'blocked':blocked,'requests':outage['requests']-before}
 def persist(q,asset):
  # readOptional schedules Cache.put asynchronously; verify the actual persisted entry before outage.
  q.evaluate("""async id=>{const a=media.ASSETS.find(x=>x.id===id);await media.readOptional(a,{network:true})}""",asset)
  deadline=time.monotonic()+5
  while True:
   saved=q.evaluate("""async id=>{try{const a=media.ASSETS.find(x=>x.id===id),c=await caches.open(media.CACHE);await media.verify(await c.match(media.assetURL(a)),a);return true}catch{return false}}""",asset)
   if saved is True:break
   assert time.monotonic()<deadline,{'cachePersistenceTimeout':asset}
   time.sleep(.05)
 def offline(kind):
  q=page()
  try:
   q.evaluate('async()=>{await caches.delete(media.CACHE)}')
   if kind in ['cached','cached4k']:persist(q,'FHD' if kind=='cached' else '4K')
   elif kind=='corrupt':q.evaluate("""async()=>{const a=media.ASSETS[0],c=await caches.open(media.CACHE);await c.put(media.assetURL(a),new Response(new Uint8Array(a.bytes)))}""")
   network_down(q);before=outage['requests']
   result=q.evaluate('prep({network:false})');expect=kind in ['cached','cached4k']
   assert result==expect,{'prepared':result,'expected':expect,'gate':q.evaluate('gate.report()')}
   q.evaluate('gate.launch()');f=finish(q,'ended' if expect else 'not-ready')
   assert outage['requests']==before,{'unexpectedNetworkRequests':outage['requests']-before}
   if expect:assert f['asset']==('FHD' if kind=='cached' else '4K'),f
   return dict(originSocketOutage=True,**f)
  finally:outage['active']=False;q.close()
 test('origin offline optional cached FHD actual playback',lambda:offline('cached'));test('origin offline missing',lambda:offline('missing'));test('origin offline corrupt hash',lambda:offline('corrupt'))
 test('origin offline optional cached 4K actual playback',lambda:offline('cached4k'))
 def ranges():
  q=page();r=q.evaluate('''async()=>{const a=media.ASSETS[0],b=await media.readOptional(a,{network:true});const cases=[null,'bytes=0-1','bytes=-2','bytes=10-','bytes=999999999-','bytes=5-2','bytes=0-1,3-4'];return Promise.all(cases.map(async x=>{const r=media.rangeResponse(b,x);return [x,r.status,(await r.arrayBuffer()).byteLength,r.headers.get('Content-Range')]}))}''');assert [v[1] for v in r]==[200,206,206,206,416,416,416];assert r[1][2]==r[2][2]==2;q.close();return r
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
 def snapshot(q,label):
  d=q.evaluate("""async()=>{const a=media.ASSETS[0],u=media.assetURL(a),d={url:u,origin:location.origin,secure:isSecureContext,controller:navigator.serviceWorker.controller?.scriptURL??null};try{d.names=await caches.keys();const c=await caches.open(media.CACHE);d.keys=(await c.keys()).map(r=>r.url);const hit=await c.match(u);d.hit=!!hit;d.status=hit?.status??null;d.range=hit?.headers.get('Content-Range')??null;d.type=hit?.type??null;try{d.bytes=(await media.verify(hit,a)).byteLength;d.verified=true}catch(e){d.verified=false;d.error=String(e)}}catch(e){d.error=String(e)}return d}""")
  print('CACHE_SNAPSHOT',label,json.dumps(d,ensure_ascii=False),flush=True);return d
 def prime(q):
  result=q.evaluate("""async()=>{const {primeOptional}=await import('./optional-cache-qa.mjs');return primeOptional(media.ASSETS[0])}""")
  assert result['verified'] and result['asset']=='4K',result
 def load(q):
  q.goto(url,timeout=8000);q.wait_for_function('!!window.media',timeout=8000)
 def reload(q):
  q.reload(timeout=8000);q.wait_for_function('!!window.media',timeout=8000)
 def cache_lifetime(persistent):
  # A distinct profile for each case; no sharing with production or learner state.
  with tempfile.TemporaryDirectory(prefix='ux02-profile-') as profile:
   c=getattr(p,engine).launch_persistent_context(profile,viewport={'width':390,'height':844},**opts) if persistent else b.new_context(viewport={'width':390,'height':844})
   q=c.pages[0] if c.pages else c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));label='persistent' if persistent else 'ephemeral'
   try:
    load(q);prime(q);before=snapshot(q,label+' before plain reload');assert before['verified'],before
    reload(q);after=snapshot(q,label+' after plain reload');assert after['verified'],after
    return {'before':before,'after':after}
   finally:c.close()
 test('ephemeral cache survives plain reload',lambda:cache_lifetime(False))
 test('persistent profile cache survives plain reload',lambda:cache_lifetime(True))
 def worker_range(persistent,prime_after_control=False):
  with tempfile.TemporaryDirectory(prefix='ux02-worker-profile-') as profile:
   c=getattr(p,engine).launch_persistent_context(profile,viewport={'width':390,'height':844},**opts) if persistent else b.new_context(viewport={'width':390,'height':844})
   q=c.pages[0] if c.pages else c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));label=('persistent' if persistent else 'ephemeral')+(' controlled-prime' if prime_after_control else ' pre-registration-prime')
   try:
    load(q)
    if not prime_after_control:
     prime(q);d=snapshot(q,label+' before registration');assert d['verified'],d
    q.evaluate("""async()=>{await navigator.serviceWorker.register('./adr021-sw-v2.mjs',{type:'module'});await navigator.serviceWorker.ready}""")
    d=snapshot(q,label+' after registration')
    if not prime_after_control:assert d['verified'],d
    reload(q);q.wait_for_function('!!navigator.serviceWorker.controller',timeout=10000)
    if prime_after_control:
     prime(q);d=snapshot(q,label+' after controlled prime');assert d['verified'],d
     reload(q);q.wait_for_function('!!navigator.serviceWorker.controller',timeout=10000)
    d=snapshot(q,label+' after controlled reload');assert d['verified'],d
    network_down(q);before=outage['requests']
    result=q.evaluate("""async()=>{const a=media.ASSETS[0],u=media.assetURL(a);const out=[];for(const x of [null,'bytes=0-1','bytes=999999999-']){const r=await fetch(u,x?{headers:{Range:x},cache:'no-store'}:{cache:'no-store'});out.push([r.status,(await r.arrayBuffer()).byteLength,r.headers.get('Content-Range'),r.headers.get('X-UX02-QA-Cache'),r.headers.get('X-UX02-QA-Detail')])}return out}""")
    assert [x[0] for x in result]==[200,206,416],result;assert result[1][1]==2;assert outage['requests']==before,{'unexpectedNetworkRequests':outage['requests']-before}
    q.evaluate("""async()=>{const a=media.ASSETS[0],c=await caches.open(media.CACHE);await c.put(media.assetURL(a),new Response(new Uint8Array(a.bytes)))}""")
    corrupt=q.evaluate("""async()=>{const r=await fetch(media.assetURL(media.ASSETS[0]),{headers:{Range:'bytes=0-1'},cache:'no-store'});return [r.status,(await r.arrayBuffer()).byteLength]}""")
    assert corrupt==[503,0],corrupt
    return {'originSocketOutage':True,'ranges':result,'corruptFallback':corrupt}
   finally:
    outage['active']=False;c.close()
 test('ephemeral worker offline range and corrupt fallback',lambda:worker_range(False))
 test('persistent worker offline range and corrupt fallback',lambda:worker_range(True))
 test('persistent controlled-prime reload worker range and corrupt fallback',lambda:worker_range(True,True))
 # Sequential repeat runs; failure cleanup prevents leftover video tabs from burdening later runs.
 for i in range(1,4):
  run_clean('4K playback repeat '+str(i),play4k)
  run_clean('FHD audible playback repeat '+str(i),playfhd)
 test('page errors',lambda: (errors if not errors else (_ for _ in ()).throw(AssertionError(errors))))
 b.close()
(root/f'adr021-http-v3-{engine}.json').write_text(json.dumps({'engine':engine,'results':results},ensure_ascii=False,indent=2));server.shutdown();print('SUMMARY',sum(x['status']=='PASS' for x in results),'/',len(results),flush=True);raise SystemExit(any(x['status']!='PASS' for x in results))
