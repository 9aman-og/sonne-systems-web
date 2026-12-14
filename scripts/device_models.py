"""Build local interactive meshes from released GLBs and two form studies.
Run with Python 3.12 and numpy. Coordinates are in millimeters until quantization.
These surface models are for inspection. They carry no electronics or fit claim.
"""
from pathlib import Path
import json
import gzip
import math
import struct

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/engineering"
GRAY = [.23,.26,.30,1]
GRAPHITE = [.12,.14,.17,1]
BRIGHT = [.87,.88,.91,1]
COPPER = [1,.56,.32,1]


def rotation(q):
    x,y,z,w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])


def glb(filename):
    buf = (ROOT / "releases/hardware" / filename).read_bytes()
    size = struct.unpack_from("<I",buf,12)[0]
    doc = json.loads(buf[20:20+size])

    def fetch(k):
        a=doc["accessors"][k]
        view=doc["bufferViews"][a["bufferView"]]
        dt=np.dtype({5126:"<f4",5123:"<u2",5125:"<u4",5121:"u1"}[a["componentType"]])
        n=3 if a["type"]=="VEC3" else 1
        start=28+size+view.get("byteOffset",0)+a.get("byteOffset",0)
        return np.ndarray((a["count"],n), dt, buffer=buf,offset=start,
                          strides=(view.get("byteStride",dt.itemsize*n),dt.itemsize))

    def visit(idx,R,T):
        node=doc["nodes"][idx]
        assert "matrix" not in node and "scale" not in node
        t=T+R@node.get("translation",[0,0,0])
        r=R@rotation(node.get("rotation",[0,0,0,1]))
        if "mesh" in node:
            verts,norms,tris=[],[],[]
            offset=0
            for prim in doc["meshes"][node["mesh"]]["primitives"]:
                assert prim.get("mode",4)==4
                # Exclude the unlit UI texture from the mechanical assembly.
                if "NORMAL" not in prim["attributes"]:
                    continue
                p=fetch(prim["attributes"]["POSITION"])
                verts.append((p@r.T+t)*1000)
                norms.append(fetch(prim["attributes"]["NORMAL"])@r.T)
                tris.append(fetch(prim["indices"]).reshape(-1,3).astype(int)+offset)
                offset+=len(p)
            if not verts:
                return
            factor=doc["materials"][prim["material"]]["pbrMetallicRoughness"]["baseColorFactor"]
            yield node["name"],[max(.12,c**.5) for c in factor[:3]]+[factor[3]],np.vstack(verts),np.vstack(norms),np.vstack(tris)
        for child in node.get("children",[]):
            yield from visit(child,r,t)
    for index in doc["scenes"][doc["scene"]]["nodes"]:
        yield from visit(index,np.eye(3),np.zeros(3))


def surface(name,color,fn,n=64,m=28):
    u,v=np.meshgrid(np.arange(n)*math.tau/n,np.linspace(0,1,m+1))
    xyz=np.stack(fn(u,v),axis=-1)
    a=np.roll(xyz,-1,axis=1)-np.roll(xyz,1,axis=1)
    b=np.gradient(xyz,axis=0)
    normal=np.cross(a,b)
    normal/=np.maximum(1e-10,np.linalg.norm(normal,axis=-1,keepdims=True))
    triangles=[]
    for i in range(m):
        for j in range(n):
            k=i*n+j
            l=i*n+(j+1)%n
            triangles.extend([[k,l,k+n],[k+n,l,l+n]])
    return name,color,xyz.reshape(-1,3),normal.reshape(-1,3),np.asarray(triangles)


def shell(name,color,x,y,z,rx,ry,rz):
    def point(u,v):
        t=(v-.5)*(math.pi-.0001)
        return x+rx*np.cos(t)*np.cos(u),y+ry*np.sin(t),z-rz*np.cos(t)*np.sin(u)
    return surface(name,color,point,40,18)


def buds():
    yield shell("Outer case",GRAY,0,0,0,9.5,8,6.5)
    yield shell("Tactile face",GRAPHITE,0,.2,5.4,6.4,5.4,1.6)
    yield shell("Control inset",COPPER,0,-2.5,6.91,1.5,.18,.16)
    yield shell("Tip support",GRAPHITE,-3,0,-6.7,4,4.6,3.4)
    def ring(name,color,z,outer,inner,x):
        def xyz(u,v):
            r=outer+inner*np.cos(v*math.tau)
            return x+r*np.cos(u),r*np.sin(u),z+inner*np.sin(v*math.tau)
        return surface(name,color,xyz)
    yield ring("Removable carrier",BRIGHT,-4.6,5.9,.78,-1.5)
    yield ring("Soft tip",GRAY,-10.3,3.4,1.9,-3)
    yield shell("Acoustic opening",GRAPHITE,-3,0,-10.35,1.55,1.55,.4)
    for i in range(4):
        t=i*math.pi/2
        yield shell("Contact position "+str(i+1),COPPER,-1.5+5.9*math.cos(t),5.9*math.sin(t),-5.28,.9,.9,.3)


def knit():
    def cap(u,v):
        theta=v*1.57
        ripple=1+.008*np.cos(64*u)
        return 99*np.cos(theta)*np.cos(u)*ripple,113*np.sin(theta),-91*np.cos(theta)*np.sin(u)*ripple
    yield surface("Knit shell",GRAY,cap,192,38)
    yield surface("Folded cuff",GRAPHITE,lambda u,v: (103*np.cos(u),-29+44*v,-95*np.sin(u)),128,5)
    yield shell("Rear pocket",GRAPHITE,0,-1,-93,29,19,7)
    yield shell("Front patch",COPPER,0,-4,95,9,6,1.4)
    for i in range(4):
        angle=i*math.pi/2+math.pi/4
        def band(u,v):
            t=.02+v*1.39
            a=angle+.085*np.sin(u)
            return (95+1.6*np.cos(u))*np.cos(t)*np.cos(a),109*np.sin(t),(87+1.6*np.cos(u))*np.cos(t)*np.sin(a)
        yield surface("Liner band "+str(i+1),BRIGHT,band,16,28)
        for j in range(4):
            t=.13+.35*j
            yield shell("Position %02d"%(i*4+j+1),COPPER,92*math.cos(t)*math.cos(angle),106*math.sin(t),84*math.cos(t)*math.sin(angle),6,6,6)


def build(name,parts):
    parts=list(parts)
    scale=30000/max(np.abs(v).max() for _,_,v,_,_ in parts)
    header=[]
    data=bytearray()
    for label,color,v,n,t in parts:
        assert np.isfinite(v).all() and np.isfinite(n).all()
        assert t.min()>=0 and t.max()<len(v)<65536
        header.append([label,color,len(v),t.size])
        data.extend(np.rint(v*scale).astype("<i2").tobytes())
        data.extend(np.rint(np.clip(n,-1,1)*127).astype("i1").tobytes())
        data.extend(t.astype("<u2").tobytes())
    h=json.dumps(header,separators=(",",":")).encode()
    (OUT/(name+".mesh")).write_bytes(gzip.compress(struct.pack("<I",len(h))+h+data,mtime=0))
    print(name,len(parts),"parts")


if __name__=="__main__":
    for model,stem in [("dock","dock"),("view","view"),("locket","locket-screen")]:
        build(model,glb("aero-"+stem+".glb"))
    build("earphones",buds())
    build("beanie",knit())
