from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json,time,os,socket,traceback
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
 def finish(q,reason=None):
  q.wait_for_function('!!window.openingResult',timeout=6500);r=q.evaluate('openingResult');f=r['events'][-1];assert r['finishCount']==1,r;assert q.locator('#overlay').is_hidden();assert f['elapsed']<=5050,f
  if reason:assert f['reason']==reason,f
  if reason=='ended':assert f['elapsed']<=5000 and f['nativeEnded'] and f['mediaTime']>=4.89,f
  return dict(asset=r['chosen'],**f)
 def ready(q,**opts):assert q.evaluate('(o)=>prep(o)',opts)
 def play4k():
  q=page('?first');ready(q,network=True);assert q.evaluate('gate.report().chosen')=='4K';q.click('#launch');f=finish(q,'ended');assert q.locator('#route').inner_text()=='최초 온보딩';q.close();return f
 test('4K actual full playback',play4k)
 def playfhd():
  q=page('?resume');ready(q,network=True,allow4K=False);q.check('#sound');q.click('#launch');f=finish(q,'ended');assert f['asset']=='FHD' and not f['muted'];assert q.locator('#route').inner_text()=='기존 세션 복귀';q.close();return f
 test('FHD actual full playback sound state',playfhd)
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
 def worker_range():
  # Independent fresh context prevents unrelated prior case storage state from masking a worker test.
  worker_ctx=b.new_context(viewport={'width':390,'height':844});q=worker_ctx.new_page();q.on('pageerror',lambda e:errors.append(str(e)))
  try:
   q.goto(url);q.wait_for_function('!!window.media')
   primed=q.evaluate("""async()=>{const {primeOptional}=await import('./optional-cache-qa.mjs');return primeOptional(media.ASSETS[0])}""")
   assert primed['verified'] and primed['asset']=='4K',primed
   q.evaluate("""async()=>{await navigator.serviceWorker.register('./adr021-sw-v2.mjs',{type:'module'});await navigator.serviceWorker.ready}""")
   q.reload();q.wait_for_function('!!navigator.serviceWorker.controller && !!window.media',timeout=10000)
   persisted=q.evaluate("""async()=>{try{const a=media.ASSETS[0],c=await caches.open(media.CACHE),hit=await c.match(media.assetURL(a));const b=await media.verify(hit,a);return {ok:true,bytes:b.byteLength}}catch(e){return {ok:false,error:String(e)}}}""")
   assert persisted['ok'],{'cacheAfterReload':persisted}
   network_down(q);before=outage['requests']
   result=q.evaluate("""async()=>{const a=media.ASSETS[0],u=media.assetURL(a);return Promise.all([null,'bytes=0-1','bytes=999999999-'].map(async x=>{const r=await fetch(u,x?{headers:{Range:x},cache:'no-store'}:{cache:'no-store'});return [r.status,(await r.arrayBuffer()).byteLength,r.headers.get('Content-Range'),r.headers.get('X-UX02-QA-Cache'),r.headers.get('X-UX02-QA-Detail')]}))}""")
   assert [x[0] for x in result]==[200,206,416],result;assert result[1][1]==2;assert outage['requests']==before,{'unexpectedNetworkRequests':outage['requests']-before}
   # A corrupt cache must not be served; verified full response only, network unavailable.
   q.evaluate("""async()=>{const a=media.ASSETS[0],c=await caches.open(media.CACHE);await c.put(media.assetURL(a),new Response(new Uint8Array(a.bytes)))}""")
   corrupt=q.evaluate("""async()=>{const r=await fetch(media.assetURL(media.ASSETS[0]),{headers:{Range:'bytes=0-1'},cache:'no-store'});return [r.status,(await r.arrayBuffer()).byteLength]}""")
   assert corrupt==[503,0],corrupt
   return {'originSocketOutage':True,'ranges':result,'corruptFallback':corrupt}
  finally:
   outage['active']=False
   try:q.evaluate('async()=>{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister()}')
   finally:worker_ctx.close()
 test('actual optional worker origin-offline HTTP range and corrupt fallback',worker_range)
 test('page errors',lambda: (errors if not errors else (_ for _ in ()).throw(AssertionError(errors))))
 b.close()
(root/f'adr021-http-v2-{engine}.json').write_text(json.dumps({'engine':engine,'results':results},ensure_ascii=False,indent=2));server.shutdown();print('SUMMARY',sum(x['status']=='PASS' for x in results),'/',len(results),flush=True);raise SystemExit(any(x['status']!='PASS' for x in results))
