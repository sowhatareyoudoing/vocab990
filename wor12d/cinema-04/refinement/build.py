"""CINEMA-04B: same orbital metropolis, monumental street-level reveal."""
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
s.view_settings.exposure=0.05
s.world=bpy.data.worlds.new('Deep space')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.15,.23,.40,1)
bg.inputs['Strength'].default_value=.30
# The lighting environment is not the camera backdrop.
nt=s.world.node_tree
path=nt.nodes.new('ShaderNodeLightPath')
black=nt.nodes.new('ShaderNodeBackground')
black.inputs['Color'].default_value=(.0012,.0022,.0048,1)
black.inputs['Strength'].default_value=1
mix=nt.nodes.new('ShaderNodeMixShader')
nt.links.new(path.outputs['Is Camera Ray'],mix.inputs[0])
nt.links.new(bg.outputs[0],mix.inputs[1])
nt.links.new(black.outputs[0],mix.inputs[2])
nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs['Surface'])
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
material('hull',(.07,.115,.17),.45,.47)
material('steel',(.28,.34,.40),.62,.42)
material('ceramic',(.64,.65,.61),.12,.66)
material('graphite',(.035,.049,.066),.32,.68)
material('deck',(.095,.125,.15),.27,.76)
material('copper',(.35,.19,.095),.55,.55)
material('window',(.80,.39,.13),.12,.6,2.6)
material('cyan',(.08,.38,.52),.2,.5,2.2)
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

# All dimensions are in 100m world units. The same two annular districts,
# 430/245 radii, form the same orbital metropolis, seen from inside the rim.
# Each separate district is authored from coherent functions, not random cubes.
material('panel',(.17,.20,.23),.34,.63)
material('recess',(.014,.021,.028),.1,.86)
material('glass',(.045,.10,.16),.38,.24)
material('service',(.43,.30,.15),.25,.61)
material('warm_panel',(.94,.52,.19),0,.56,3.2)
def shell(g,x,y,z,w,d,h,m='hull'):
    box(g,m,x,y,z,w,d,h)
def ledge(g,x,y,z,w,d):
    box(g,'graphite',x,y,z,w,d,1.1)
    box(g,'steel',x,y,z+.8,w+.8,d+.8,.5)
def facade(g,x,y,base,w,d,h):
    # Wide recessed service galleries with interruptions; lights are bands
    # of occupied floors, not a claim that a 100m block is a single window.
    for z in range(5,int(h)-3,6):
        zz=base+z
        box(g,'recess',x,y-d/2-.07,zz,w*.83,.16,2.2)
        box(g,'recess',x+w/2+.07,y,zz,.16,d*.83,2.2)
        for k in [-.30,0,.30]:
            if rng.random()>.18:
                box(g,'window',x+k*w,y-d/2-.18,zz,w*.20,.12,.62)
            if rng.random()>.22:
                box(g,'window',x+w/2+.18,y+k*d,zz,.12,d*.20,.62)
    for a in [-1,1]:
        box(g,'steel',x+a*w*.43,y-d/2-.3,base+h/2,w*.065,.8,h)
        box(g,'steel',x+w/2+.3,y+a*d*.43,base+h/2,.8,d*.065,h)
def tower(g,x,y,w,d,h,base=0,kind='commerce'):
    box(g,'hull',x,y,base+2.5,w*1.25,d*1.25,5)
    z=base+5
    for i,(frac,scale) in enumerate(((.54,1),(.30,.75),(.16,.52))):
        hh=h*frac;ww=w*scale;dd=d*scale
        m=('hull','panel','ceramic')[i] if kind=='habitat' else ('steel','hull','steel')[i]
        shell(g,x,y,z+hh/2,ww,dd,hh,m)
        facade(g,x,y,z,ww,dd,hh)
        ledge(g,x,y,z+hh,ww+1.0,dd+1.0)
        if i==0:
            for a in [-1,1]:
                box(g,'panel',x+a*(ww/2+1),y,z+hh*.3,2.6,dd*.65,hh*.58)
        z+=hh+1.5
    box(g,'graphite',x,y,z+1,w*.4,d*.5,2)
    box(g,'steel',x,y,z+5,1.1,1.1,8)
    box(g,'cyan',x,y,z+9.1,1.3,1.3,.6)
