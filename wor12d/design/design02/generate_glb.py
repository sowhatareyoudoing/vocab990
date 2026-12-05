"""Dependency-free direct GLB generation, independent of Blender. Python 3.10+."""
import json, struct, math, hashlib, sys, base64
from pathlib import Path
ROOT=Path(__file__).resolve().parent
SPEC=json.loads((ROOT/'modules.json').read_text(encoding='utf8'))
FACES=[((1,0,0),(0,1,0),(0,0,1)),((-1,0,0),(0,0,1),(0,1,0)),((0,1,0),(0,0,1),(1,0,0)),((0,-1,0),(1,0,0),(0,0,1)),((0,0,1),(1,0,0),(0,1,0)),((0,0,-1),(0,1,0),(1,0,0))]
checks=0
def check(condition,message):
    global checks
    if not condition: raise ValueError(message)
    checks+=1

def linear(h):
    rgb=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4 for s in rgb]

def generate(m):
    sx,sz=m['size']; boxes=m['boxes']; name=m['id']
    g=dict(asset=dict(version='2.0',generator='WOR12D direct GLB v0.2.1'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0,extras=dict(footprint=m['size']))],meshes=[dict(primitives=[])],materials=[],buffers=[],bufferViews=[],accessors=[])
    buf=bytearray()
    for b in boxes:
        check(all(math.isfinite(n) and n>=0 and n*4==round(n*4) for n in b[:6]) and all(n>0 for n in b[3:6]) and b[0]+b[3]<=sx*4 and b[2]+b[5]<=sz*4 and b[6] in SPEC['palette'],name+' box')
    def ac(arr,ct,ty,n,lo,hi,target):
        buf.extend(b'\0'*(-len(buf)%4)); off=len(buf); fmt='f' if ct==5126 else 'H'; buf.extend(struct.pack('<'+fmt*len(arr),*arr)); bv=len(g['bufferViews']);g['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(buf)-off,target=target)); a=dict(bufferView=bv,componentType=ct,count=n,type=ty)
        if lo is not None:a.update(min=lo,max=hi)
        g['accessors'].append(a);return len(g['accessors'])-1
    for mat in dict.fromkeys(b[6] for b in boxes):
        p=[];n=[];idx=[]
        for x,y,z,w,h,d,k in boxes:
            if k!=mat:continue
            c=(x+w/2-sx*2,y+h/2,z+d/2-sz*2); dim=(w,h,d)
            for normal,u,v in FACES:
                j=len(p)//3
                for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    p.extend(c[i]+(normal[i]+s*u[i]+t*v[i])*dim[i]/2 for i in range(3));n.extend(normal)
                idx.extend([j,j+1,j+2,j,j+2,j+3])
        lo=[min(p[i::3]) for i in range(3)];hi=[max(p[i::3]) for i in range(3)]
        check(max(idx)<len(p)//3,name+' index');pi=ac(p,5126,'VEC3',len(p)//3,lo,hi,34962);ni=ac(n,5126,'VEC3',len(n)//3,None,None,34962);ii=ac(idx,5123,'SCALAR',len(idx),[min(idx)],[max(idx)],34963)
        rgb=linear(SPEC['palette'][mat]);material=dict(name=mat,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],metallicFactor=.45 if mat in ('titanium','white') else 0,roughnessFactor=.65))
        if mat in ('cyan','amber'):material['emissiveFactor']=[v*.6 for v in rgb]
        g['materials'].append(material);g['meshes'][0]['primitives'].append(dict(attributes=dict(POSITION=pi,NORMAL=ni),indices=ii,material=len(g['materials'])-1))
    buf.extend(b'\0'*(-len(buf)%4));g['buffers']=[dict(byteLength=len(buf))];check(all(v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=len(buf) for v in g['bufferViews']),name+' buffer')
    j=json.dumps(g,separators=(',',':'),ensure_ascii=True).encode();j+=b' '*(-len(j)%4);out=struct.pack('<III',0x46546c67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf
    check(struct.unpack_from('<I',out,8)[0]==len(out),name+' header')
    aa=[g['accessors'][p['attributes']['POSITION']] for p in g['meshes'][0]['primitives']];lo=[min(a['min'][i] for a in aa) for i in range(3)];hi=[max(a['max'][i] for a in aa) for i in range(3)]
    check(lo==[-sx*2,0,-sz*2] and hi[0]==sx*2 and hi[2]==sz*2,name+' pivot')
    for q in range(4):
        pts=[(x,z) for x in [lo[0],hi[0]] for z in [lo[2],hi[2]]];rot=[(x,z) if q==0 else (z,-x) if q==1 else (-x,-z) if q==2 else (-z,x) for x,z in pts];w,d=(sz,sx) if q%2 else (sx,sz);check(min(x for x,z in rot)==-w*2 and max(x for x,z in rot)==w*2 and min(z for x,z in rot)==-d*2 and max(z for x,z in rot)==d*2,name+' rotation')
    return out,dict(id=name,boxes=len(boxes),triangles=len(boxes)*12,primitives=len(g['materials']),bytes=len(out),bounds=[lo,hi],sha256=hashlib.sha256(out).hexdigest())

def main():
    dest=ROOT/'glb';dest.mkdir(exist_ok=True);stats=[];models=SPEC['models']+[SPEC['baseline']]
    for m in models:
        out,stat=generate(m);(dest/(m['id']+'.glb')).write_bytes(out);stats.append(stat)
    occupied=set();board=SPEC['board'];lookup={m['id']:m for m in models}
    for i,x,z in SPEC['placements']:
        w,d=lookup[i]['size']
        for a in range(x,x+w):
            for b in range(z,z+d):check(0<=a<board[0] and 0<=b<board[1] and (a,b) not in occupied,'board collision');occupied.add((a,b))
    report=dict(checks=checks,assets=stats,notes='Direct GLB generation, not Blender export. Primitives are single-pass draw call estimates, not renderer measurements.')
    (ROOT/'validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
if __name__=='__main__':main()
