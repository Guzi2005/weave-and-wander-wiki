"""Build the Lhasa outfit in the Wiki mannequin's front (+Z), with separate garment meshes."""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public/assets/models"
parts = []
materials = [("Turquoise silk", [.023, .36, .47]), ("Folded silk", [.038, .44, .55]),
             ("Ink wool", [.024, .027, .039]), ("Woven sash", [.038, .042, .058])]


def panel(name, material, columns, rows, sample):
    points = [sample(i / columns, j / rows) for j in range(rows + 1) for i in range(columns + 1)]
    faces = []
    for j in range(rows):
        for i in range(columns):
            a = j * (columns + 1) + i
            faces.extend([a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1])
    parts.append((name, material, points, faces))


def shell(name, material, rings, fold=0):
    def sample(u, v):
        angle = u * math.tau
        t = v * (len(rings) - 1)
        i = min(int(t), len(rings) - 2)
        y, rx, rz, x = [a + (b - a) * (t - i) for a, b in zip(rings[i], rings[i + 1])]
        ripple = 1 + fold * (1-v)**2 * math.cos(9*angle + .5*v)
        if name=="LhasaShirtBody" and math.cos(angle)>0:
            opening=max(0,1-abs(math.sin(angle))/.88)
            y-=.17*opening*max(0,(v-.54)/.46)
        return (x + rx*ripple*math.sin(angle), y, rz*ripple*math.cos(angle))
    panel(name, material, 80, len(rings)-1, sample)


shell("LhasaShirtBody", 0, [(1.22,.236,.179,0),(1.53,.254,.182,0),(1.76,.263,.18,0),
                            (1.88,.225,.142,0),(1.935,.115,.098,0),(1.985,.108,.094,0)])
for sign, side in [(-1,"Right"),(1,"Left")]:
    shell("LhasaShirtSleeve"+side,0,[(1.035,.12,.141,sign*.35),(1.08,.124,.144,sign*.346),
          (1.28,.118,.135,sign*.325),(1.52,.115,.133,sign*.294),
          (1.72,.107,.131,sign*.244),(1.83,.085,.11,sign*.201),(1.88,.05,.075,sign*.188)],.025)

# The outer dress is sleeveless. Both arm openings and the neckline are cut into the bodice.
def bodice(u,v):
    a=u*math.tau
    x,z=math.sin(a),math.cos(a)
    front=z>0
    shoulder=math.exp(-((abs(x)-.65)/.30)**2)
    top=(1.77+.132*min(1,abs(x)/.56)-.20*max(0,(abs(x)-.77)/.23) if front else 1.85+.05*shoulder-.14*max(0,(abs(x)-.77)/.23))
    rx=.275+.007*math.sin(v*math.pi)-.006*v
    rz=.207+.003*math.sin(v*math.pi)-.008*v
    return (rx*x,1.31+(top-1.31)*v,rz*z)
panel("LhasaSkirtBodice",2,100,16,bodice)
for sign in [-1,1]:
    def strap(u,v):
        x=.108+.115*u
        a=math.asin(x/.269)
        front=bodice((sign*a/math.tau)%1,1)
        back=bodice(((math.pi-sign*a)/math.tau)%1,1)
        return (sign*x,front[1]*(1-v)+back[1]*v+.029*math.sin(v*math.pi),front[2]*(1-v)+back[2]*v)
    panel("LhasaSkirtShoulder"+str(sign),2,10,12,strap)

shell("LhasaSkirtWrap",2,[(.085,.377,.293,0),(.18,.373,.288,0),(.57,.334,.256,0),
                          (.98,.311,.226,0),(1.13,.314,.224,0),(1.35,.267,.198,0)],.025)
# Fold of the overlapping skirt panel, descending from the side of the waist.
def wrap_edge(u,v):
    angle=.83-.32*v+(u-.5)*.044
    rx=.273+.102*v**.65
    rz=.205+.088*v**.65
    return (rx*math.sin(angle),1.30-1.21*v,(rz+.003*math.sin(math.pi*u))*math.cos(angle))