def industrial(g,x,y,base=0):
    box(g,'hull',x,y,base+6,15,20,12)
    ledge(g,x,y,base+12,16,21)
    for a in [-5,0,5]:
        box(g,'graphite',x+a,y,base+16,2.8,15,7)
        box(g,'copper',x+a,y,base+20,3.3,16,.9)
        box(g,'steel',x+a,y-9,base+10,2.6,3.0,9)
    for a in [-1,1]:
        box(g,'steel',x+a*5,y+6,base+27,3,3,20)
        box(g,'warm_panel',x+a*5,y+6,base+37.2,3.1,3.1,.5)
        box(g,'panel',x+a*7.7,y,base+4,2,15,8)
    box(g,'recess',x,y-10.12,base+5,12,.22,5)
    box(g,'window',x,y-10.27,base+7,9,.11,.8)
def freight(g,x,y,base=0):
    # Open docking bay, supported roof, and guide rails: no solid cube
    # obscuring the recess. The bay opens toward the camera.
    for a in [-1,1]:
        box(g,'steel',x+a*8,y,base+10,3.5,19,20)
        box(g,'cyan',x+a*6.2,y-9.65,base+8,.5,.3,7)
    box(g,'hull',x,y+8,base+9,14,3,18)
    box(g,'graphite',x,y,base+19,20,20,3)
    box(g,'ceramic',x,y-9,base+21,20,3,2)
    box(g,'window',x,y-10.55,base+19,11,.12,.6)
    box(g,'deck',x,y-7,base+.5,19,24,1)
    for a in [-1,1]:
        box(g,'service',x+a*4,y-7,base+1.1,.5,24,.2)
    for a in [-1,1]:
        box(g,'panel',x+a*5,y+3,base+24,7,10,5)
def ring_decks():
    G=12
    for ring,R,W in [('outer',430,72),('inner',245,48)]:
        n=int((R+W/2)/G)+1
        for i in range(-n,n+1):
            for j in range(-n,n+1):
                x,y=i*G,j*G;rad=math.hypot(x,y)
                if abs(rad-R)>W/2:continue
                sec=int(((math.atan2(y,x)+math.pi)/(2*math.pi))*8)%8
                kind=('habitat','commerce','freight','industry','habitat','civic','industry','freight')[sec]
                g=ring+'_'+kind
                # Inward stepped underside, continuous rim, exposed structural ribs.
                box(g,'hull',x,y,-22,12,12,18)
                box(g,'panel',x,y,-12.5,12,12,1)
                box(g,'deck',x,y,-11,11.85,11.85,2)
                if abs(rad-R)>W/2-13:
                    box(g,'steel',x,y,-7,11.6,11.6,6)
                    box(g,'recess',x,y-6.1,-10,10,.3,2.4)
                    box(g,'window',x,y-6.28,-10,7,.12,.65)
                    if (i+j)%2==0:box(g,'graphite',x,y,-33,6,6,12)
                if abs(rad-R)<9:
                    box(g,'graphite',x,y,-9.7,11,11,.3)
                    if (i+j)%2==0:box(g,'cyan',x,y,-9.5,4,.35,.12)
                # Larger coherent buildings span selected modules. Clear inner
                # front transit corridor (the two visible near ships fly here).
                if (i%2 or j%2) or (y<0 and abs(x)<48) or abs(rad-R)>W/2-7:continue
                if kind=='industry':industrial(g,x,y,-10)
                elif kind=='freight':freight(g,x,y,-10)
                else:
                    h=rng.uniform(34,78) if kind in ('commerce','civic') else rng.uniform(18,42)
                    tower(g,x,y,rng.uniform(9,14),rng.uniform(9,14),h,-10,kind)
