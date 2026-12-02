# Actual media decoding in a standalone document; no HTTP, cache or SW claims.
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,re,os
root=Path(__file__).resolve().parent
html=(root/'mock.html').read_text().split('<script type="module">')[0]
mod=(root/'optional-media.mjs').read_text().replace('export ','')+'\n'+re.sub(r'^import .*\n','',(root/'gate-v2.mjs').read_text()).replace('export ','')
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox']);print('Chromium',b.version,flush=True)
 for name,file,allow,mode in [('4K','VOCAB990_XV_apotheosis_4K.mp4',True,'normal'),('FHD','VOCAB990_XV_apotheosis_mobile.mp4',False,'normal'),('FHD muted retry','VOCAB990_XV_apotheosis_mobile.mp4',False,'deny'),('FHD skip layout','VOCAB990_XV_apotheosis_mobile.mp4',False,'skip')]:
  q=b.new_page(viewport={'width':390,'height':844});errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
  try:
   q.set_content(html);q.add_script_tag(content=mod);data=base64.b64encode((root/'assets'/file).read_bytes()).decode()
   ready=q.evaluate('''async ({data,allow,mode})=>{const $=id=>document.getElementById(id),v=$('video');const gate=createOpening({video:v,overlay:$('overlay'),skip:$('skip'),logo:$('logo'),read:async()=>Uint8Array.from(atob(data),c=>c.charCodeAt(0)),finish:r=>window.openingResult=r});window.gate=gate; if(mode==='deny'){const play=v.play.bind(v);v.play=()=>v.muted?play():Promise.reject(new DOMException('blocked','NotAllowedError'))} $('launch').onclick=()=>gate.launch({sound:mode==='deny'});return gate.prepare({allow4K:allow})}''',dict(data=data,allow=allow,mode=mode));assert ready,'media preparation failed'
   q.click('#launch');layout=[]
   if mode=='skip':
    for w in [320,375,390,430]:
     q.set_viewport_size({'width':w,'height':844});x=q.locator('#skip').bounding_box();assert x['x']>=0 and x['x']+x['width']<=w and x['height']>=44;layout.append({'width':w,'button':x})
    q.click('#skip')
   q.wait_for_function('!!window.openingResult',timeout=6500);r=q.evaluate('openingResult');f=r['events'][-1];assert r['finishCount']==1 and q.locator('#overlay').is_hidden();assert not errors,errors
   expected='skip' if mode=='skip' else 'ended';status='PASS' if f['reason']==expected and f['elapsed']<=5000 else 'FAIL';results.append(dict(name=name,status=status,detail=r,layout=layout))
  except Exception as e:results.append(dict(name=name,status='FAIL',detail=str(e),errors=errors))
  print(json.dumps(results[-1],ensure_ascii=False),flush=True);q.close()
 b.close()
(root/'adr021-original-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
