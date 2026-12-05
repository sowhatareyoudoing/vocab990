import zipfile,json,struct,hashlib,math,io,pathlib,collections
from PIL import Image
import sys
z=zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
files={n.replace('\\','/'):z.read(n) for n in z.namelist() if not n.endswith(('/', '\\'))}
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
k=json.loads(files['blender-output-khronos.json']); t=json.loads(files['blender-output-three.json']); lock=json.loads(files['package-lock.json'])
expected={'command':(2,2,9.25,816,6),'command-baseline':(2,2,9.25,132,6),'power':(2,2,5.5,120,6),'research':(2,1,4.5,84,6),'data':(1,2,5,108,5),'bio':(2,2,4,108,6),'hangar':(3,2,5,144,6)}
assets=[];checks=0
for name,(w,d,h,tri0,prim0) in expected.items():
 b=files['blender-output/'+name+'.glb']; magic,ver,l,jl,jt=struct.unpack_from('<5I',b); assert (magic,ver,l,jt)==(0x46546c67,2,len(b),0x4e4f534a);checks+=1
 j=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<2I',b,20+jl);assert bt==0x004e4942 and bl==len(b)-28-jl and j['buffers'][0]['byteLength']<=bl;checks+=1
 assert len(j['buffers'])==1 and not j['buffers'][0].get('uri') and not j.get('images') and not j.get('textures') and all(not any(a in n for a in ['translation','rotation','scale','matrix','children']) for n in j['nodes']);checks+=1
 lo=[math.inf]*3;hi=[-math.inf]*3;tris=prims=0;degen=0;uv=0
 assert sorted(j['scenes'][j.get('scene',0)]['nodes'])==list(range(len(j['nodes']))) and sorted(n['mesh'] for n in j['nodes'])==list(range(len(j['meshes'])));checks+=1
 for m in j['meshes']:
  for p in m['primitives']:
   assert p.get('mode',4)==4;prims+=1
   def accessor(i,component,type_):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['componentType']==component and a['type']==type_ and not a.get('sparse');fmt={5126:'f',5123:'H',5125:'I',5121:'B'}[component];n={'VEC3':3,'SCALAR':1,'VEC2':2}[type_];sz=struct.calcsize('<'+fmt*n);stride=v.get('byteStride',sz);off=v.get('byteOffset',0)+a.get('byteOffset',0);assert off+(a['count']-1)*stride+sz<=v.get('byteOffset',0)+v['byteLength']<=bl;return [struct.unpack_from('<'+fmt*n,b,28+jl+off+i*stride) for i in range(a['count'])]
   ps=accessor(p['attributes']['POSITION'],5126,'VEC3');ns=accessor(p['attributes']['NORMAL'],5126,'VEC3');ii=[x[0] for x in accessor(p['indices'],j['accessors'][p['indices']]['componentType'],'SCALAR')];assert all(math.isfinite(x) for q in ps+ns for x in q) and len(ps)==len(ns) and len(ii)%3==0 and max(ii)<len(ps) and min(ii)>=0;checks+=1
   for q in ps:lo=[min(a,x) for a,x in zip(lo,q)];hi=[max(a,x) for a,x in zip(hi,q)]
   tris+=len(ii)//3;uv+=int('TEXCOORD_0' in p['attributes'])
   for a,c,e in zip(ii[::3],ii[1::3],ii[2::3]):
    u=[ps[c][i]-ps[a][i] for i in range(3)];v=[ps[e][i]-ps[a][i] for i in range(3)];cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];degen+=int(sum(x*x for x in cr)<1e-16)
 assert (lo,hi)==([-2*w,0,-2*d],[2*w,h,2*d]);checks+=1
 assert (tris,prims,degen)==(tri0,prim0,0);checks+=1
 q=next(x for x in k if x['id']==name);assert q['bytes']==len(b) and q['issues']['numErrors']==q['issues']['numWarnings']==0;checks+=1
 assets.append(dict(id=name,version='0.2.1-blender.1',bytes=len(b),sha256=sha(b),gitBlobSha=blob(b),bounds=[lo,hi],footprint=[w,d],triangles=tris,primitives=prims,unusedUV=uv,degenerateTriangles=degen,materials=[m['name'] for m in j['materials']],masterSha256=sha(files['blender-output/'+name+'.blend']),masterBytes=len(files['blender-output/'+name+'.blend']),generator=j['asset'].get('generator')))
images={n:{'dimensions':list(Image.open(io.BytesIO(b)).size),'sha256':sha(b),'bytes':len(b)} for n,b in files.items() if n.endswith('.png')}
print('checks',checks);print('ASSETS',json.dumps(assets,separators=(',',':')));print('IMAGES',json.dumps(images,separators=(',',':')));print('K',dict((x,sum(q['issues'][x] for q in k)) for x in ['numErrors','numWarnings','numInfos','numHints']));print('DEPS', {n:lock['packages']['node_modules/'+n]['version'] for n in ['three','gltf-validator','playwright']});print('blend magic',[ (n, b[:16].hex()) for n,b in files.items() if n.endswith('.blend')]);print('report hashes', {n:sha(files[n]) for n in ['blender-output-khronos.json','blender-output-three.json','package-lock.json']})