ring_decks()
# Lower radial infrastructure remains contiguous; deeper side decks ascend
# toward central hub. Two independent transport routes separated in height.
for axis in [0,1]:
    for sign in [-1,1]:
        for k in range(24,475,12):
            x,y=(sign*k,0) if axis==0 else (0,sign*k)
            g='radial_transit'
            box(g,'hull',x,y,-28,12 if axis==0 else 24,24 if axis==0 else 12,8)
            box(g,'deck',x,y,-23,12 if axis==0 else 22,22 if axis==0 else 12,2)
            for a in [-1,1]:
                xx,yy=(x,y+a*9) if axis==0 else (x+a*9,y)
                box(g,'steel',xx,yy,-21.5,12 if axis==0 else 1.1,1.1 if axis==0 else 12,1)
                if k%24==0:box(g,'cyan',xx,yy,-20.8,2,2,.35)
            if k%36==0:box(g,'graphite',x,y,-40,8 if axis==0 else 19,19 if axis==0 else 8,15)
# Visible inner approach: layered, occupied cliff-like districts on both
# sides of a broad air corridor. Fixed world layout, not billboard geometry.
for a in [-1,1]:
    g='approach_'+('west' if a<0 else 'east')
    for idx,y in enumerate([-284,-244,-200,-154,-105,-55]):
        x=a*(55+idx*2+(7 if a>0 else 0))
        box(g,'hull',x,y,-19,36,36,23)
        box(g,'panel',x,y,-4,31,34,8)
        box(g,'steel',x,y,1,36,36,2)
        for off in [-1,1]:
            box(g,'graphite',x+off*13,y,-18,3.5,35,23)
        # Recessed galleries along the exposed inward-facing edges.
        face=x-a*18
        for zz in [-17,-10,-3]:
            box(g,'recess',face-a*.1,y,zz,.3,29,2.7)
            for k in [-1,0,1]:
                box(g,'window',face-a*.3,y+k*9,zz,.15,5,.65)
        if idx%3==0:freight(g,x,y,2)
        elif idx%3==1:tower(g,x,y,17,20,52+idx*5,2,'commerce')
        else:industrial(g,x,y,2)
        # Side rail linking platforms; no detached pieces.
        box(g,'steel',x,y+19,-5,22,14,3)
        box(g,'graphite',face+a*3,y+19,5,5,15,2)
        box(g,'cyan',face+a*3,y+19,6.12,.4,13,.12)
# Foreground structural mass: partial framing on left, right, overhead.
# Massive segmented ribs attached to the adjacent approach platform.
for a,x,y,w,d,h in [(-1,-28,-310,30,24,105),(1,42,-270,30,32,87)]:
    g='foreground_'+('west' if a<0 else 'east')
    box(g,'hull',x,y,26,w,d,h)
    box(g,'steel',x,y,26,w+4,d*.72,h*.72)
    box(g,'panel',x,y,26,w*.85,d+2,h*.81)
    for zz in range(-18,78,8):
        box(g,'graphite',x,y,zz,w+3,d+3,1.2)
        box(g,'recess',x,y-d/2-1.6,zz+3,w*.78,.4,3.0)
        for k in [-.25,0,.25]:
            box(g,'window',x+w*k,y-d/2-1.83,zz+3,w*.14,.15,.7)
    for k in [-1,1]:
        box(g,'steel',x+k*w*.39,y-d/2-1.2,26,2.6,2.6,h*.85)
    box(g,'hull',a*48,y,-16,42,25,12)
    box(g,'panel',a*48,y+16,-16,37,24,12)
# Upper crossbeam connects opposite sides but leaves the sky aperture.
box('foreground_spine','hull',0,-282,81,116,17,12)
box('foreground_spine','steel',0,-282,73,116,11,4)
for x in range(-52,53,8):
    box('foreground_spine','panel',x,-282,78,3,19,12)
    box('foreground_spine','window',x,-290.6,74,4,.15,.55)
# Center is a vertical civic/transport citadel, not a single solid cube.
# Deep open channels between paired towers, stepped suspended decks.
g='central_hub'
for z,w,d,h,m in [(-30,138,105,22,'hull'),(-13,116,93,12,'steel'),(-3,98,82,8,'panel')]:
    box(g,m,0,0,z,w,d,h)
