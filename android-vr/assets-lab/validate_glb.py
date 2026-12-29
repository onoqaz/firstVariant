"""Independent strict subset validator for static GLB 2.0 generated in this lab."""
import json, math, struct

def need(condition, message):
    if not condition:
        raise ValueError(message)

def mm(a,b):
    return [sum(a[k*4+r]*b[c*4+k] for k in range(4)) for c in range(4) for r in range(4)]

I=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]

def transform(node):
    if "matrix" in node:
        m=node["matrix"]
        need(len(m)==16 and all(math.isfinite(v) for v in m),"invalid matrix")
        return m
    x,y,z,w=node.get("rotation",[0,0,0,1])
    t=node.get("translation",[0,0,0])
    s=node.get("scale",[1,1,1])
    need(all(math.isfinite(v) for v in [x,y,z,w,*t,*s]),"nonfinite TRS")
    need(abs(x*x+y*y+z*z+w*w-1)<.001,"non-unit rotation")
    r=[1-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,
       2*x*y-2*z*w,1-2*x*x-2*z*z,2*y*z+2*x*w,0,
       2*x*z+2*y*w,2*y*z-2*x*w,1-2*x*x-2*y*y,0,*t,1]
    return [v*s[i//4] if i<12 else v for i,v in enumerate(r)]

def validate(path,spec):
    data=path.read_bytes()
    need(20<=len(data)<=10_000_000,"GLB size")
    magic,version,size=struct.unpack_from("<4sII",data)
    need((magic,version,size)==(b"glTF",2,len(data)),"GLB header")
    chunks={}; p=12
    while p<len(data):
        need(p+8<=len(data),"chunk header")
        n,kind=struct.unpack_from("<I4s",data,p); p+=8
        need(n%4==0 and p+n<=len(data) and kind not in chunks,"chunk bounds/type")
        chunks[kind]=data[p:p+n]; p+=n
    need(b"JSON" in chunks and b"BIN\0" in chunks,"missing JSON/BIN")
    g=json.loads(chunks[b"JSON"]); buf=chunks[b"BIN\0"]
    need(g["asset"]["version"]=="2.0","asset version")
    need(len(g["buffers"])==1 and "uri" not in g["buffers"][0] and g["buffers"][0]["byteLength"]<=len(buf),"embedded buffer required")
    need(not g.get("skins") and not g.get("animations"),"static asset expected")
    def acc(i,kind):
        a=g["accessors"][i]; v=g["bufferViews"][a["bufferView"]]
        need(not a.get("sparse") and v["buffer"]==0 and a["type"]==kind,"unsupported accessor")
        component=a["componentType"]
        need(component in (5126,5121,5123,5125),"component type")
        fmt={5126:"f",5121:"B",5123:"H",5125:"I"}[component]
        k={"VEC3":3,"SCALAR":1}[kind]; fmt="<"+fmt*k
        element=struct.calcsize(fmt); stride=v.get("byteStride",element)
        b=v.get("byteOffset",0); offset=b+a.get("byteOffset",0); count=a["count"]
        need(isinstance(count,int) and 0<count<=100000 and stride>=element and offset>=b and offset+(count-1)*stride+element<=b+v["byteLength"]<=g["buffers"][0]["byteLength"],"accessor out of bounds")
        return component,[struct.unpack_from(fmt,buf,offset+j*stride) for j in range(count)]
    lo=[math.inf]*3; hi=[-math.inf]*3; names=set(); triangles=0; visited=set()
    def walk(i,parent,stack):
        nonlocal triangles
        need(i not in stack and i not in visited,"cyclic or duplicate node")
        visited.add(i)
        node=g["nodes"][i]; m=mm(parent,transform(node))
        if "mesh" in node:
            names.add(node.get("name",""))
            for prim in g["meshes"][node["mesh"]]["primitives"]:
                need(prim.get("mode",4)==4,"not triangle list")
                c,positions=acc(prim["attributes"]["POSITION"],"VEC3")
                need(c==5126,"positions must be float")
                if "indices" in prim:
                    c,raw=acc(prim["indices"],"SCALAR")
                    need(c in (5121,5123,5125),"indices type")
                    indices=[x[0] for x in raw]
                else: indices=list(range(len(positions)))
                need(len(indices)%3==0 and all(0<=j<len(positions) for j in indices),"bad triangle indices")
                triangles+=len(indices)//3
                for position in positions:
                    need(all(math.isfinite(v) for v in position),"non-finite vertex")
                for j in set(indices):
                    x,y,z=positions[j]
                    q=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]
                    need(all(math.isfinite(v) for v in q),"nonfinite world vertex")
                    for axis in range(3):lo[axis]=min(lo[axis],q[axis]);hi[axis]=max(hi[axis],q[axis])
        for child in node.get("children",[]): walk(child,m,stack|{i})
    for root in g["scenes"][g.get("scene",0)]["nodes"]:walk(root,I,set())
    need(0<triangles<=spec["maxTriangles"],"empty or triangle budget exceeded")
    bounds=[hi[i]-lo[i] for i in range(3)]; deviations=[abs(bounds[i]-spec["size"][i]) for i in range(3)]
    need(all(d<=max(.0002,s*.005) for d,s in zip(deviations,spec["size"])),"dimension error: "+str(bounds))
    need(abs(lo[1])<=.0002 and abs(lo[0]+hi[0])<=.0002 and abs(lo[2]+hi[2])<=.0002,"incorrect root origin")
    missing=set(spec["parts"])-names
    need(not missing,"missing semantic named nodes: "+str(sorted(missing)))
    for name,point in spec["anchors"].items():
        need(all(lo[i]-.0003<=point[i]<=hi[i]+.0003 for i in range(3)),"anchor outside bounds: "+name)
    return {"triangles":triangles,"bytes":len(data),"min":lo,"max":hi,"size":bounds,"maxDimensionErrorMm":max(deviations)*1000,"nodes":sorted(names)}
