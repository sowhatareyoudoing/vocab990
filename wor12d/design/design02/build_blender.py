"""Run Blender 4.x background. Unexecuted in DESIGN-02 environment."""
import bpy, json, math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
SPEC=json.loads((ROOT/'modules.json').read_text(encoding='utf8'))
OUT=ROOT/'blender-output';OUT.mkdir(exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
def materials():
    mats={}
    for k,h in SPEC['palette'].items():
        s=[int(h[i:i+2],16)/255 for i in (1,3,5)];c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in s]
        m=bpy.data.materials.new(k);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=.45 if k in ('white','titanium') else 0;bs.inputs['Roughness'].default_value=.65
        if k in ('cyan','amber'):bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=.6
        mats[k]=m
    return mats
def build(m,mats,offset=(0,0)):
    for i,(x,y,z,w,h,d,k) in enumerate(m['boxes']):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(offset[0]+x+w/2-m['size'][0]*2,-(offset[1]+z+d/2-m['size'][1]*2),y+h/2))
        o=bpy.context.object;o.name=f"{m['id']}_{i:03}_{k}";o.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mats[k])
def export(m):
    reset();mats=materials();build(m,mats);bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(m['id']+'.blend')))
    for mat in mats.values():
        objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
        if not objs:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.export_scene.gltf(filepath=str(OUT/(m['id']+'.glb')),export_format='GLB',export_yup=True)
def render(name,models,board=None):
    reset();mats=materials();center=(16,-14,2) if board else (0,0,4.2)
    for m,offset in models:build(m,mats,offset)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(center[0],center[1],-.25));o=bpy.context.object;o.dimensions=(32 if board else 9,28 if board else 9,.5);o.data.materials.append(mats['line'])
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.render.resolution_x=1200;scene.render.resolution_y=900;scene.render.resolution_percentage=100;scene.world=bpy.data.worlds.new('Space');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.055,.09,1)
    def aim(o):o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler()
    for pos,energy,color,size in [((20,-18,30),3000,(.8,.9,1),12),((-18,-8,18),1500,(.65,.8,1),10),((10,20,12),1700,(1,.75,.45),8)]:
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;aim(o)
    bpy.ops.object.camera_add(location=(center[0]+36,center[1]-36,center[2]+29));cam=bpy.context.object;aim(cam);cam.data.type='ORTHO';cam.data.ortho_scale=42 if board else 15;scene.camera=cam;scene.render.filepath=str(OUT/name);bpy.ops.render.render(write_still=True)
for m in SPEC['models']+[SPEC['baseline']]:export(m)
render('command_before.png',[(SPEC['baseline'],(0,0))]);render('command_after.png',[(SPEC['models'][0],(0,0))]);lookup={m['id']:m for m in SPEC['models']};render('outpost.png',[(lookup[i],(x*4+lookup[i]['size'][0]*2,z*4+lookup[i]['size'][1]*2)) for i,x,z in SPEC['placements']],True)