for a in [-1,1]:
    x=a*37
    tower(g,x,5,26,38,125 if a<0 else 110,1,'commerce')
    tower(g,x+a*18,37,18,24,67,1,'habitat')
    box(g,'hull',x,-22,29,13,22,54)
    for zz in range(9,55,8):
        box(g,'recess',x,-33.12,zz,10,.2,3.2)
        box(g,'window',x,-33.25,zz,7,.12,.8)
    for z in [18,39,64]:
        box(g,'steel',a*24,5,z,30,10,5)
        box(g,'graphite',a*24,5,z+3,29,9,1)
# Distinctive central terraced vertical core with external framing and inset lit
# machinery, separated by open volume. This is shot02 hub, not separate shot04.
box(g,'graphite',0,12,37,21,22,73)
for z in range(7,70,7):
    box(g,'copper',0,12,z,23,24,2.2)
    box(g,'warm_panel',0,-.15,z,14,.15,.8)
    box(g,'steel',0,12,z+2,23,24,1.0)
for a in [-1,1]:
    box(g,'steel',a*16,12,41,5,29,82)
    box(g,'panel',a*12,-3,41,3,4,82)
box(g,'hull',0,12,83,38,34,6)
box(g,'steel',0,12,90,25,26,8)
box(g,'steel',0,12,101,4,4,16)
box(g,'white_light',0,12,109.2,4.1,4.1,.4)
# Rear structural terraces, city silhouette and layered transport spans.
for a in [-1,1]:
    for i in range(5):
        x=a*(72+i*25);y=96+i*25
        box('rear_terraces','hull',x,y,-15,28,44,24)
        tower('rear_terraces',x,y,17,21,65+i*11,-3,'habitat' if i%2 else 'commerce')
        box('rear_terraces','steel',x,y-24,9,28,7,5)
        box('rear_terraces','window',x,y-27.6,9,18,.15,.65)
# Camera now close to the deck at 4.75 degrees elevation, looking inward.
cd=bpy.data.cameras.new('Shot02 low oblique lens');cam=bpy.data.objects.new('Shot02 camera',cd);s.collection.objects.link(cam);s.camera=cam
cam.location=(0,-365,29);target=Vector((0,75,66))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
cd.sensor_fit='VERTICAL';cd.sensor_height=32;cd.lens=28;cd.clip_start=.05;cd.clip_end=420000
bpy.context.view_layer.update()
rot=cam.rotation_euler.to_quaternion();forward=rot@Vector((0,0,-1));right=rot@Vector((1,0,0));up=rot@Vector((0,1,0))
def camera_point(depth,h,v):
    return cam.location+forward*depth+right*(depth*h)+up*(depth*v)
def ship(g,pos,length,explorer=False):
    # Design different silhouettes while keeping nominal length EXACT, x-axis.
    # No resize by camera distance; world positions differ by perspective.
    x,y,z=pos;u=length/20
    def b(m,a,c,e,w,d,h):box(g,m,x+a*u,y+c*u,z+e*u,w*u,d*u,h*u)
    if explorer:
        b('ceramic',0,0,0,15,4.5,2.4)
        b('steel',8.75,0,0,2.5,2.8,1.6)
        b('copper',1,0,1.4,6,3,.4)
        b('glass',4,-1.7,1.2,3.2,.5,1)
        for a in [-1,1]:
            b('hull',-3,a*3.5,0,9,2.5,1.7)
            b('cyan',-7.7,a*3.5,0,.4,1.7,1.1)
        b('steel',-8.75,0,0,2.5,3,2)
    else:
        b('hull',-1,0,0,17,5,3.6)
        b('steel',8.5,0,0,3,3.2,2.6)
        b('panel',-8.5,0,0,3,4,3.4)
        b('steel',0,0,2.1,13,4.1,1.2)
        b('ceramic',2,0,3.1,7,3,1.2)
        b('glass',4,-1.55,3.1,2.2,.15,.65)
        for a in [-1,1]:
            b('steel',-1,a*3,0,12,1.4,2.1)
            b('graphite',-7,a*2.9,0,4,2.3,2.6)
            b('cyan',-9.15,a*2.9,0,.25,1.5,1.7)
            for j in range(-5,6,2):
                b('recess',j,a*3.76,.35,1.4,.10,1.05)
                b('window',j,a*3.83,.55,.9,.09,.2)
                b('panel',j,a*2.8,1.7,1.1,1.0,.6)
        b('graphite',-1,0,-2.2,10,3.5,.9)
        b('steel',0,0,4.0,2.0,.7,.6)
