"""VOCAB 990 | THE AWAKENING | UX-02 preview 02.
Blender 4.5 / 5.x target. Open this file in Text Editor, Alt+P, Ctrl+F12.
Procedural assets only. New scene; does not modify the original scene or app.
"""
import bpy, math, random, bmesh
from pathlib import Path
from mathutils import Vector

MODE = 'preview'  # change to 'final' for 1080 x 1920 after approval
FPS, END = 30, 135
SIZE = (540, 960) if MODE == 'preview' else (1080, 1920)
tb = getattr(bpy.context.space_data, 'text', None)
src = getattr(tb, 'filepath', '')
if not src:
    raise RuntimeError('Open this saved Python file in Blender Text Editor first.')
if bpy.app.version < (4,5,0):
    raise RuntimeError('Blender 4.5 or later is required.')
ROOT = Path(bpy.path.abspath(src)).resolve().parent
OUT = ROOT / 'output'
OUT.mkdir(exist_ok=True)
rng = random.Random(990)
pi = math.pi

def clamp(x): return max(0., min(1., x))
def smooth(x):
    x = clamp(x)
    return x*x*(3-2*x)
def srgb(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def col(h): return tuple(srgb(int(h[i:i+2],16)/255) for i in (0,2,4))+(1.,)
LIME, IVORY, JADE = col('CCFF00'), col('F2FFD8'), col('7DBE25')
def key(obj, prop, f, value):
    setattr(obj, prop, value)
    obj.keyframe_insert(data_path=prop, frame=f)
def scalar(socket, pairs):
    for f,v in pairs: key(socket,'default_value',f,v)
def hide_between(obj, start, end):
    for f,v in [(1,True),(start-1,True),(start,False),(end,False),(end+1,True)]:
        key(obj,'hide_render',max(1,f),v)
def link(name,data):
    obj=bpy.data.objects.new(name,data); s.collection.objects.link(obj); return obj

s=bpy.data.scenes.new('VOCAB 990 | The Awakening')
bpy.context.window.scene=s
s.render.engine='BLENDER_EEVEE' if bpy.app.version >= (5,0,0) else 'BLENDER_EEVEE_NEXT'
s.render.resolution_x,s.render.resolution_y=SIZE
s.render.resolution_percentage=100
s.render.fps=FPS
s.frame_start,s.frame_end=1,END
s.render.film_transparent=False
s.world=bpy.data.worlds.new('Black stage')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(0,0,0,1)
bg.inputs[1].default_value=0
s.view_settings.view_transform='Standard'
s.view_settings.look='None'
s.view_settings.exposure=0
s.view_settings.gamma=1

# Perspective parallax during approach; a perfectly straight-on final hold.
cd=bpy.data.cameras.new('Cinema camera')
cam=link('Cinema camera',cd)
cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.lens=50
s.camera=cam
for f,pos in [(1,(.85,.48,11.6)),(48,(.43,.22,10.9)),(85,(.15,.08,10.1)),(110,(0,0,9.7)),(135,(0,0,9.7))]:
    cam.location=pos
    cam.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    cam.keyframe_insert(data_path='location',frame=f)
    cam.keyframe_insert(data_path='rotation_euler',frame=f)

# Original brand silhouette (no typeface dependency).
def xyz(x,y,z=0): return ((x-60)*.04,(54-y)*.04,z)
V=[(12,18),(31,18),(50,70),(69,18),(88,18),(60,92),(40,92)]
D=[(101+8*math.cos(2*pi*i/96),85+8*math.sin(2*pi*i/96)) for i in range(96)]

def emitter(name,c):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;n.clear();o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission')
    e.inputs[0].default_value=c;e.inputs[1].default_value=0
    m.node_tree.links.new(e.outputs[0],o.inputs['Surface'])
    return m,e.inputs[1]

# Sculptural dark alloy is revealed by reflected light, then resolves uniformly
# into the brand's solid lime. No liquid, no wipe, no growing mask.
metal=bpy.data.materials.new('Blackened iridescent alloy to brand lime')
metal.use_nodes=True
n=metal.node_tree.nodes;n.clear();l=metal.node_tree.links
out=n.new('ShaderNodeOutputMaterial')
p=n.new('ShaderNodeBsdfPrincipled')
p.inputs['Base Color'].default_value=col('49532C')
p.inputs['Metallic'].default_value=.86
p.inputs['Roughness'].default_value=.24
e=n.new('ShaderNodeEmission');e.inputs[0].default_value=LIME;e.inputs[1].default_value=1
mix=n.new('ShaderNodeMixShader')
l.new(p.outputs[0],mix.inputs[1]);l.new(e.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs['Surface'])
scalar(mix.inputs[0],[(1,0),(89,0),(102,.22),(115,1),(135,1)])

def extruded(name,pts):
    k=len(pts);verts=[xyz(x,y,z) for z in (-.19,0) for x,y in pts]
    faces=[tuple(reversed(range(k))),tuple(range(k,2*k))]
    faces += [(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    ob=link(name,mesh);mesh.materials.append(metal)
    bev=ob.modifiers.new('Precision bevel','BEVEL');bev.width=.014;bev.segments=4
    hide_between(ob,67,135)
    return ob
extruded('V | forged mark',V)
extruded('Dot | forged mark',D)

def area(name,pos,color,power,size,keys):
    data=bpy.data.lights.new(name,'AREA');data.color=color[:3];data.energy=power;data.shape='DISK';data.size=size
    ob=link(name,data);ob.location=pos;ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    for f,v in keys:key(data,'energy',f,v)
    return ob
area('Long lime reflection',(-3.2,3.1,4.0),LIME,0,3.5,[(1,0),(65,0),(77,260),(88,390),(105,80),(115,0)])
area('Ivory rim',(3.2,-1.8,2.7),IVORY,0,2.1,[(1,0),(68,0),(86,230),(99,130),(115,0)])
area('Deep jade edge',(0,-4.2,1.1),JADE,0,2.7,[(1,0),(69,0),(93,115),(115,0)])

def curve(name,pts,radius,mat):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12
    cu.bevel_depth=radius;cu.bevel_resolution=3;cu.use_fill_caps=True
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for i,(p,co) in enumerate(zip(sp.points,pts)):
        p.co=(*co,1)
        u=i/max(1,len(pts)-1)
        p.radius=.38+.62*math.sin(pi*u)**.55
    ob=link(name,cu);cu.materials.append(mat)
    return ob,cu

def segment(cu,f,a,b):
    key(cu,'bevel_factor_start',f,a)
    key(cu,'bevel_factor_end',f,b)

# Independent 3D trajectories, not a single pen outlining the logo.
# Each filament travels in depth, curves towards a different point on the mark,
# and dissipates. A bright, slim core is paired with a restrained outer layer.
def cubic(a,b,c,d,t):
    q=1-t
    return q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d

paths=[]
targets=[xyz(12,18,.07),xyz(69,18,.07),xyz(50,70,.08),xyz(40,92,.08),xyz(101,85,.08),xyz(88,18,.06)]
entries=[(-4.2,3.5,2.6),(4.3,2.4,-1.8),(-3.6,-3.4,1.8),(3.9,-3.1,2.1),(4.6,-.8,1.4),(-2.4,4.6,-1.4)]
for i,target in enumerate(targets):
    a=Vector(entries[i]);d=Vector(target)
    b=Vector((a.x*.25,-a.y*.45,a.z+(.9 if i%2==0 else -.6)))
    c=d+Vector(((-1 if i%2==0 else 1)*1.8,1.4 if i<3 else -.9,1.0 if i%2==0 else -.65))
    pts=[tuple(cubic(a,b,c,d,j/119)) for j in range(120)]
    start=12+i*5;end=64+i*4;fade=end+11
    paths.append((pts,start,end))
    for layer,radius,c0,strength in [('core',.009,IVORY,4.6),('sheath',.021,LIME,1.35)]:
        mat,st=emitter('Filament '+str(i)+' '+layer,c0)
        ob,cu=curve('Filament '+str(i)+' '+layer,pts,radius,mat)
        hide_between(ob,start,fade)
        scalar(st,[(1,0),(start,0),(start+5,strength),(end-5,strength*.8),(fade,0)])
        for f in range(1,END+1):
            u=smooth((f-start)/(end-start));tail=smooth((f-start-13)/(end-start))
            segment(cu,f,tail,u)

# Brief partial reflections near the silhouette, not a complete line drawing.
# V segments and the dot are seen at different moments, then fade into metal.
fragments=[
    ([xyz(12,18,.035),xyz(31,18,.035),xyz(42,49,.035)],49,68),
    ([xyz(69,18,.035),xyz(88,18,.035),xyz(77,48,.035)],54,74),
    ([xyz(46,92,.035),xyz(60,92,.035),xyz(74,54,.035)],59,80),
    ([xyz(101+8*math.cos(t*pi/48),85+8*math.sin(t*pi/48),.035) for t in range(15,59)],62,83)
]
for i,(pts,start,end) in enumerate(fragments):
    m,st=emitter('Edge glint '+str(i),IVORY)
    ob,cu=curve('Edge glint '+str(i),pts,.012,m)
    hide_between(ob,start,end+14)
    scalar(st,[(1,0),(start,0),(start+4,3.8),(end,2),(end+14,0)])
    for f in range(1,END+1):
        u=smooth((f-start)/(end-start))
        segment(cu,f,max(0,u-.43),u)

# Fine motes drift with the converging filaments. Hidden outside their life
# to prevent the black dots on the finished logo seen in preview 01.
def mote(i,radius):
    mesh=bpy.data.meshes.new('Mote mesh '+str(i))
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=radius);bm.to_mesh(mesh);bm.free()
    return link('Mote '+str(i),mesh)
for i in range(42):
    pts,start,end=paths[i%len(paths)]
    u=rng.uniform(.26,.89)
    born=int(start+(end-start)*u)
    death=min(103,born+rng.randint(15,27))
    idx=min(len(pts)-1,int(smooth(u)*(len(pts)-1)))
    origin=Vector(pts[idx])+Vector((rng.uniform(-.07,.07),rng.uniform(-.07,.07),rng.uniform(-.09,.09)))
    velocity=Vector((rng.uniform(-.24,.24),rng.uniform(-.12,.34),rng.uniform(-.16,.25)))
    ob=mote(i,rng.uniform(.004,.012))
    mat,st=emitter('Mote '+str(i),IVORY if i%5==0 else JADE)
    ob.data.materials.append(mat);hide_between(ob,born,death)
    scalar(st,[(1,0),(born,0),(born+3,rng.uniform(1.6,4)),(death,0)])
    key(ob,'location',born,origin);key(ob,'location',death,origin+velocity)

# Compositing uses optical glow around bright cores; no full-screen flash.
if bpy.app.version >= (5,0,0):
    nt=bpy.data.node_groups.new('Awakening | optical bloom','CompositorNodeTree')
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    s.compositing_node_group=nt
else:
    s.use_nodes=True;nt=s.node_tree;nt.nodes.clear()
rl=nt.nodes.new('CompositorNodeRLayers');rl.scene=s
gl=nt.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH'
for name,value in [('Threshold',1.6),('Strength',.85),('Size',.55)]:
    sock=gl.inputs.get(name)
    if sock is not None:sock.default_value=value
nt.links.new(rl.outputs['Image'],gl.inputs['Image'])
o=nt.nodes.new('NodeGroupOutput' if bpy.app.version >= (5,0,0) else 'CompositorNodeComposite')
nt.links.new(gl.outputs['Image'],o.inputs['Image'])

# Store a separate .blend for easy reopening; rendered video is silent H.264.
if bpy.app.version >= (5,0,0):s.render.image_settings.media_type='VIDEO'
s.render.image_settings.file_format='FFMPEG'
s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264'
s.render.ffmpeg.constant_rate_factor='HIGH';s.render.ffmpeg.audio_codec='NONE'
s.render.filepath=str(OUT/('awakening_'+MODE+'_'))
s.render.use_file_extension=True
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/('VOCAB990_Awakening_'+MODE+'.blend')),copy=True)
print('THE AWAKENING: scene ready. Ctrl+F12 to render.',flush=True)
print('Output:',OUT,flush=True)
