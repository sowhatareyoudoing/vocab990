"""VOCAB 990 | CELESTIAL | UX-02 preview 03
Blender 4.5/5.x. Open saved file in Text Editor, Alt+P, Ctrl+F12.
Original procedural assets only. Change MODE to 'master4k' only after preview approval.
No modification to the existing app or source scene.
"""
import bpy, math, random, bmesh
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

MODE = 'preview'  # 'preview', 'master4k'
if MODE not in ('preview', 'master4k'):
    raise ValueError('Invalid output mode')
if bpy.app.version < (4,5,0):
    raise RuntimeError('Blender 4.5+ required')
tb = getattr(bpy.context.space_data,'text',None)
src = getattr(tb,'filepath','')
if not src:
    raise RuntimeError('Open this saved .py file in Blender Text Editor')
OUT = Path(bpy.path.abspath(src)).resolve().parent / 'output'
OUT.mkdir(exist_ok=True)
FPS, END = 30, 165
SIZE = (720,1280) if MODE == 'preview' else (2160,3840)
rng = random.Random(990)
pi = math.pi

def sat(x): return max(0.,min(1.,x))
def smooth(x):
    x=sat(x)
    return x*x*(3-2*x)
def linear(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def color(h): return tuple(linear(int(h[i:i+2],16)/255) for i in (0,2,4))+(1.,)
LIME=color('CCFF00')
PEARL=color('F6FFD9')
JADE=color('64BD34')
GOLD=color('E9FF96')

s=bpy.data.scenes.new('VOCAB 990 | CELESTIAL III')
bpy.context.window.scene=s
s.render.engine='BLENDER_EEVEE' if bpy.app.version >= (5,0,0) else 'BLENDER_EEVEE_NEXT'
s.render.resolution_x,s.render.resolution_y=SIZE
s.render.resolution_percentage=100
s.render.fps=FPS
s.frame_start,s.frame_end=1,END
s.render.film_transparent=False
s.world=bpy.data.worlds.new('Infinite black')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(0,0,0,1)
bg.inputs[1].default_value=0
s.view_settings.view_transform='Standard'
s.view_settings.look='None'
s.view_settings.exposure=0
s.view_settings.gamma=1
# Optional render sampling settings differ across Blender versions.
ee=getattr(s,'eevee',None)
if ee is not None and hasattr(ee,'taa_render_samples'):
    ee.taa_render_samples=64 if MODE=='preview' else 128

def link(name,data):
    ob=bpy.data.objects.new(name,data)
    s.collection.objects.link(ob)
    return ob
def key(ob,prop,f,v):
    setattr(ob,prop,v)
    ob.keyframe_insert(data_path=prop,frame=f)
def keys(sock,items):
    for f,v in items: key(sock,'default_value',f,v)
def life(ob,start,end):
    if start>1:
        key(ob,'hide_render',1,True)
        key(ob,'hide_render',start-1,True)
    key(ob,'hide_render',start,False)
    key(ob,'hide_render',end,False)
    if end<END:key(ob,'hide_render',end+1,True)
def emitter(name,c):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;n.clear()
    o=n.new('ShaderNodeOutputMaterial')
    e=n.new('ShaderNodeEmission')
    e.inputs[0].default_value=c
    e.inputs[1].default_value=0
    m.node_tree.links.new(e.outputs[0],o.inputs['Surface'])
    return m,e.inputs[1]

# FIX: camera has no rotation keys, no track-to constraints, no roll.
# Camera local -Z faces logo plane; camera local +Y is screen up.
cd=bpy.data.cameras.new('Upright cinema camera')
cam=link('Upright cinema camera',cd)
cam.rotation_mode='XYZ';cam.rotation_euler=(0,0,0)
cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.lens=50
s.camera=cam
for f,z in [(1,10.7),(40,10.15),(90,9.05),(135,8.15),(165,8.15)]:
    key(cam,'location',f,(0,0,z))

def xyz(x,y,z=0): return ((x-60)*.04,(54-y)*.04,z)
V=[(12,18),(31,18),(50,70),(69,18),(88,18),(60,92),(40,92)]
D=[(101+8*math.cos(2*pi*i/128),85+8*math.sin(2*pi*i/128)) for i in range(128)]
# Verify actual camera projection, not only rotation values, at sampled frames.
for f in (1,40,85,120,145,165):
    s.frame_set(f)
    left=world_to_camera_view(s,cam,Vector(xyz(12,18)))
    bottom=world_to_camera_view(s,cam,Vector(xyz(50,92)))
    dot=world_to_camera_view(s,cam,Vector(xyz(101,85)))
    if not (left.y>bottom.y and dot.x>bottom.x and 0<dot.x<1):
        raise RuntimeError('Camera/logo orientation check failed at frame '+str(f))

# Deep luminous nebula: an actual noise-modulated 3D volume, not a flat image.
# Ends before the final brand hold so no haze is baked into the final black.
volume_mat=bpy.data.materials.new('Celestial nebula');volume_mat.use_nodes=True
n=volume_mat.node_tree.nodes;n.clear();l=volume_mat.node_tree.links
out=n.new('ShaderNodeOutputMaterial')
vol=n.new('ShaderNodeVolumePrincipled')
tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=3.3;tex.inputs['Detail'].default_value=3
coord=n.new('ShaderNodeTexCoord');l.new(coord.outputs['Generated'],tex.inputs['Vector'])
ramp=n.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position=.35;ramp.color_ramp.elements[0].color=(0,0,0,1)
ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(.65,.65,.65,1)
l.new(tex.outputs['Fac'],ramp.inputs[0])
density=n.new('ShaderNodeMath');density.operation='MULTIPLY'
l.new(ramp.outputs['Color'],density.inputs[0]);l.new(density.outputs[0],vol.inputs['Density'])
keys(density.inputs[1],[(1,0),(18,.045),(55,.105),(92,.12),(116,.07),(138,0),(165,0)])
vol.inputs['Color'].default_value=color('7FB824')
vol.inputs['Anisotropy'].default_value=.25
vol.inputs['Emission Color'].default_value=color('48750E')
em=n.new('ShaderNodeMath');em.operation='MULTIPLY'
l.new(ramp.outputs['Color'],em.inputs[0]);l.new(em.outputs[0],vol.inputs['Emission Strength'])
keys(em.inputs[1],[(1,0),(20,.015),(60,.05),(92,.065),(119,.025),(138,0)])
l.new(vol.outputs['Volume'],out.inputs['Volume'])
# Bounded volume with room for parallax and lights.
verts=[(x,y,z) for z in (-3,2.4) for y in (-5.5,5.5) for x in (-4.5,4.5)]
faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
mesh=bpy.data.meshes.new('Nebula volume');mesh.from_pydata(verts,[],faces);mesh.update()
fog=link('Nebula volume',mesh);mesh.materials.append(volume_mat);life(fog,1,139)

def lamp(name,kind,location,c,powers,size=.5):
    d=bpy.data.lights.new(name,kind);d.color=c[:3]
    ob=link(name,d);ob.location=location
    if kind=='AREA':
        d.shape='DISK';d.size=size
        ob.rotation_euler=(-Vector(location)).to_track_quat('-Z','Y').to_euler()
    else:d.shadow_soft_size=size
    for f,v in powers:key(d,'energy',f,v)
    return ob
lamp('Nebula backlight','POINT',(-1.7,1.5,-.9),JADE,[(1,0),(30,25),(74,145),(111,60),(138,0)],1.3)
lamp('Nebula counterlight','POINT',(1.5,-1.0,.65),LIME,[(1,0),(40,18),(84,85),(112,35),(138,0)],1.1)
lamp('Sculptural softbox','AREA',(-2.5,3.2,4),PEARL,[(1,0),(78,0),(90,350),(109,470),(132,0)],3.4)
lamp('Jade rim light','AREA',(3.1,-1.4,2.1),JADE,[(1,0),(78,0),(94,200),(115,260),(136,0)],2.2)
lamp('Signature highlight','AREA',(0,3.8,1.5),GOLD,[(1,0),(93,0),(110,480),(117,270),(134,0)],1.3)

# Hero sculpture with fine bevel and a gradual whole-material transition.
metal=bpy.data.materials.new('Celestial dark alloy to signature lime');metal.use_nodes=True
n=metal.node_tree.nodes;n.clear();l=metal.node_tree.links
o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled')
p.inputs['Base Color'].default_value=color('465236')
p.inputs['Metallic'].default_value=.82;p.inputs['Roughness'].default_value=.27
e=n.new('ShaderNodeEmission');e.inputs[0].default_value=LIME;e.inputs[1].default_value=1
mix=n.new('ShaderNodeMixShader')
l.new(p.outputs[0],mix.inputs[1]);l.new(e.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],o.inputs['Surface'])
keys(mix.inputs[0],[(1,0),(108,0),(119,.18),(136,1),(165,1)])
flat,flat_s=emitter('Final exact brand face',LIME);flat_s.default_value=1