ship('capital_A',camera_point(106,-.09,-.105),20)
ship('capital_B',camera_point(245,.16,.02),20)
ship('explorer',camera_point(9,.15,-.36),.3,True)
# Distant planet: same physical scale and voxel granularity. Move it to a
# different framing, broad continents rather than alternating cube colors.
pc=camera_point(210000,.15,.42);R=52000;step=2200;N=25
def noise(i,j,k):return math.sin(i*.18+j*.09)*math.cos(k*.16-i*.05)+.28*math.sin(j*.31+k*.25)
def inside(i,j,k):return (i*i+j*j+k*k)**.5*step<=R+step*.23*noise(i,j,k)
for i in range(-N,N+1):
    for j in range(-N,N+1):
        for k in range(-N,N+1):
            if not inside(i,j,k) or all(inside(i+a,j+b,k+c) for a,b,c in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))):continue
            n=noise(i,j,k);m='ocean' if n<.10 else 'land' if n<.72 else 'cloud'
            if abs(k)>N*.83:m='ice'
            x,y,z=pc+Vector((i*step,j*step,k*step))
            box('planet',m,x,y,z,step,step,step)
# Sparse stars are actual far cuboids.
for k in range(105):
    p=camera_point(330000,rng.uniform(-.32,.32),rng.uniform(-.55,.55))
    size=rng.uniform(70,155)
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
sun('Star key',4.0,(1,.89,.76),(-.75,-.40,.48))
sun('Cool reflected fill',.28,(.48,.67,1),(.7,-.25,.4))
sun('Rim',1.8,(.56,.73,1),(.32,.9,.35))
bpy.context.view_layer.update()
def projection(g):
    lo,hi=extents[g];p=[world_to_camera_view(s,cam,Vector((x,y,z))) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    return {'x':[min(v.x for v in p),max(v.x for v in p)],'y':[min(v.y for v in p),max(v.y for v in p)],'depth':[min(v.z for v in p),max(v.z for v in p)]}
for g in ['capital_A','capital_B','explorer']:
    p=projection(g);assert p['depth'][0]>0 and p['x'][0]>.04 and p['x'][1]<.96 and p['y'][0]>.04 and p['y'][1]<.96,(g,p)
assert stats['explorer']>0 and len(collections)>=10
for g,L in [('capital_A',20),('capital_B',20),('explorer',.3)]:
    lo,hi=extents[g]
    assert abs((hi[0]-lo[0])-L)<1e-5,(g,lo,hi)
# Record exact extent ratios, not pixel visibility or art approval.

meta={'candidate':'04B','baseline_commit':'c26131c25f9d7f4ad60dbc31e82f2af1e42b192d','seed':SEED,'blender':bpy.app.version_string,'engine':s.render.engine,'samples':s.cycles.samples,'denoise':False,'resolution':[540,960],'meters_per_unit':100,'cuboids_by_group':stats,'bbox_by_group':extents,'camera':{'position':list(cam.location),'target':list(target),'lens':cd.lens},'projected_ship_bounds':{g:projection(g) for g in ['capital_A','capital_B','explorer']},'objects':len(bpy.data.objects),'faces':sum(len(m.polygons) for m in bpy.data.meshes),'source_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
# Store relative output path so the file is portable.
s.render.filepath='//hero.png'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'orbital-metropolis.blend'),compress=True)
t=time.monotonic();bpy.ops.render.render(write_still=True);meta['render_seconds']=time.monotonic()-t
meta['peak_rss_kib']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss if sys.platform.startswith('linux') else None
meta['files']={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [OUT/'hero.png',OUT/'orbital-metropolis.blend']}
(OUT/'evidence.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
print('CINEMA04_RENDER_COMPLETE',json.dumps(meta,sort_keys=True),flush=True)
