"""CINEMA-06 P2/P3: authored D-S port cross-section, one representative still."""
import bpy,bmesh,math,sys,json,time,hashlib,resource
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0,str(Path(__file__).parent))
from validate_master import load
spec=load()
OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()
OUT.mkdir(parents=True,exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC';s.unit_settings.scale_length=100
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64
s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3
s.render.resolution_x=540;s.render.resolution_y=960;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='AgX';s.view_settings.exposure=.20
s.world=bpy.data.worlds.new('Space / independent environment');s.world.use_nodes=True
n=s.world.node_tree.nodes;l=s.world.node_tree.links
bg=n.get('Background');bg.inputs['Color'].default_value=(.18,.27,.42,1);bg.inputs['Strength'].default_value=.35
black=n.new('ShaderNodeBackground');black.inputs['Color'].default_value=(.001,.002,.005,1)
lp=n.new('ShaderNodeLightPath');mix=n.new('ShaderNodeMixShader')
l.new(lp.outputs['Is Camera Ray'],mix.inputs[0]);l.new(bg.outputs[0],mix.inputs[1]);l.new(black.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],n.get('World Output').inputs['Surface'])
M={}
def mat(name,color,metal,rough,emit=0,texture=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if emit:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit
    if texture:
        noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=32;noise.inputs['Detail'].default_value=2
        ramp=n.new('ShaderNodeMapRange');ramp.inputs['To Min'].default_value=max(.12,rough-.09);ramp.inputs['To Max'].default_value=min(.9,rough+.09)
        l.new(noise.outputs['Fac'],ramp.inputs['Value']);l.new(ramp.outputs['Result'],p.inputs['Roughness'])
    M[name]=m
mat('dark structure',(.085,.115,.145),.52,.46,texture=True)
mat('titanium',(.37,.44,.50),.66,.39,texture=True)
mat('ceramic',(.67,.70,.67),.18,.61,texture=True)
mat('service graphite',(.032,.047,.06),.25,.66)
mat('deck',(.17,.21,.24),.30,.75,texture=True)
mat('recess',(.013,.022,.032),.16,.78)
mat('copper',(.32,.18,.085),.64,.49)
mat('safety',(.70,.34,.055),.24,.58)
mat('amber',(.94,.48,.14),0,.45,3.0)
mat('cyan',(.055,.46,.66),.12,.41,3.2)
mat('white',(.7,.82,.95),0,.43,2.0)
mat('solar',(.034,.075,.16),.42,.31)
mat('glazing',(.065,.18,.27),.44,.28)
mat('grass',(.09,.24,.075),0,.88)
mat('foliage',(.17,.34,.095),0,.9)
mat('water',(.045,.25,.32),.1,.23)
COL={}; ship_bounds={}; profiles=0
def collection(g):
    if g not in COL:
        c=bpy.data.collections.new(g);s.collection.children.link(c);COL[g]=c
    return COL[g]
def mesh(g,name,v,f,m,bevel=0):
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    assert all(e.is_manifold for e in bm.edges),name
    bm.to_mesh(me);bm.free()
    assert not me.validate(verbose=False),name
    ob=bpy.data.objects.new(name,me);collection(g).objects.link(ob);ob.data.materials.append(M[m])
    if bevel:
        mod=ob.modifiers.new('Micro edge break','BEVEL');mod.width=bevel;mod.segments=1
        # Keep the authored planar voxel faces flat shaded. The micro bevel
        # supplies the edge highlight without custom weighted normals, which
        # require Auto Smooth in Blender 4.0 and are unnecessary here.
    return ob
def box(g,name,x,y,z,w,d,h,m,bevel=0):
    assert min(w,d,h)>0
    a,b,c=w/2,d/2,h/2
    v=[(x+i*a,y+j*b,z+k*c) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    if g.startswith('ship:'):
        q=ship_bounds.setdefault(g,[[float('inf')]*3,[-float('inf')]*3])
        for i in range(3):q[0][i]=min(q[0][i],min(p[i] for p in v));q[1][i]=max(q[1][i],max(p[i] for p in v))
    return mesh(g,name,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,bevel)
def extrusion(g,name,x0,x1,profile,m,bevel=.06):
    global profiles
    assert x1>x0 and len(profile)>=4
    N=len(profile);v=[(x,y,z) for x in (x0,x1) for y,z in profile]
    f=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    profiles+=1
    return mesh(g,name,v,f,m,bevel)
# Exact authored stepped section. Open bay is built from floor, ceiling, rear
# wall and two independent stepped piers; no solid hull behind aperture.
lower=[(-36,-12),(32,-12),(32,-23),(27,-23),(27,-29),(13,-29),(13,-35),(-7,-35),(-7,-31),(-24,-31),(-24,-26),(-32,-26),(-32,-20),(-36,-20)]
back=[(-12,-12),(32,-12),(32,12),(5,12),(5,8),(-4,8),(-4,4),(-12,4)]
pier=[(-36,-12),(-32,-12),(-32,-7),(-29,-7),(-29,0),(-24,0),(-24,4),(-12,4),(-12,8),(-4,8),(-4,12),(8,12),(8,8),(-2,8),(-2,-12)]
# Simple non-self-intersecting stepped pier profile, full support under roof.
pier=[(-36,-12),(-12,-12),(-12,4),(-4,4),(-4,12),(-18,12),(-18,7),(-26,7),(-26,3),(-32,3),(-32,-3),(-36,-3)]
roles=['CARGO','SERVICE','EXPLORER','FREIGHT','MAINTENANCE']
for i,(x,role) in enumerate(zip(spec['zone']['dock_bay_centers_x'],roles)):
    g='D-S:%02d_%s'%(i,role)
    extrusion(g,'stepped keel section',x-15,x+15,lower,'dark structure')
    extrusion(g,'inhabited rear section',x-15,x+15,back,'dark structure')
    box(g,'flight deck',x,-24,-12.5,30,24,1,'deck',.05)
    box(g,'continuous lintel',x,-24,2,30,24,4,'dark structure',.08)
    for a in [-1,1]:
        cx=x+a*13.25
        extrusion(g,'load-bearing stepped rib',cx-1.75,cx+1.75,pier,'titanium',.08)
        box(g,'pier inset',cx,-36.08,-6,2.0,.18,9,'recess')
        box(g,'pier navigation band',cx,-36.2,-6,.45,.12,7,'amber')
        box(g,'bay edge rail',x+a*11.7,-24,-11.85,.35,23,.18,'safety')
        box(g,'ceiling track',x+a*7,-24,-.18,.5,21,.35,'titanium')
        for j in range(4):
            box(g,'ceiling practical',x+a*7,-33+j*6,-.39,.7,2.8,.12,'white')
    # Interior machinery at rear, beyond clear maneuvering volume.
    box(g,'rear pressure wall',x,-11.6,-5.8,22.8,.8,12.2,'recess')
    for a in [-1,1]:
        box(g,'rear power cabinet',x+a*8,-12.15,-7,3,.9,8,'titanium')
        box(g,'rear power indicator',x+a*8,-12.65,-5,.6,.11,3,'amber')
    # Distinct functional bay outfitting; real open volume retained.
    if role in ('CARGO','FREIGHT'):
        for j in range(3):
            box(g,'stacked freight pallet',x-9+j*3,-15,-10.8,2.6,3,2.3,'ceramic',.04)
        for a in [-1,1]:box(g,'gantry support',x+a*10,-23,-6,.8,1,11,'safety')
        box(g,'gantry crossbar',x,-23,-.65,21,1,.9,'safety')
        box(g,'crane trolley',x+3,-23,-1.6,2,1.5,1,'safety')
        box(g,'crane lift',x+3,-23,-3,.22,.22,2.5,'graphite' if 'graphite' in M else 'service graphite')
    elif role in ('SERVICE','MAINTENANCE'):
        for a in [-1,1]:
            box(g,'service cabinet',x+a*8,-15,-10,3,3,4,'titanium')
            box(g,'service rail',x+a*8,-27,-10.3,.5,15,.5,'safety')
        box(g,'overhead maintenance rail',x,-25,-.8,1,19,1,'copper')
    else:
        box(g,'explorer berth island',x,-24,-11.7,5,7,.5,'titanium',.05)
        for a in [-1,1]:box(g,'berth guidance',x+a*2.5,-24,-11.38,.3,6,.12,'cyan')
    # continuous inhabited gallery and distinct lower service recesses
    for zz,yy,hh in [(4.8,-24.05,1.7),(-17.5,-36.05,2.0),(-24,-32.05,1.5)]:
        box(g,'recessed gallery fascia',x,yy,zz,24,.30,hh,'recess')
        for j in range(8):
            xx=x-10.5+3*j
            box(g,'window cluster',xx,yy-.19,zz,2.1,.12,.55,'amber')
            box(g,'gallery mullion',xx+1.25,yy-.22,zz,.22,.5,hh,'titanium')
        box(g,'gallery upper sill',x,yy-.35,zz+hh/2,25,.8,.32,'titanium')
        box(g,'gallery lower sill',x,yy-.35,zz-hh/2,25,.8,.32,'titanium')
    box(g,'upper deck parapet',x,-20,8,29,1.2,1.0,'ceramic')
    box(g,'upper transit rail',x,-17,8.6,29,.55,.23,'cyan')
    for j in range(3):
        box(g,'keel external reinforced plate',x-9+j*9,-24.2,-28,7,.6,4,'titanium',.04)
        box(g,'plate recessed strip',x-9+j*9,-24.55,-28,4,.11,.7,'recess')
    # sealed-habitat annex deck: layered urban/green infrastructure above port
    box(g,'habitat foundation',x,17,11.6,30,28,.8,'ceramic')
    box(g,'linear green terrace',x,16,12.1,26,18,.2,'grass')
    box(g,'pedestrian spine',x,3.8,12.25,29,1.5,.2,'deck')
    box(g,'water reclamation garden',x+7,20,12.3,8,6,.15,'water')
    # Three authored typologies instead of random scatter: residential slab,
    # terraced civic building, research block. Vary placement by module role.
    def residence(cx,cy,h):
        box(g,'residence base',cx,cy,12.5,6,5,1,'ceramic')
        box(g,'residence lower mass',cx,cy,13+h*.28,5,4,h*.56,'titanium',.035)
        box(g,'residence upper terrace',cx+.6,cy,13+h*.76,3.8,3.3,h*.40,'ceramic',.035)
        for k in range(1,int(h),2):
            box(g,'residence glazing',cx,cy-2.03,13+k,3.7,.12,.6,'glazing')
    residence(x-7,14,9 if i in (1,3) else 6)
    residence(x-1,23,7 if i in (0,4) else 10)
    box(g,'civic terraced podium',x+8,10,13.5,8,6,2.8,'ceramic',.04)
    box(g,'civic upper volume',x+8,10,16,5.5,4.5,2.3,'titanium',.04)
    box(g,'civic glazed front',x+8,7.68,16,4,.12,1.2,'glazing')
    for a in [-1,1]:
        for j in range(3):
            box(g,'terrace planter',x+a*10,18+j*3,12.45,2.3,1.7,.5,'deck')
            box(g,'structured foliage',x+a*10,18+j*3,13.0,1.8,1.35,.7,'foliage')
    # Segmented canopy frame; intentionally partial glazing in proof only.
    for a in [-1,1]:
        cx=x+a*13.5
        extrusion(g,'habitat stepped canopy rib',cx-.45,cx+.45,[(3,12),(3.8,12),(3.8,23),(8,23),(8,27),(25,27),(25,23),(30.2,23),(30.2,12),(31,12),(31,24),(25.8,24),(25.8,28),(7.2,28),(7.2,24),(3,24)],'titanium',.03)
    box(g,'canopy longitudinal beam',x,8,27.7,30,.7,.65,'ceramic')
    box(g,'canopy longitudinal beam aft',x,25,27.7,30,.7,.65,'ceramic')
    box(g,'partial blue collector band',x,27.5,25.7,27,3.5,.22,'solar')
    for j in range(6):
        box(g,'collector segmentation',x-12+j*4.8,27.5,25.84,.13,3.5,.08,'titanium')
# Explicit end transitions and south transfer spine.
for a in [-1,1]:
    x=a*79.5
    extrusion('D-S:transition','end stepped bulkhead',x-4.5,x+4.5,lower,'titanium')
    extrusion('D-S:transition','end upper bulkhead',x-4.5,x+4.5,back,'dark structure')
box('D-S:transfer','south spoke transfer deck',0,58,-.5,16,54,8,'dark structure',.08)
box('D-S:transfer','spoke service roof',0,58,4,16,54,1,'titanium')
for a in [-1,1]:
    box('D-S:transfer','spoke enclosed transit lane',a*5,58,1,2.5,54,3,'glazing')
    box('D-S:transfer','spoke guide strip',a*6.5,58,4.6,.3,54,.12,'cyan')
# Coarse surrounding master rings, fixed coordinate origin. Each ring is a
# faceted swept cross-section, not detail modeling. Near south R3 omitted.
def ring_segment(g,R,W,a,b,z,h,m):
    rs=[R-W/2,R+W/2];v=[]
    for zz in (z-h/2,z+h/2):
        for t,rr in [(a,rs[0]),(a,rs[1]),(b,rs[1]),(b,rs[0])]:
            v.append((rr*math.cos(t),430+rr*math.sin(t),zz))
    mesh(g,'coarse annular section',v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
for rr in spec['rings']:
    g='context:'+rr['id'];R=rr['radius'];W=rr['width']
    for i in range(60):
        if rr['id']=='R3' and 258<=i*6<282:continue
        a=math.radians(i*6);b=math.radians((i+1)*6)
        ring_segment(g,R,W,a,b,-8,20,'dark structure')
        ring_segment(g,R,W*.94,a,b,3,2,'titanium')
        ring_segment(g,R,W*.63,a,b,5,2,'grass' if rr['id']=='R2' else 'solar')
        ring_segment(g,R+W*.43,1.5,a,b,1,1,'amber')
# Coarse radial beams with rotation via transformed vertex coordinates.
for deg in spec['spokes_deg']:
    if deg==270:
        # detailed local transfer then coarse remaining radial part from R2.
        length=345;start=0
    else:length=430;start=0
    a=math.radians(deg);cx=(start+length/2)*math.cos(a);cy=430+(start+length/2)*math.sin(a)
    ob=box('context:spokes','radial transport spine',0,0,-2,length,14,8,'dark structure')
    for v in ob.data.vertices:
        x,y,z=v.co;v.co=(cx+x*math.cos(a)-y*math.sin(a),cy+x*math.sin(a)+y*math.cos(a),z)
# Axial spine coarse massing (not full city detailing).
for z,w,h in [(0,42,170),(110,28,50),(-110,28,50),(160,18,50),(-160,18,50),(202.5,6,35),(-202.5,6,35)]:
    box('context:HUB','axial stepped core',0,430,z,w,w,h,'titanium')
for z in [-65,-35,0,35,65]:
    box('context:HUB','axial energy strip',0,408.9,z,14,.25,18,'amber')
for sat in spec['satellites']:
    x,y,z=sat['center'];y+=430
    box('context:'+sat['id'],'satellite stepped foundation',x,y,z,42,42,12,'dark structure')
    box('context:'+sat['id'],'satellite raised facility',x,y,8,26,26,8,'titanium')
    box('context:'+sat['id'],'satellite transfer link',x*.8,y,0,abs(x*.4),10,6,'dark structure')
# Camera in same master coordinates, oblique external port approach.
cd=bpy.data.cameras.new('D-S lens');cam=bpy.data.objects.new('D-S camera',cd);s.collection.objects.link(cam);s.camera=cam
cam.location=(86,-108,35);target=Vector((-23,-9,1))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
cd.sensor_fit='VERTICAL';cd.sensor_height=32;cd.lens=28;cd.clip_start=.04;cd.clip_end=5000
bpy.context.view_layer.update()
rot=cam.rotation_euler.to_quaternion();fwd=rot@Vector((0,0,-1));right=rot@Vector((1,0,0));up=rot@Vector((0,1,0))
def point(d,h,v):return cam.location+fwd*d+right*d*h+up*d*v
def ship(g,pos,L,explorer=False):
    x,y,z=pos;u=L/20
    def b(n,a,c,e,w,d,h,m):box(g,n,x+a*u,y+c*u,z+e*u,w*u,d*u,h*u,m)
    b('stepped main hull',0,0,0,16,4.4,2.5,'ceramic' if explorer else 'dark structure')
    b('nose',9,0,0,2,2.8,1.6,'ceramic')
    b('aft housing',-9,0,0,2,3.3,2.0,'titanium')
    b('raised deck',1,0,1.5,10,3.1,1.0,'titanium')
    b('bridge',4,0,2.3,4,2.4,.7,'ceramic')
    b('bridge glazing',4,-1.24,2.3,2.6,.1,.4,'glazing')
    b('lower graphite keel',-1,0,-1.7,12,3.6,.8,'service graphite')
    for a in [-1,1]:
        b('side stepped engine nacelle',-3,a*3,0,11,2.0,2.1,'titanium')
        b('cyan exhaust',-8.65,a*3,0,.25,1.4,1.3,'cyan')
        if not explorer:
            for j in range(5):
                b('hull panel',-5+2*j,a*2.8,1.3,1.6,1.1,.4,'ceramic')
                b('occupied deck window',-5+2*j,a*4.03,.5,.8,.1,.35,'amber')
    if explorer:b('amber nose stripe',7,0,1.32,1.0,3.0,.2,'safety')
ship('ship:CAP_DOCK',(-30,-24,-8.9),20)
ship('ship:CAP_TRANSIT',point(55,0,-.19),20)
ship('ship:EX-01',point(7,-.12,-.35),.3,True)
def sun(n,e,c,d):
    a=bpy.data.lights.new(n,'SUN');a.energy=e;a.color=c;a.angle=math.radians(1.3)
    ob=bpy.data.objects.new(n,a);s.collection.objects.link(ob);ob.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
sun('Stellar key',4.5,(1,.91,.8),(.3,-.6,.85))
sun('Reflected blue fill',.55,(.53,.7,1),(-.6,-.5,.25))
sun('Far rim',1.5,(.62,.77,1),(-.4,.8,.5))
# Subtle motivated practical area sources in actual open bays.
for x in spec['zone']['dock_bay_centers_x']:
    l=bpy.data.lights.new('bay ceiling bounce','AREA');l.energy=4200;l.shape='RECTANGLE';l.size=12;l.size_y=7;l.color=(1,.62,.30)
    ob=bpy.data.objects.new('bay ceiling bounce',l);s.collection.objects.link(ob);ob.location=(x,-25,-.6)
    ob.rotation_euler=(0,0,0)
bpy.context.view_layer.update()
def projection(g):
    lo,hi=ship_bounds[g];p=[world_to_camera_view(s,cam,Vector((x,y,z))) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    return {'x':[min(v.x for v in p),max(v.x for v in p)],'y':[min(v.y for v in p),max(v.y for v in p)],'depth':[min(v.z for v in p),max(v.z for v in p)]}
for g,q in ship_bounds.items():
    L=.3 if g=='ship:EX-01' else 20
    assert abs(q[1][0]-q[0][0]-L)<1e-5,(g,q)
for g in ['ship:CAP_TRANSIT','ship:EX-01']:
    p=projection(g);assert p['depth'][0]>0 and 0<p['x'][0]<p['x'][1]<1 and 0<p['y'][0]<p['y'][1]<1,(g,p)
assert not any(m.type=='WEIGHTED_NORMAL' for o in bpy.data.objects for m in o.modifiers)
assert any(m.type=='BEVEL' for o in bpy.data.objects for m in o.modifiers)
print('PASS planar normals policy, micro bevel retained, strict ship bounds',json.dumps({g:projection(g) for g in ['ship:CAP_TRANSIT','ship:EX-01']}),flush=True)
# Object counts are diagnostic, not an art target.
meta={'blender':bpy.app.version_string,'resolution':[540,960],'samples':64,'denoise':bool(s.cycles.use_denoising),'unit_m':100,'zone_origin_world':spec['zone']['origin'],'authored_profiles':profiles,'objects':len(bpy.data.objects),'meshes':len(bpy.data.meshes),'faces':sum(len(m.polygons) for m in bpy.data.meshes),'collections':{g:len(c.objects) for g,c in COL.items()},'ship_bounds':ship_bounds,'ship_projection':{g:projection(g) for g in ship_bounds},'camera':{'position':list(cam.location),'target':list(target),'lens':cd.lens},'source_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'master_sha256':hashlib.sha256(Path(__file__).with_name('master.json').read_bytes()).hexdigest()}
s.render.filepath='//hero.png'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'DS-port.blend'),compress=True)
t=time.monotonic();bpy.ops.render.render(write_still=True);meta['render_seconds']=time.monotonic()-t
meta['peak_rss_kib']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
meta['files']={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [OUT/'hero.png',OUT/'DS-port.blend']}
(OUT/'evidence.json').write_text(json.dumps(meta,indent=2))
print('CINEMA06_RENDER_COMPLETE',json.dumps(meta,sort_keys=True),flush=True)