def make_mark(name,pts,sculpture):
    k=len(pts)
    if sculpture:
        v=[xyz(x,y,z) for z in (-.22,0) for x,y in pts]
        f=[tuple(reversed(range(k))),tuple(range(k,2*k))]
        f += [(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    else:
        v=[xyz(x,y,0) for x,y in pts];f=[tuple(range(k))]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    ob=link(name,mesh)
    mesh.materials.append(metal if sculpture else flat)
    if sculpture:
        bevel=ob.modifiers.new('Precision milled edge','BEVEL');bevel.width=.013;bevel.segments=4
        life(ob,79,143)
    else:life(ob,144,165)
for name,pts in [('V',V),('Dot',D)]:
    make_mark(name+' | sculpture',pts,True)
    make_mark(name+' | exact silhouette',pts,False)

def curve(name,pts,radius,mat):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12
    cu.bevel_depth=radius;cu.bevel_resolution=3;cu.use_fill_caps=True
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for i,(p,co) in enumerate(zip(sp.points,pts)):
        p.co=(*co,1);u=i/(len(pts)-1)
        p.radius=.3+.7*math.sin(pi*u)**.5
    ob=link(name,cu);cu.materials.append(mat)
    return ob,cu
def segment(cu,f,a,b):
    key(cu,'bevel_factor_start',f,a);key(cu,'bevel_factor_end',f,b)

# Three asymmetric energy streams, each formed by multiple fine filaments.
# Paths curve through different depths and spiral inward without rigid magic rings.
paths=[]
targets=[xyz(21,18,.08),xyz(78,18,.08),xyz(50,83,.08),xyz(101,85,.08)]
for i in range(18):
    group=i//6;j=i%6;phase=group*2*pi/3+j*.055
    target=Vector(targets[(group+j//3)%len(targets)])
    points=[]
    for k in range(161):
        u=k/160
        r=(1-u)**1.25*(3.8+j*.065)
        ang=phase+u*(2.6+group*.3)+.15*math.sin(pi*u)
        x=target.x+r*math.cos(ang)+.13*math.sin(u*9+j)*math.sin(pi*u)
        y=target.y+r*1.36*math.sin(ang)
        z=target.z+(1-u)*(1.9 if group%2==0 else -1.7)+.45*math.sin(2*pi*u+phase)*math.sin(pi*u)
        points.append((x,y,z))
    start=15+group*8+j*2;end=96+group*5+j;death=min(132,end+17)
    paths.append((points,start,end))
    for layer,radius,c,peak in [('core',.010 if j==0 else .0055,PEARL if j%3==0 else GOLD,7 if j==0 else 3.8),('aura',.024 if j==0 else .014,LIME if group!=1 else JADE,1.85 if j==0 else 1.15)]:
        mat,st=emitter('Stream '+str(i)+' '+layer,c)
        ob,cu=curve('Stream '+str(i)+' '+layer,points,radius,mat);life(ob,start,death)
        keys(st,[(1,0),(start,0),(start+9,peak),(end-10,peak*.85),(death,0)])
        for f in range(1,END+1,2):
            head=smooth((f-start)/(end-start))
            tail=smooth((f-start-28)/(end-start))
            segment(cu,f,tail,head)

# Fine, spatially distributed stardust; each mote has its own lifetime and depth.
def mote(name,r):
    mesh=bpy.data.meshes.new(name);bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=1,radius=r);bm.to_mesh(mesh);bm.free()
    return link(name,mesh)
for i in range(120):
    pts,start,end=paths[i%len(paths)]
    u=rng.uniform(.10,.93)
    born=int(start+(end-start)*u)
    death=min(138,born+rng.randint(20,37))
    pos=Vector(pts[int(smooth(u)*(len(pts)-1))])
    pos+=Vector((rng.uniform(-.22,.22),rng.uniform(-.20,.20),rng.uniform(-.6,.6)))
    velocity=Vector((rng.uniform(-.35,.35),rng.uniform(-.20,.45),rng.uniform(-.25,.40)))
    ob=mote('Stardust '+str(i),rng.uniform(.004,.012) if i%8 else .017)
    mat,st=emitter('Dust light '+str(i),PEARL if i%7==0 else JADE)
    ob.data.materials.append(mat);life(ob,born,death)
    keys(st,[(1,0),(born,0),(born+4,rng.uniform(2,6)),(death,0)])
    key(ob,'location',born,pos);key(ob,'location',death,pos+velocity)

# Focused optical climax: short, asymmetric light arcs near the mark,
# never a screen-filling flash. All are gone before the clean final hold.
for i in range(8):
    angle=i*2*pi/8+.21
    pts=[]
    for j in range(60):
        u=j/59;r=.35+1.95*u
        a=angle+.75*u
        pts.append((r*math.cos(a),r*.72*math.sin(a),.15+.65*u))
    m,st=emitter('Crown glint '+str(i),PEARL if i%3==0 else LIME)
    ob,cu=curve('Crown glint '+str(i),pts,.008,m)
    start=106+i%4;death=129+i%3;life(ob,start,death)
    keys(st,[(1,0),(start,0),(start+5,5.5 if i%3==0 else 2.7),(death,0)])
    for f in range(start,death+1):
        u=smooth((f-start)/12);segment(cu,f,max(0,u-.37),u)

# Physically based volume + controlled optical bloom. No external media.
if bpy.app.version >= (5,0,0):
    nt=bpy.data.node_groups.new('Celestial optical finish','CompositorNodeTree')
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    s.compositing_node_group=nt
else:
    s.use_nodes=True;nt=s.node_tree;nt.nodes.clear()
rl=nt.nodes.new('CompositorNodeRLayers');rl.scene=s
gl=nt.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH'
for name,value in [('Threshold',1.5),('Strength',1.05),('Size',.65)]:
    sock=gl.inputs.get(name)
    if sock is not None:sock.default_value=value
nt.links.new(rl.outputs['Image'],gl.inputs['Image'])
o=nt.nodes.new('NodeGroupOutput' if bpy.app.version >= (5,0,0) else 'CompositorNodeComposite')
nt.links.new(gl.outputs['Image'],o.inputs['Image'])

if bpy.app.version >= (5,0,0):s.render.image_settings.media_type='VIDEO'
s.render.image_settings.file_format='FFMPEG'
s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264'
s.render.ffmpeg.constant_rate_factor='HIGH' if MODE=='preview' else 'PERC_LOSSLESS'
s.render.ffmpeg.audio_codec='NONE'
s.render.filepath=str(OUT/('celestial_'+MODE+'_'))
s.render.use_file_extension=True
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/('VOCAB990_Celestial_'+MODE+'.blend')),copy=True)
print('CELESTIAL: camera projection checks passed. Ctrl+F12 to render.',flush=True)
print('Output:',OUT,flush=True)
