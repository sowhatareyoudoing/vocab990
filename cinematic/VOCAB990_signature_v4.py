"""VOCAB 990 | SIGNATURE EXPANSION | UX-02 concept IV
Open saved script in Blender 4.5/5.x Text Editor, Alt+P, Ctrl+F12.
Default: render only climax (frames 79-120, 1.4 seconds).
Full shot: MODE='preview'; 4K source: MODE='master4k' after approval.
No external assets, no modification of original scene or app.
"""
import bpy, math, bmesh
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

MODE = 'climax'  # 'climax', 'preview', 'master4k'
if MODE not in ('climax','preview','master4k'):
    raise ValueError('Invalid MODE')
if bpy.app.version < (4,5,0):
    raise RuntimeError('Blender 4.5+ required')
tb=getattr(bpy.context.space_data,'text',None)
src=getattr(tb,'filepath','')
if not src:
    raise RuntimeError('Open this saved .py in the Text Editor')
OUT=Path(bpy.path.abspath(src)).resolve().parent/'output'
OUT.mkdir(exist_ok=True)
FPS,END=30,120
SIZE=(2160,3840) if MODE=='master4k' else (720,1280)
START=79 if MODE=='climax' else 1

def linear(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def color(h): return tuple(linear(int(h[i:i+2],16)/255) for i in (0,2,4))+(1.,)
LIME=color('CCFF00'); IVORY=color('F8FFE6'); JADE=color('6A9631')
s=bpy.data.scenes.new('VOCAB 990 | SIGNATURE EXPANSION IV')
bpy.context.window.scene=s
s.render.engine='BLENDER_EEVEE' if bpy.app.version >= (5,0,0) else 'BLENDER_EEVEE_NEXT'
s.render.resolution_x,s.render.resolution_y=SIZE
s.render.resolution_percentage=100
s.render.fps=FPS
s.frame_start,s.frame_end=START,END
s.render.film_transparent=False
s.world=bpy.data.worlds.new('Pure black stage');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(0,0,0,1);bg.inputs[1].default_value=0
s.view_settings.view_transform='Standard';s.view_settings.look='None'
s.view_settings.exposure=0;s.view_settings.gamma=1
ee=getattr(s,'eevee',None)
if ee is not None and hasattr(ee,'taa_render_samples'):
    ee.taa_render_samples=64 if MODE!='master4k' else 128

def link(name,data):
    ob=bpy.data.objects.new(name,data);s.collection.objects.link(ob);return ob
def key(ob,prop,f,v):
    setattr(ob,prop,v);ob.keyframe_insert(data_path=prop,frame=f)
def keys(sock,pairs):
    for f,v in pairs:key(sock,'default_value',f,v)
def life(ob,start,end):
    if start>1:
        key(ob,'hide_render',1,True);key(ob,'hide_render',start-1,True)
    key(ob,'hide_render',start,False);key(ob,'hide_render',end,False)
    if end<END:key(ob,'hide_render',end+1,True)
def ramp(nt,stops):
    r=nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation='EASE'
    elements=r.color_ramp.elements
    elements[0].position=stops[0][0];elements[0].color=stops[0][1]
    elements[1].position=stops[-1][0];elements[1].color=stops[-1][1]
    for pos,col in stops[1:-1]:
        e=elements.new(pos);e.color=col
    return r
def gray(v):return (v,v,v,1)
def multiply(nt,a,b):
    n=nt.nodes.new('ShaderNodeMath');n.operation='MULTIPLY'
    for i,value in enumerate((a,b)):
        if isinstance(value,(int,float)):n.inputs[i].default_value=value
        else:nt.links.new(value,n.inputs[i])
    return n
def xyz(x,y,z=0):return ((x-60)*.04,(54-y)*.04,z)
V=[(12,18),(31,18),(50,70),(69,18),(88,18),(60,92),(40,92)]
D=[(101+8*math.cos(2*math.pi*i/128),85+8*math.sin(2*math.pi*i/128)) for i in range(128)]

# Camera -Z forward, +Y up. No animated rotation or scale.
cd=bpy.data.cameras.new('Upright camera');cam=link('Upright camera',cd)
cam.rotation_mode='XYZ';cam.rotation_euler=(0,0,0)
cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.lens=50
s.camera=cam
for f,z in [(1,9.8),(58,9.35),(78,8.9),(101,8.4),(120,8.4)]:
    key(cam,'location',f,(0,0,z))
# Verify every frame, including all frames between camera keyframes.
for f in range(1,END+1):
    s.frame_set(f)
    a=world_to_camera_view(s,cam,Vector(xyz(12,18)))
    b=world_to_camera_view(s,cam,Vector(xyz(50,92)))
    d=world_to_camera_view(s,cam,Vector(xyz(101,85)))
    corners=[world_to_camera_view(s,cam,Vector(xyz(x,y))) for x,y in V+D]
    if not (a.y>b.y and d.x>b.x and all(.04<p.x<.96 and .04<p.y<.96 and p.z>0 for p in corners)):
        raise RuntimeError('Orientation/framing guard failed at frame '+str(f))

# A low-key polished sculpture; no edge tracing or liquid reveal.
metal=bpy.data.materials.new('Obsidian to brand');metal.use_nodes=True
nt=metal.node_tree;nt.nodes.clear()
o=nt.nodes.new('ShaderNodeOutputMaterial')
p=nt.nodes.new('ShaderNodeBsdfPrincipled')
p.inputs['Base Color'].default_value=color('303825')
p.inputs['Metallic'].default_value=.83;p.inputs['Roughness'].default_value=.24
e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=LIME;e.inputs[1].default_value=1
mx=nt.nodes.new('ShaderNodeMixShader')
nt.links.new(p.outputs[0],mx.inputs[1]);nt.links.new(e.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],o.inputs['Surface'])
keys(mx.inputs[0],[(1,0),(78,0),(84,.12),(91,.72),(99,1),(120,1)])
flat=bpy.data.materials.new('Exact lime final');flat.use_nodes=True
nt=flat.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial')
e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=LIME;e.inputs[1].default_value=1
nt.links.new(e.outputs[0],o.inputs['Surface'])
def mark(name,pts,solid):
    k=len(pts)
    if solid:
        verts=[xyz(x,y,z) for z in (-.16,0) for x,y in pts]
        faces=[tuple(reversed(range(k))),tuple(range(k,2*k))]
        faces += [(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    else:
        verts=[xyz(x,y,0) for x,y in pts];faces=[tuple(range(k))]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    ob=link(name,mesh);mesh.materials.append(metal if solid else flat)
    if solid:
        bevel=ob.modifiers.new('Fine polished edge','BEVEL');bevel.width=.011;bevel.segments=4
        life(ob,58,105)
    else:life(ob,106,120)
for name,pts in [('V',V),('Dot',D)]:
    mark(name+' sculpture',pts,True);mark(name+' signature',pts,False)
def softbox(name,pos,c,size,energy):
    data=bpy.data.lights.new(name,'AREA');data.color=c[:3];data.shape='RECTANGLE';data.size=size;data.size_y=size*.4
    ob=link(name,data);ob.location=pos
    ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    for f,v in energy:key(data,'energy',f,v)
softbox('Low-key reflected ivory',(-3,1.6,3.8),IVORY,4.4,[(1,0),(58,0),(69,45),(78,130),(85,220),(97,0),(120,0)])
softbox('Subtle lime edge',(3,-.6,2.4),JADE,3.1,[(1,0),(62,0),(76,85),(85,140),(96,0),(120,0)])

# Soft silk veils, not thin parallel lines: a UV alpha envelope in both axes
# makes every edge fade naturally. Mild procedural texture in the emission
# adds optical depth without noisy sparks or a green full-screen fog.
def veil_material(name,variant,alpha,energy):
    m=bpy.data.materials.new(name);m.use_nodes=True
    if hasattr(m,'surface_render_method'):m.surface_render_method='DITHERED'
    nt=m.node_tree;nt.nodes.clear();l=nt.links
    uv=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');l.new(uv.outputs['UV'],sep.inputs[0])
    x=ramp(nt,[(0,gray(0)),(.13,gray(.15)),(.35,gray(.82)),(.55,gray(1)),(.78,gray(.47)),(1,gray(0))])
    y=ramp(nt,[(0,gray(0)),(.17,gray(.05)),(.38,gray(.48)),(.5,gray(1)),(.62,gray(.48)),(.83,gray(.05)),(1,gray(0))])
    l.new(sep.outputs['X'],x.inputs[0]);l.new(sep.outputs['Y'],y.inputs[0])
    mask=multiply(nt,x.outputs['Color'],y.outputs['Color'])
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5.2+variant*1.6
    noise.inputs['Detail'].default_value=2;noise.inputs['Roughness'].default_value=.45
    l.new(uv.outputs['UV'],noise.inputs['Vector'])
    detail=ramp(nt,[(0,gray(.5)),(.46,gray(.8)),(1,gray(1))]);l.new(noise.outputs['Fac'],detail.inputs[0])
    fine=multiply(nt,mask.outputs[0],detail.outputs['Color'])
    opacity=multiply(nt,fine.outputs[0],0);keys(opacity.inputs[1],alpha)
    palette=ramp(nt,[(0,JADE),(.33,LIME),(.5,IVORY),(.69,LIME),(1,JADE)])
    l.new(sep.outputs['X'],palette.inputs[0])
    light=nt.nodes.new('ShaderNodeEmission');l.new(palette.outputs['Color'],light.inputs[0]);keys(light.inputs[1],energy)
    tr=nt.nodes.new('ShaderNodeBsdfTransparent')
    mix=nt.nodes.new('ShaderNodeMixShader');l.new(opacity.outputs[0],mix.inputs[0]);l.new(tr.outputs[0],mix.inputs[1]);l.new(light.outputs[0],mix.inputs[2])
    out=nt.nodes.new('ShaderNodeOutputMaterial');l.new(mix.outputs[0],out.inputs['Surface'])
    return m

def veil(name,idx,depth,width,height,tilt,alpha,energy,scales):
    # Broad warped sheet, smooth tessellation and a stable UV coordinate field.
    NX,NY=96,12
    verts=[];faces=[]
    for j in range(NY+1):
        v=j/NY
        for i in range(NX+1):
            u=i/NX;x=(2*u-1)*width
            arch=.32*math.sin(math.pi*u+.55*idx)*math.sin(math.pi*u)+tilt*x
            local_width=height*(.68+.32*math.sin(math.pi*u))
            y=arch+(2*v-1)*local_width
            z=.21*math.sin(2*math.pi*u+.8*idx)+.12*math.cos(math.pi*v)*math.sin(math.pi*u)
            verts.append((x,y,z))
    for j in range(NY):
        for i in range(NX):
            a=j*(NX+1)+i;faces.append((a,a+1,a+NX+2,a+NX+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    uv=mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi=mesh.loops[li].vertex_index
            uv.data[li].uv=((vi%(NX+1))/NX,(vi//(NX+1))/NY)
    ob=link(name,mesh);ob.location=(0,0,depth)
    mesh.materials.append(veil_material(name,idx,alpha,energy))
    for f,scale in scales:key(ob,'scale',f,scale)
    life(ob,1,104)
    return ob

# Earlier frames compress the light into a slender core.
# At 2.6s the sheets unfold horizontally in a brief staggered release.
veil('Silk veil | primary',0,-.40,3.15,.59,.075,
    [(1,0),(18,.06),(36,.13),(58,.23),(78,.31),(85,.62),(91,.42),(103,0)],
    [(1,0),(18,1.4),(58,2.3),(78,3),(85,4.8),(93,2.1),(104,0)],
    [(1,(.025,.50,1)),(37,(.24,.80,1)),(78,(.065,1.45,1)),(83,(.24,1.4,1)),(92,(1.34,.95,1)),(104,(2.15,.42,1))])
veil('Silk veil | deeper echo',1,-1.08,3.3,.88,-.105,
    [(1,0),(25,.05),(58,.13),(78,.22),(87,.42),(96,.19),(104,0)],
    [(1,0),(25,1.3),(78,2.1),(87,3.1),(96,1.3),(104,0)],
    [(1,(.03,.66,1)),(40,(.30,.72,1)),(78,(.075,1.24,1)),(85,(.32,1.22,1)),(94,(1.42,.86,1)),(104,(2.2,.35,1))])
veil('Silk veil | near optical accent',2,.24,3.0,.25,.16,
    [(1,0),(64,0),(78,.04),(86,.29),(92,.14),(101,0)],
    [(1,0),(64,0),(78,2),(86,5.1),(92,2.1),(101,0)],
    [(1,(.015,.9,1)),(78,(.028,1.0,1)),(84,(.26,.97,1)),(92,(1.38,.76,1)),(103,(2.08,.38,1))])

# Existing compositor contract from the successfully rendered third prototype.
# The black background and final mark are not subjected to a full-screen flash.
if bpy.app.version >= (5,0,0):
    nt=bpy.data.node_groups.new('Signature optical finish','CompositorNodeTree')
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    s.compositing_node_group=nt
else:
    s.use_nodes=True;nt=s.node_tree;nt.nodes.clear()
rl=nt.nodes.new('CompositorNodeRLayers');rl.scene=s
gl=nt.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH'
for name,value in [('Threshold',1.5),('Strength',.88),('Size',.5)]:
    sock=gl.inputs.get(name)
    if sock is not None:sock.default_value=value
nt.links.new(rl.outputs['Image'],gl.inputs['Image'])
o=nt.nodes.new('NodeGroupOutput' if bpy.app.version >= (5,0,0) else 'CompositorNodeComposite')
nt.links.new(gl.outputs['Image'],o.inputs['Image'])

if bpy.app.version >= (5,0,0):s.render.image_settings.media_type='VIDEO'
s.render.image_settings.file_format='FFMPEG'
s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264'
s.render.ffmpeg.constant_rate_factor='HIGH' if MODE!='master4k' else 'PERC_LOSSLESS'
s.render.ffmpeg.audio_codec='NONE'
s.render.filepath=str(OUT/('signature_'+MODE+'_'))
s.render.use_file_extension=True
# Open the saved scene at the shot's climax for a single-frame F12 check.
s.frame_set(87 if MODE=='climax' else 1)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/('VOCAB990_Signature_'+MODE+'.blend')),copy=True)
print('SIGNATURE IV: all 120 camera orientation/framing checks passed.',flush=True)
print('Render mode:',MODE,'frames:',START,END,'output:',OUT,flush=True)
print('F12 = current frame; Ctrl+F12 = selected animation range.',flush=True)
