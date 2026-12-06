import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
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
assert not any(m.type=='WEIGHTED_NORMAL' for o in bpy.data.objects for m in o.modifiers)
assert any(m.type=='BEVEL' for o in bpy.data.objects for m in o.modifiers)
for g in ['ship:CAP_TRANSIT','ship:EX-01']:
    pts=[o.matrix_world@v.co for o in bpy.data.collections[g].objects for v in o.data.vertices]
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    q=[world_to_camera_view(s,s.camera,Vector((x,y,z))) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    assert all(v.z>0 and 0<v.x<1 and 0<v.y<1 for v in q),(g,q)
assert tuple(bpy.data.images.load(str(p/'hero.png')).size)==(540,960)
print('PASS reopened strict ship frame bounds and planar normals / bevel policy')
print('PASS saved blend reopened, hashes, camera, mesh counts, ship lengths, PNG dimensions')
