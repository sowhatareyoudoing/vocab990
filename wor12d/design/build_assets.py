"""Run from any directory: blender -b -t 2 --python build_assets.py.
Prototype only; creates per-building .blend master and GLB export. No external assets."""
import bpy, json
from pathlib import Path
root=Path(__file__).resolve().parent
spec=json.loads((root/'modules.json').read_text(encoding='utf-8'))
out=root/'blender-output'
out.mkdir(exist_ok=True)
def rgb(h):
    s=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in s]
for m in spec['models']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    mats={}
    for key,h in spec['palette'].items():
        mat=bpy.data.materials.new(key);mat.use_nodes=True
        bs=mat.node_tree.nodes.get('Principled BSDF');c=rgb(h)
        bs.inputs['Base Color'].default_value=(*c,1)
        bs.inputs['Metallic'].default_value=.45 if key in ('white','titanium') else 0
        bs.inputs['Roughness'].default_value=.65
        if key in ('cyan','amber'):
            bs.inputs['Emission Color'].default_value=(*c,1)
            bs.inputs['Emission Strength'].default_value=.6
        mats[key]=mat
    for i,(x,y,z,w,h,d,k) in enumerate(m['boxes']):
        # Blender Z up; glTF +Z front corresponds to Blender -Y.
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x+w/2-m['size'][0]*2,-(z+d/2-m['size'][1]*2),y+h/2))
        ob=bpy.context.object;ob.name=f"{m['id']}_{i:03}_{k}"
        ob.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        ob.data.materials.append(mats[k])
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(m['id']+'.blend')))
    # Join by material to reduce draw calls; retain master as separate editable cubes.
    for key in mats:
        objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mats[key]]
        if not objs: continue
        bpy.ops.object.select_all(action='DESELECT')
        for ob in objs: ob.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        bpy.ops.object.join()
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.export_scene.gltf(filepath=str(out/(m['id']+'.glb')),export_format='GLB',export_yup=True)
