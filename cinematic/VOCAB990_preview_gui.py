"""VOCAB 990 preview scene builder for Blender 4.5 / 5.x.
Open in Blender Text Editor, then Run Script (Alt+P). Render Animation (Ctrl+F12).
No external assets or network needed. Creates a separate scene and saves a preview copy.
"""
import bpy, math, random, sys, os
from pathlib import Path
from mathutils import Vector

# Use the actual saved script's folder, not the working directory of the Store app.
text_block = getattr(bpy.context.space_data, 'text', None)
script_path = getattr(text_block, 'filepath', '')
if not script_path:
    raise RuntimeError('Open this saved .py file in the Blender Text Editor first.')
ROOT = Path(bpy.path.abspath(script_path)).resolve().parent
MODE = 'preview'
if bpy.app.version < (4, 5, 0):
    raise RuntimeError('Blender 4.5 or later is required.')
FPS = 30
END = 90
SIZE = (480,432) if MODE == 'preview' else (960,864)
OUT = ROOT / 'output'
OUT.mkdir(exist_ok=True)
random.seed(990)

def clamp(x): return max(0.,min(1.,x))
def smooth(x):
    x=clamp(x); return x*x*(3-2*x)
def srgb(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def color(hexstr): return tuple(srgb(int(hexstr[i:i+2],16)/255) for i in (0,2,4))+(1.,)
LIME=color('CCFF00'); PALE=color('F1FFCC'); GREEN=color('9DEB36')

# Keep the current scene intact; create a separate preview scene.
s=bpy.data.scenes.new('VOCAB 990 Cinematic Preview')
bpy.context.window.scene=s
s.render.engine='BLENDER_EEVEE' if bpy.app.version >= (5,0,0) else 'BLENDER_EEVEE_NEXT'
s.render.resolution_x,s.render.resolution_y=SIZE
s.render.resolution_percentage=100
s.render.fps=FPS
s.frame_start=1; s.frame_end=END
s.render.film_transparent=False
s.world=bpy.data.worlds.new('Pure black'); s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(0,0,0,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.view_settings.exposure=0; s.view_settings.gamma=1
# Fixed, straight-on camera: final silhouette matches the existing web logo.
cam_data=bpy.data.cameras.new('Camera'); cam=bpy.data.objects.new('Camera',cam_data); s.collection.objects.link(cam)
cam.location=(0,0,10); cam.rotation_euler=(0,0,0); cam_data.type='ORTHO'; cam_data.ortho_scale=4.8; s.camera=cam

# Coordinate system mirrors the existing 120 x 108 SVG, with 3D depth in z.
def xyz(x,y,z=0): return ((x-60)*.04,(54-y)*.04,z)
V=[(12,18),(31,18),(50,70),(69,18),(88,18),(60,92),(40,92)]
D=[(101+8*math.cos(2*math.pi*i/96),85+8*math.sin(2*math.pi*i/96)) for i in range(96)]

def emission(name,c,strength=1):
    mat=bpy.data.materials.new(name); mat.use_nodes=True
    n=mat.node_tree.nodes; n.clear(); out=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=c; em.inputs[1].default_value=strength; mat.node_tree.links.new(em.outputs[0],out.inputs['Surface']); return mat,em.inputs[1]

def key(socket,f,v): socket.default_value=v; socket.keyframe_insert(data_path='default_value',frame=f)
def keys(socket,items):
    for f,v in items:key(socket,f,v)

face,face_s=emission('Logo face • exact brand color',LIME,0)
keys(face_s,[(1,0),(51,0),(60,.28),(69,1),(90,1)])
side,side_s=emission('Extruded edges • lime reflection',GREEN,0)
keys(side_s,[(1,0),(50,0),(57,.18),(66,.10),(72,0),(90,0)])

def extruded(name,points):
    n=len(points); verts=[xyz(x,y,z) for z in (-.09,0) for x,y in points]
    faces=[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    ob=bpy.data.objects.new(name,mesh); s.collection.objects.link(ob); mesh.materials.append(face);mesh.materials.append(side)
    for i,p in enumerate(mesh.polygons):p.material_index=0 if i==1 else 1
    return ob
extruded('V • extruded mark',V);extruded('Dot • extruded mark',D)

# Visible light paths are actual beveled 3D curves, not animated liquid.
def curve(name,points,radius,mat):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12;cu.bevel_depth=radius;cu.bevel_resolution=4;cu.use_fill_caps=True
    sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
    for p,co in zip(sp.points,points):p.co=(*co,1)
    ob=bpy.data.objects.new(name,cu);s.collection.objects.link(ob);cu.materials.append(mat);return cu

def factors(cu,f,start,end):
    cu.bevel_factor_start=start;cu.bevel_factor_end=end
    cu.keyframe_insert(data_path='bevel_factor_start',frame=f);cu.keyframe_insert(data_path='bevel_factor_end',frame=f)

def sample(points,p):
    lengths=[(Vector(b)-Vector(a)).length for a,b in zip(points,points[1:])];d=clamp(p)*sum(lengths)
    for a,b,l in zip(points,points[1:],lengths):
        if d<=l:return Vector(a).lerp(Vector(b),d/max(l,1e-9))
        d-=l
    return Vector(points[-1])

# One narrow tracing front and a soft short-lived trail; no decorative magic circles.
traces=[]
for i,(shape,start,end) in enumerate([(V,14,44),(D,43,52)]):
    points=[xyz(x,y,.022) for x,y in shape+[shape[0]]]
    edge,es=emission(f'Edge {i}',LIME,0);keys(es,[(1,0),(start,0),(start+2,1.8),(end,1.3),(58,.7),(69,0),(90,0)])
    hot,hs=emission(f'Tracing head {i}',PALE,0);keys(hs,[(1,0),(start,0),(start+2,8),(end-2,6),(end+2,0),(90,0)])
    ec=curve(f'Edge {i}',points,.014,edge);tc=curve(f'Head trail {i}',[(x,y,z+.012) for x,y,z in points],.021,hot)
    for f in range(1,END+1):
        p=smooth((f-start)/(end-start)); factors(ec,f,0,p);factors(tc,f,max(0,p-.09),p)
    traces.append((points,start,end))

# Two fine, out-of-plane light ribbons converge on the first tracing point.
for i in range(2):
    mat,st=emission('Approach filament '+str(i),PALE if i==0 else GREEN,0)
    keys(st,[(1,0),(4,0),(8,5 if i==0 else 2.5),(14,3 if i==0 else 1.4),(20,0),(90,0)])
    target=Vector(xyz(*V[0],.065)); pts=[]
    for j in range(100):
        u=j/99; x=target.x-(1-u)*(1.45-i*.25);y=target.y+(1-u)*(.65+i*.25)+.22*math.sin(math.pi*u)*(1 if i==0 else -1);z=.065+(1-u)*(.65+i*.35)
        pts.append((x,y,z))
    c=curve('Converging filament '+str(i),pts,.009 if i else .013,mat)
    for f in range(1,END+1):
        p=smooth((f-3-i*2)/13);factors(c,f,max(0,p-.25),p)

# A sparse, deterministic dust trail. Particles drift away instead of flashing.
for i in range(18):
    path,start,end=traces[0 if i<14 else 1]
    born=start+int((end-start)*random.uniform(.13,.94));p=smooth((born-start)/(end-start)); origin=sample(path,p)
    velocity=Vector((random.uniform(-.22,.22),random.uniform(-.08,.26),random.uniform(.05,.28)))
    life=random.randint(12,20); radius=random.uniform(.007,.015)
    mat,st=emission(f'Dust {i}',PALE if i%4==0 else GREEN,0)
    keys(st,[(1,0),(born,0),(born+2,3.3 if i%4==0 else 1.8),(born+life,0),(90,0)])
    import bmesh
    mesh=bpy.data.meshes.new(f'Dust {i:02}')
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=radius);bm.to_mesh(mesh);bm.free()
    ob=bpy.data.objects.new(f'Dust {i:02}',mesh);s.collection.objects.link(ob);ob.location=origin;ob.data.materials.append(mat)
    ob.keyframe_insert(data_path='location',frame=born);ob.location=origin+velocity;ob.keyframe_insert(data_path='location',frame=born+life)

# Film-style optical bloom in compositing; only emissive highlights above the threshold glow.
if bpy.app.version >= (5,0,0):
    nt=bpy.data.node_groups.new('VOCAB 990 Bloom', 'CompositorNodeTree')
    nt.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    s.compositing_node_group=nt
else:
    s.use_nodes=True
    nt=s.node_tree;nt.nodes.clear()
rl=nt.nodes.new('CompositorNodeRLayers');rl.scene=s
gl=nt.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH'
for name,value in [('Threshold',1.5),('Strength',.8),('Size',.45)]:
    socket=gl.inputs.get(name)
    if socket is not None:socket.default_value=value
nt.links.new(rl.outputs['Image'],gl.inputs['Image']);out=nt.nodes.new('NodeGroupOutput' if bpy.app.version >= (5,0,0) else 'CompositorNodeComposite');nt.links.new(gl.outputs['Image'],out.inputs['Image'])
# A standalone H.264 MP4, no audio, black background; Blender performs encoding.
if bpy.app.version >= (5,0,0):
    s.render.image_settings.media_type='VIDEO'
s.render.image_settings.file_format='FFMPEG';s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264';s.render.ffmpeg.constant_rate_factor='HIGH';s.render.ffmpeg.audio_codec='NONE'
s.render.filepath=str(OUT/'logo_preview_')
s.render.use_file_extension=True
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'vocab990_preview.blend'), copy=True)
print('Scene ready. Press Ctrl+F12 or choose Render > Render Animation.', flush=True)
print('Output directory:', OUT, flush=True)
