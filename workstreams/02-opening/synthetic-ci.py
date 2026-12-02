# Self-authored synthetic fixture only. No approved media bytes in CI.
import hashlib,json,shutil,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parent; dst=Path(sys.argv[1]).resolve(); dst.mkdir(parents=True,exist_ok=True); (dst/'assets').mkdir(exist_ok=True)
for name in ['gate.mjs','gate-test.mjs','gate-v2.mjs','gate-v2-test.mjs','mock.html','optional-media.mjs','adr021-http.py','adr021-http-v2.py','adr021-http-v3.py','adr021-sw.mjs','adr021-sw-v2.mjs','optional-cache-qa.mjs','cache-prime-test.mjs','idb-asset-qa.mjs','adr021-sw-idb.mjs','mock-idb.html','adr021-idb-http.py','adr021-idb-gate.py']:
 shutil.copyfile(root/name,dst/name)
manifest=[]
for id,w,h in [('4K',2160,3840),('FHD',1080,1920)]:
 name=f'synthetic-{id}.mp4'; p=dst/'assets'/name
 subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=c=black:s={w}x{h}:r=60:d=4.9','-f','lavfi','-i','sine=frequency=220:sample_rate=48000:duration=4.9','-vf','drawbox=x=iw/4:y=ih/4:w=iw/2:h=ih/2:color=lime:t=fill','-c:v','libx264','-threads','2','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac','-ac','2','-t','4.9','-movflags','+faststart',str(p)],check=True)
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)])); v=next(s for s in probe['streams'] if s['codec_type']=='video');assert (v['width'],v['height'],int(v['nb_frames']),v['avg_frame_rate'])==(w,h,294,'60/1');assert abs(float(probe['format']['duration'])-4.9)<.001
 manifest.append(dict(id=id,file=name,bytes=p.stat().st_size,sha=hashlib.sha256(p.read_bytes()).hexdigest()));print('SYNTHETIC',manifest[-1],flush=True)
 subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(p),'-f','null','-'],check=True)
p=dst/'optional-media.mjs'; s=p.read_text(); end=s.index('export const CACHE='); p.write_text('export const ASSETS=Object.freeze('+json.dumps(manifest)+'.map(Object.freeze));\n'+s[end:]);p=dst/'mock.html';p.write_text(p.read_text().replace("'./gate.mjs'","'./gate-v2.mjs'"))
print('SYNTHETIC FIXTURES ONLY; not ENGRAM XV or APOTHEOSIS',flush=True)
