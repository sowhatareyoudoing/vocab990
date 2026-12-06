"""CINEMA-04 / shot 02. One original, editable, low-res Blender Cycles hero frame."""
import bpy, math, random, sys, json, time, hashlib, os, resource
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()
if OUT.exists(): raise RuntimeError("Output already exists")
OUT.mkdir(parents=True)
SEED=407021
rng=random.Random(SEED)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC'
s.unit_settings.scale_length=100.0
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.cycles.samples=32
s.cycles.use_denoising=False
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.render.resolution_x=540
s.render.resolution_y=960
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.render.film_transparent=False
s.view_settings.view_transform='AgX'
s.view_settings.exposure=0.25
s.world=bpy.data.worlds.new('Deep space')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.15,.23,.40,1)
bg.inputs['Strength'].default_value=.16
# One scene unit is 100m. Local station/capital/explorer share the same physical scale.
# Very distant planet and star locations retain their own large world coordinates.
mat={}
def material(name,color,metal=0,rough=.7,emission=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if emission:
        p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
    mat[name]=m
material('hull',(.115,.16,.21),.45,.52)
material('steel',(.29,.36,.43),.55,.49)
material('ceramic',(.57,.60,.61),.16,.67)
material('graphite',(.035,.049,.066),.32,.68)
material('deck',(.095,.125,.15),.27,.76)
material('copper',(.35,.19,.095),.55,.55)
material('window',(.62,.28,.08),.12,.6,2.0)
material('cyan',(.07,.34,.43),.2,.5,1.8)
material('white_light',(.66,.78,.9),0,.5,2.2)
material('ocean',(.045,.12,.22),0,.92)
material('land',(.12,.23,.25),0,.9)
material('cloud',(.46,.53,.59),0,.95)
material('ice',(.31,.43,.55),0,.9)
material('citylight',(.75,.35,.09),0,.5,2.3)
material('star',(.72,.82,1),0,1,4.0)
# Batches are editable mesh objects organized by district + material; all faces
# originate from cuboids, no postprocessing voxelization. No external assets.
batches={}; stats={}; extents={}
FACES=((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
def box(group,m,x,y,z,w,d,h):
    assert min(w,d,h)>0 and all(math.isfinite(v) for v in (x,y,z,w,d,h))
    v,f=batches.setdefault((group,m),([],[]));i=len(v)
    a,b,c=w/2,d/2,h/2
    v.extend([(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c),
              (x-a,y-b,z+c),(x+a,y-b,z+c),(x+a,y+b,z+c),(x-a,y+b,z+c)])
    f.extend(tuple(i+k for k in face) for face in FACES)
    stats[group]=stats.get(group,0)+1
    q=extents.setdefault(group,[[float('inf')]*3,[-float('inf')]*3])
    for j,(lo,hi) in enumerate(zip((x-a,y-b,z-c),(x+a,y+b,z+c))):
        q[0][j]=min(q[0][j],lo);q[1][j]=max(q[1][j],hi)
def rows(g,x,y,z,w,d,h):
    # Inset warm windows on two orthogonal facades, segmented floor bands.
    for k in range(1,int(h/2.8)):
        zz=z-h/2+k*2.8
        for j in range(max(1,int(w/2.6))):
            xx=x-w/2+1.3+j*2.6
            if xx<x+w/2-.5 and rng.random()<.72:box(g,'window',xx,y-d/2-.04,zz,1.05,.09,.65)
        for j in range(max(1,int(d/2.6))):
            yy=y-d/2+1.3+j*2.6
            if yy<y+d/2-.5 and rng.random()<.66:box(g,'window',x+w/2+.04,yy,zz,.09,1.05,.65)
def tower(g,x,y,w,d,h,base=2):
    box(g,'hull',x,y,base+1.2,w+1.2,d+1.2,2.4)
    z=base+2.4
    for a in range(3):
        hh=h*(.53,.29,.18)[a];ww=w*(1,.79,.55)[a];dd=d*(1,.82,.58)[a]
        box(g,('steel','hull','ceramic')[a],x,y,z+hh/2,ww,dd,hh)
        rows(g,x,y,z+hh/2,ww,dd,hh)
        box(g,'graphite',x,y,z+hh+.25,ww+.3,dd+.3,.5)
        z+=hh+.5
    box(g,'steel',x,y,z+2,.65,.65,4)
    box(g,'cyan',x,y,z+4.15,.7,.7,.3)
def industrial(g,x,y):
    box(g,'hull',x,y,4,9,10,8);box(g,'steel',x,y,9,8,9,2)
    for a in [-3,0,3]:
        box(g,'graphite',x+a,y,12,1.5,7,4)
        box(g,'copper',x+a,y,14.2,1.8,7.4,.4)
    for a in [-3,3]:
        box(g,'ceramic',x+a,y+3,17,1.5,1.5,14)
        box(g,'cyan',x+a,y+3,24.2,1.6,1.6,.4)
    box(g,'window',x,y-5.08,5,6,.16,.65)
# Stepped annular decks: true orthogonal modular grid, differentiated sectors.
G=12
for ring,R,W in [('outer',430,72),('inner',245,48)]:
    n=int((R+W/2)/G)+1
    for i in range(-n,n+1):
        for j in range(-n,n+1):
            x,y=i*G,j*G;rad=math.hypot(x,y)
            if abs(rad-R)>W/2:continue
            angle=math.atan2(y,x)
            sector=int(((angle+math.pi)/(2*math.pi))*8)%8
            district=('habitat','commerce','freight','industry','habitat','civic','industry','freight')[sector]
            g=ring+'_'+district
            box(g,'hull',x,y,-6,G,G,12)
            box(g,'deck',x,y,.5,G-.15,G-.15,1)
            edge=abs(rad-R)>W/2-13
            if edge:
                box(g,'steel',x,y,1.2,G-1,G-1,.45)
                if (i+j)%2==0:
                    box(g,'window',x,y-6.06,-2,8,.12,.75)
                    box(g,'window',x+6.06,y,-2,.12,8,.75)
                if (i-j)%3==0:box(g,'graphite',x,y,-12,7,7,12)
                continue
            # Continuous transport spine is kept free of towers.
            if abs(rad-R)<8:
                box(g,'graphite',x,y,1.1,10,10,.3)
                if (i+j)%2==0:box(g,'cyan',x,y,1.31,3,.3,.12)
                continue
            if district=='industry':
                if (i+j)%3!=0:industrial(g,x,y)
            elif district=='freight':
                box(g,'steel',x,y,3,10,9,4)
                for a in [-3,0,3]:box(g,'ceramic',x+a,y,6,2.4,6,2)
                if (i+j)%4==0:
                    box(g,'graphite',x,y,10,8,9,9);box(g,'window',x,y-4.56,8,6,.12,.7)
            else:
                density=.83 if district=='commerce' else .67
                if rng.random()<density:
                    h=rng.uniform(24,62) if district=='commerce' else rng.uniform(12,34)
                    if district=='civic' and (i+j)%4==0:h=72
                    tower(g,x,y,rng.uniform(5.8,8.8),rng.uniform(6,9),h)
# Large radial transit bridges with ribbed structural underside, not scattered boxes.
for axis in [0,1]:
    for sign in [-1,1]:
        for k in range(24,475,12):
            x,y=(sign*k,0) if axis==0 else (0,sign*k)
            g='radial_transit'
            box(g,'steel',x,y,-18,12 if axis==0 else 26,26 if axis==0 else 12,8)
            box(g,'graphite',x,y,-13,12 if axis==0 else 17,17 if axis==0 else 12,1)
            for a in [-9,9]:
                xx,yy=(x,y+a) if axis==0 else (x+a,y)
                box(g,'ceramic',xx,yy,-12,12 if axis==0 else 1.5,1.5 if axis==0 else 12,1)
                if k%24==0:box(g,'cyan',xx,yy,-11.3,2,2,.35)
            if k%36==0:
                box(g,'hull',x,y,-29,8 if axis==0 else 21,21 if axis==0 else 8,14)
# Central transit and civic hub, stepped massive foundation with cut-like recesses.
for k,(w,h,m) in enumerate([(130,12,'hull'),(108,10,'steel'),(86,9,'deck'),(58,12,'ceramic'),(35,24,'hull')]):
    z=sum([12,10,9,12,24][:k])+h/2-22
    box('central_hub',m,0,0,z,w,w,h)
for a in [-1,1]:
    for b in [-1,1]:
        tower('central_hub',a*34,b*34,15,15,52,base=9)
        box('central_hub','graphite',a*61,b*18,-5,8,30,15)
        for k in range(4):box('central_hub','window',a*65.06,b*18-11+k*7,-3,.12,3,1.3)
# Camera: portrait, foreground architecture may crop intentionally.
cd=bpy.data.cameras.new('Shot02 lens');cam=bpy.data.objects.new('Shot02 camera',cd);s.collection.objects.link(cam);s.camera=cam
cam.location=(365,-680,395);target=Vector((0,75,10))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
cd.sensor_fit='VERTICAL';cd.sensor_height=32;cd.lens=34;cd.clip_start=.05;cd.clip_end=420000
bpy.context.view_layer.update()
rot=cam.rotation_euler.to_quaternion();forward=rot@Vector((0,0,-1));right=rot@Vector((1,0,0));up=rot@Vector((0,1,0))
def camera_point(depth,h,v):
    return cam.location+forward*depth+right*(depth*h)+up*(depth*v)
def ship(g,pos,length,explorer=False):
    x,y,z=pos;u=length/20
    def b(m,a,c,e,w,d,h):box(g,m,x+a*u,y+c*u,z+e*u,w*u,d*u,h*u)
    b('steel',0,0,0,4.6,15,2.2)
    b('ceramic',0,7.5,.05,3.1,3.5,1.8);b('steel',0,9.45,.1,1.8,1.1,1.1)
    b('hull',0,.5,1.5,3.1,9,1.5);b('ceramic',0,3,2.55,2.3,3.8,.65)
    b('cyan',0,4.92,2.55,1.7,.15,.35)
    for a in [-1,1]:
        b('hull',a*3.0,-1,.1,2.0,8,1.5)
        b('steel',a*3.0,-5.6,.15,1.5,2.7,2.1)
        b('cyan',a*3.0,-7.01,.15,1.05,.15,1.15)
        for k in range(5):b('window',a*2.36,-4+k*1.6,.3,.12,.65,.24)
    b('graphite',0,-6,-1.25,2.4,3,.5)
    if explorer:b('copper',0,1,2.1,1.1,2,.32)
ship('capital_A',camera_point(150,-.13,-.09),20)
ship('capital_B',camera_point(340,.13,.09),20)
ship('explorer',camera_point(13,.14,-.34),.3,True)
# Distant planet: true voxel shell with discrete terrain bands, not a smooth sphere.
# The planet is about 10,400 km in diameter and sufficiently far to prevent intersection.
pc=camera_point(168000,-.22,.61);R=52000;step=2200;N=25
def noise(i,j,k):return math.sin(i*.32+j*.18)*math.cos(k*.25-i*.1)+.36*math.sin(j*.57+k*.4)
def inside(i,j,k):return (i*i+j*j+k*k)**.5*step<=R+step*.6*noise(i,j,k)
for i in range(-N,N+1):
    for j in range(-N,N+1):
        for k in range(-N,N+1):
            if not inside(i,j,k) or all(inside(i+a,j+b,k+c) for a,b,c in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))):continue
            n=noise(i,j,k);m='ocean' if n<.05 else 'land' if n<.65 else 'cloud'
            if abs(k)>N*.78:m='ice'
            x,y,z=pc+Vector((i*step,j*step,k*step))
            box('planet',m,x,y,z,step,step,step)
            if m=='land' and n>.26 and (i*7+j*3+k*11)%19==0:
                box('planet','citylight',x,y-step*.501,z,step*.15,step*.005,step*.10)
for k in range(160):
    p=camera_point(330000,rng.uniform(-.33,.33),rng.uniform(-.55,.55))
    size=rng.uniform(35,115)
    box('stars','star',*p,size,size,size)
# Build meshes and organize collections, preserve the entire editable scene.
collections={}
for (g,m),(v,f) in batches.items():
    if g not in collections:
        c=bpy.data.collections.new(g);s.collection.children.link(c);collections[g]=c
    mesh=bpy.data.meshes.new(g+'_'+m);mesh.from_pydata(v,[],f);mesh.update()
    ob=bpy.data.objects.new(g+'_'+m,mesh);ob.data.materials.append(mat[m]);collections[g].objects.link(ob)
batches.clear()
def sun(name,energy,color,location):
    l=bpy.data.lights.new(name,'SUN');l.energy=energy;l.color=color;l.angle=math.radians(1.8)
    ob=bpy.data.objects.new(name,l);s.collection.objects.link(ob);ob.rotation_euler=(-Vector(location)).to_track_quat('-Z','Y').to_euler()
sun('Star key',3.0,(1,.88,.74),(-.65,-.45,.85))
sun('Cool reflected fill',.48,(.48,.67,1),(.7,-.2,.4))
sun('Rim',.75,(.64,.78,1),(.1,.9,.45))
bpy.context.view_layer.update()
def projection(g):
    lo,hi=extents[g];p=[world_to_camera_view(s,cam,Vector((x,y,z))) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    return {'x':[min(v.x for v in p),max(v.x for v in p)],'y':[min(v.y for v in p),max(v.y for v in p)],'depth':[min(v.z for v in p),max(v.z for v in p)]}
for g in ['capital_A','capital_B','explorer']:
    p=projection(g);assert p['depth'][0]>0 and p['x'][0]>.04 and p['x'][1]<.96 and p['y'][0]>.04 and p['y'][1]<.96,(g,p)
assert stats['explorer']>0 and len(collections)>=10
meta={'seed':SEED,'blender':bpy.app.version_string,'engine':s.render.engine,'samples':s.cycles.samples,'denoise':False,'resolution':[540,960],'meters_per_unit':100,'cuboids_by_group':stats,'bbox_by_group':extents,'camera':{'position':list(cam.location),'target':list(target),'lens':cd.lens},'projected_ship_bounds':{g:projection(g) for g in ['capital_A','capital_B','explorer']},'objects':len(bpy.data.objects),'faces':sum(len(m.polygons) for m in bpy.data.meshes),'source_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
# Store relative output path so the file is portable.
s.render.filepath='//hero.png'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'orbital-metropolis.blend'),compress=True)
t=time.monotonic();bpy.ops.render.render(write_still=True);meta['render_seconds']=time.monotonic()-t
meta['peak_rss_kib']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss if sys.platform.startswith('linux') else None
meta['files']={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [OUT/'hero.png',OUT/'orbital-metropolis.blend']}
(OUT/'evidence.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
print('CINEMA04_RENDER_COMPLETE',json.dumps(meta,sort_keys=True),flush=True)
