import hashlib,json,zipfile,sys,subprocess
from pathlib import Path
p=Path(sys.argv[1]);sha=lambda b:hashlib.sha256(b).hexdigest()
assert p.stat().st_size==4338913 and sha(p.read_bytes())=='dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025'
with zipfile.ZipFile(p) as z:
 assert z.testzip() is None
 m=json.loads(z.read('VOCAB990_APOTHEOSIS_MANIFEST.json'));assert set(z.namelist())==set(m['files'])|{'VOCAB990_APOTHEOSIS_MANIFEST.json'};assert len(z.namelist())==6
 for n,v in m['files'].items():
  b=z.read(n);assert len(b)==v['bytes'] and sha(b)==v['sha256'];print('PASS',n,len(b),sha(b))
  if n.endswith('.mp4'):
   a=Path(__file__).parent/'assets'/n;assert a.read_bytes()==b
   info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(a)]));v,audio=info['streams'];assert v['codec_name']=='h264' and audio['codec_name']=='aac';assert v['nb_frames']=='294' and v['r_frame_rate']=='60/1' and float(info['format']['duration'])==4.9;assert audio['sample_rate']=='48000' and audio['channels']==2;assert (v['width'],v['height'])==((2160,3840) if '_4K' in n else (1080,1920));print('SPEC PASS',n)
print('ZIP SHA256 / CRC / manifest / assets match PASS')
