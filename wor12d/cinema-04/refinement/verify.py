import bpy,sys,json,hashlib
from pathlib import Path
p=Path(sys.argv[sys.argv.index('--')+1])
m=json.loads((p/'evidence.json').read_text())
for name,v in m['files'].items():
    f=p/name
    assert f.stat().st_size==v['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==v['sha256']
s=bpy.context.scene
assert s.render.resolution_x==540 and s.render.resolution_y==960
assert s.camera and s.render.engine=='CYCLES' and s.unit_settings.scale_length==100
assert len(bpy.data.objects)==m['objects']
assert sum(len(x.polygons) for x in bpy.data.meshes)==m['faces']
img=bpy.data.images.load(str(p/'hero.png'))
assert tuple(img.size)==(540,960)
assert m['candidate']=='04B'
for g,L in [('capital_A',20),('capital_B',20),('explorer',.3)]:
    lo,hi=m['bbox_by_group'][g]
    assert abs(hi[0]-lo[0]-L)<1e-5
print('PASS blend reopened, PNG size, file hashes, geometry counts and camera')
