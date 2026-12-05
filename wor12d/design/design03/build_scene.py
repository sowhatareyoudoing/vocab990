"""DESIGN-03 source candidate. Run in a separate background Blender process.
No updates to DESIGN-02 originals; output directory must not exist.
Requires generated terrain.json (node generate.mjs).
Blender 5.3 compatibility, export, and render have NOT been verified yet.
"""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
SPEC=json.loads((ROOT/'modules.json').read_text(encoding='utf8'))
GROUND=json.loads((ROOT/'terrain.json').read_text(encoding='utf8'))
OUT=ROOT/'output'
if not bpy.app.background:
    raise RuntimeError('Use a separate background process; do not reset an open document')
OUT.mkdir(exist_ok=False)
def xyz(p):
    return (p[0],-p[2],p[1])
def linear(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1
    scene.cursor.location=(0,0,0)
def materials():
    result={}
    for name,h in SPEC['palette'].items():
        props=SPEC['materials'][name]; c=linear(h)
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*c,1)
        mat.use_nodes=True
        bs=mat.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(*c,1)
        bs.inputs['Metallic'].default_value=props['metallic']
        bs.inputs['Roughness'].default_value=props['roughness']
        bs.inputs['Emission Color'].default_value=(*c,1)
        bs.inputs['Emission Strength'].default_value=props['emission']
        result[name]=mat
    return result
# Faces wound outward in right-handed glTF coordinates.
FACES=((0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5))
def box_geometry(b,center):
    x,y,z,w,h,d,_=b; x-=center[0]; z-=center[1]
    return [(x,y,z),(x+w,y,z),(x+w,y+h,z),(x,y+h,z),
            (x,y,z+d),(x+w,y,z+d),(x+w,y+h,z+d),(x,y+h,z+d)]
def mesh(name,vertices,faces,mat,offset=(0,0)):
    data=bpy.data.meshes.new(name)
    data.from_pydata([xyz(v) for v in vertices],[],faces)
    data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj.location=xyz((offset[0],0,offset[1]))
    return obj
def build(model,mats,offset=(0,0),grouped=False):
    center=[2*n for n in model['size']]
    if not grouped:
        for i,b in enumerate(model['boxes']):
            # Editable modules, no destructive Boolean or join operations.
            mesh(f"{model['id']}_{i:03}_{b[6]}",box_geometry(b,center),FACES,mats[b[6]],offset)
        return
    groups={}
    for b in model['boxes']:
        verts,faces=groups.setdefault(b[6],([],[]))
        j=len(verts);verts.extend(box_geometry(b,center))
        faces.extend(tuple(j+i for i in f) for f in FACES)
    for name,(verts,faces) in groups.items():
        mesh(f"{model['id']}_{name}",verts,faces,mats[name],offset)
def ground(mats):
    # Decorative mesh, no gameplay collision or logical occupancy.
    groups={}
    for q in GROUND['quads']:
        verts,faces=groups.setdefault(q['mat'],([],[]))
        j=len(verts);verts.extend(q['points']);faces.append((j,j+1,j+2,j+3))
    for name,(verts,faces) in groups.items():
        mesh('terrain_'+name,verts,faces,mats[name])
def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def lighting_and_camera(target,span):
    scene=bpy.context.scene
    cfg=SPEC['scene']
    scene.render.engine=cfg['render']['engine']
    scene.cycles.device='CPU'
    scene.cycles.samples=cfg['render']['samples']
    scene.cycles.use_denoising=True
    scene.render.resolution_x=cfg['render']['width']
    scene.render.resolution_y=cfg['render']['height']
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.world=bpy.data.worlds.new('WOR12D Ambient')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=(*cfg['lighting']['ambient'],1)
    bg.inputs['Strength'].default_value=.6
    for name,delta in [('key',( .7,-.55,.85)),('fill',(-.7,-.25,.55)),('rim',(.2,.7,.6))]:
        prop=cfg['lighting'][name]
        data=bpy.data.lights.new(name,'AREA')
        data.energy=prop['energy']*(span/12)**2
        data.color=prop['color']
        data.shape='DISK'
        data.size=prop['size']*span/12
        obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
        obj.location=Vector(target)+Vector(delta)*span
        aim(obj,target)
    camdata=bpy.data.cameras.new('Orthographic')
    camdata.type='ORTHO'
    camdata.ortho_scale=span*cfg['camera']['scaleFactor']
    camdata.clip_end=500
    cam=bpy.data.objects.new('Camera',camdata);bpy.context.collection.objects.link(cam)
    ox,oy,oz=cfg['camera']['offset']
    cam.location=Vector(target)+Vector((ox,-oz,oy))*span
    aim(cam,target)
    scene.camera=cam
def save_and_render(name):
    scene=bpy.context.scene
    scene.render.filepath='//'+name+'.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(name+'.blend')))
    bpy.ops.render.render(write_still=True)
for model in SPEC['models']:
    reset();build(model,materials())
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(model['id']+'.blend')))
    reset();build(model,materials(),grouped=True)
    result=bpy.ops.export_scene.gltf(filepath=str(OUT/(model['id']+'.glb')),export_format='GLB',export_yup=True)
    if 'FINISHED' not in result: raise RuntimeError(f"export failed: {model['id']}")
reset(); mats=materials()
ground(mats)
lookup={m['id']:m for m in SPEC['models']}
for id,gx,gz in SPEC['placements']:
    model=lookup[id]
    build(model,mats,(gx*4+model['size'][0]*2,gz*4+model['size'][1]*2),grouped=True)
w,d=GROUND['w'],GROUND['d']
lighting_and_camera(xyz((w/2,1,d/2)),max(w,d)+2*GROUND['margin'])
save_and_render('outpost_candidate')
# Same camera, floor, materials, and lighting for original vs refined command.
old=json.loads((ROOT/'../design02/modules.json').read_text(encoding='utf8'))
for name,model in [('command_original_geometry',old['models'][0]),('command_refined_geometry',lookup['command'])]:
    reset();mats=materials();build(model,mats,grouped=True)
    mesh('floor',[(-5,0,-5),(-5,0,5),(5,0,5),(5,0,-5)],[(0,1,2,3)],mats['pad'])
    lighting_and_camera(xyz((0,4.2,0)),12)
    save_and_render(name)
print('DESIGN-03 candidate exports and renders complete')