panel("LhasaSkirtOverlap",2,5,32,wrap_edge)
shell("LhasaSash",3,[(1.285,.28,.206,0),(1.304,.282,.210,0),(1.344,.28,.21,0),
                      (1.368,.274,.205,0)])
panel("LhasaSashEnd",3,4,14,lambda u,v:(.21+.048*u+.025*v,1.345-.22*v,.143-.03*u+.026*math.sin(v*2)))

# Turn the shirt collar over the outer neckline. The long leaf runs from
# viewer-right at the neck to viewer-left at the chest and overlaps the short leaf.
for long in [False,True]:
    def lapel(u,v):
        neck=.083 if long else -.083
        end=-.117 if long else -.006
        ytop=1.99
        yend=1.57 if long else 1.789
        x=neck*(1-v)+end*v+(u-.5)*(.073+.057*v)
        y=ytop*(1-v)+yend*v+(u-.5)*(.01+.03*v)*(1 if long else -1)
        z=.086+.146*math.sin(min(1,v*(2.6 if long else 1.35))*math.pi/2)
        return (x,y,z+.008*math.sin(u*math.pi)+(.019 if long else 0))
    panel("LhasaShirtFold"+("Outer" if long else "Inner"),1,8,30,lapel)
panel("LhasaShirtBackCollar",1,32,4,lambda u,v:(
    (.084+.031*v)*math.cos(math.pi*u),1.989-.06*v,
    .080-(.18+.014*v)*math.sin(math.pi*u)))


def export(path, selection):
    blob=bytearray()
    doc={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],
         "materials":[{"name":n,"doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":c+[1],
          "metallicFactor":0,"roughnessFactor":.86}} for n,c in materials],"accessors":[],"bufferViews":[]}
    def accessor(data,code,kind,components):
        while len(blob)%4: blob.append(0)
        start=len(blob)
        blob.extend(struct.pack("<"+str(len(data))+code,*data))
        view=len(doc["bufferViews"])
        doc["bufferViews"].append({"buffer":0,"byteOffset":start,"byteLength":len(blob)-start})
        a={"bufferView":view,"componentType":5126 if code=="f" else 5123,"count":len(data)//components,"type":kind}
        if kind=="VEC3":
            a.update(min=[min(data[i::3]) for i in range(3)],max=[max(data[i::3]) for i in range(3)])
        doc["accessors"].append(a)
        return len(doc["accessors"])-1
    for name,mat,points,faces in selection:
        normals=[[0.,0.,0.] for _ in points]
        for i in range(0,len(faces),3):
            a,b,c=faces[i:i+3]
            e=[points[b][k]-points[a][k] for k in range(3)]
            f=[points[c][k]-points[a][k] for k in range(3)]
            for k in range(3):
                val=e[(k+1)%3]*f[(k+2)%3]-e[(k+2)%3]*f[(k+1)%3]
                for j in [a,b,c]: normals[j][k]+=val
        pos=accessor([v for p in points for v in p],"f","VEC3",3)
        norm=accessor([v/(math.hypot(*n) or 1) for n in normals for v in n],"f","VEC3",3)
        idx=accessor(faces,"H","SCALAR",1)
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({"name":name,"mesh":len(doc["meshes"])})
        doc["meshes"].append({"primitives":[{"material":mat,"attributes":{"POSITION":pos,"NORMAL":norm},"indices":idx}]})
    while len(blob)%4: blob.append(0)
    doc["buffers"]=[{"byteLength":len(blob)}]
    header=json.dumps(doc,separators=(",",":")).encode()
    header+=b" "*(-len(header)%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(header)+len(blob))+struct.pack("<I4s",len(header),b"JSON")+header+struct.pack("<I4s",len(blob),b"BIN\0")+blob)


export(ROOT/"lhasa_bola.glb",parts)
for kind in ["Shirt","Skirt","Sash"]:
    export(ROOT/("lhasa_"+kind.lower()+".glb"),[p for p in parts if p[0].startswith("Lhasa"+kind)])
