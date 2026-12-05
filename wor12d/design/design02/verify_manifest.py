"""Verify pinned direct GLB bytes and manifest without external packages. Python 3.10+."""
import hashlib,json,struct,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
M=json.loads((ROOT/'asset-manifest.json').read_text(encoding='utf8'))
def require(c,msg):
    if not c: raise ValueError(msg)
def main():
    for a in M['assets']:
        p=ROOT/'glb'/Path(a['path']).name
        b=p.read_bytes()
        require(len(b)==a['bytes'],str(p)+' size')
        require(hashlib.sha256(b).hexdigest()==a['sha256'],str(p)+' SHA256')
        require(hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()==a['gitBlobSha'],str(p)+' git blob')
        magic,version,length,jlen,jtype=struct.unpack_from('<5I',b)
        require((magic,version,length,jtype)==(0x46546c67,2,len(b),0x4e4f534a),str(p)+' GLB header')
        g=json.loads(b[20:20+jlen]); blen,btype=struct.unpack_from('<2I',b,20+jlen)
        require(btype==0x004e4942 and blen==len(b)-28-jlen,str(p)+' binary chunk')
        lo=[float('inf')]*3;hi=[-float('inf')]*3;tri=0;prims=0
        for mesh in g['meshes']:
            for pr in mesh['primitives']:
                prims+=1; ac=g['accessors'][pr['attributes']['POSITION']];bv=g['bufferViews'][ac['bufferView']]
                require(ac['componentType']==5126 and ac['type']=='VEC3' and 'byteStride' not in bv,str(p)+' positions')
                off=28+jlen+bv.get('byteOffset',0)+ac.get('byteOffset',0)
                for k in range(ac['count']):
                    xyz=struct.unpack_from('<3f',b,off+12*k)
                    lo=[min(x,y) for x,y in zip(lo,xyz)];hi=[max(x,y) for x,y in zip(hi,xyz)]
                tri+=g['accessors'][pr['indices']]['count']//3
        require(lo==a['boundsMeters']['min'] and hi==a['boundsMeters']['max'],str(p)+' bounds')
        require(tri==a['triangles'] and prims==a['primitiveCount'],str(p)+' geometry count')
        require(g['materials']==a['materials'],str(p)+' materials')
        require(g['nodes'][0]['extras']['footprint']==[a['footprintCells']['width'],a['footprintCells']['depth']],str(p)+' footprint')
        print('PASS',a['assetId'],len(b),tri)
    print('Manifest identity checks PASS; NOT a Khronos/Blender/Three.js test.')
if __name__=='__main__':main()
