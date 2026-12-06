import bpy,sys,json,hashlib
from pathlib import Path
p=Path(sys.argv[sys.argv.index('--')+1])
m=json.loads((p/'evidence.json').read_text())
for name,v in m['files'].items():
    f=p/name;assert f.stat().st_size==v['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==v['sha256']
s=bpy.context.scene
assert s.camera and s.render.engine=='CYCLES' and s.unit_settings.scale_length==100
assert (s.render.resolution_x,s.render.resolution_y)==(540,960)
assert len(bpy.data.objects)==m['objects'] and len(bpy.data.meshes)==m['meshes']
assert sum(len(x.polygons) for x in bpy.data.meshes)==m['faces']
for g,lohi in m['ship_bounds'].items():
    L=.3 if g=='ship:EX-01' else 20
    pts=[o.matrix_world@v.co for o in bpy.data.collections[g].objects for v in o.data.vertices]
    assert abs(max(v.x for v in pts)-min(v.x for v in pts)-L)<1e-4
assert tuple(bpy.data.images.load(str(p/'hero.png')).size)==(540,960)
print('PASS saved blend reopened, hashes, camera, mesh counts, ship lengths, PNG dimensions')
