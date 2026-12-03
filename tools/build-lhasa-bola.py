"""Build the Lhasa outfit in the Wiki mannequin's front (+Z), with separate garment meshes."""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public/assets/models"
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector

recipe=json.loads((ROOT/"lhasa-recipe.json").read_text(encoding="utf-8-sig"))
dims=recipe["parameters"]
parts = []
materials = list(zip(["Turquoise silk","Turned silk","Ink wool","Woven sash"],recipe["palette"]))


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
        return (x + rx*ripple*math.sin(angle), y, rz*ripple*math.cos(angle))
    panel(name, material, 80, len(rings)-1, sample)


# The avatar exports its bind-pose vertices in mannequin coordinates.
# Read only the skin surfaces used as the fitting form, never the costume.
def mannequin_form(names):
    raw=(ROOT/"mosuo_ensemble.glb").read_bytes()
    size=struct.unpack_from("<I",raw,12)[0]
    doc=json.loads(raw[20:20+size])
    data=memoryview(raw)[28+size:]
    def values(index):
        a=doc["accessors"][index]
        view=doc["bufferViews"][a["bufferView"]]
        fmt="<"+{"SCALAR":"","VEC3":"3"}[a["type"]]+{5123:"H",5125:"I",5126:"f"}[a["componentType"]]
        start=view.get("byteOffset",0)+a.get("byteOffset",0)
        stride=view.get("byteStride",struct.calcsize(fmt))
        return [struct.unpack_from(fmt,data,start+i*stride) for i in range(a["count"])]
    verts=[];faces=[]
    for node in doc["nodes"]:
        if node.get("name") not in names:continue
        for prim in doc["meshes"][node["mesh"]]["primitives"]:
            base=len(verts)
            verts.extend(values(prim["attributes"]["POSITION"]))
            indices=[v[0]+base for v in values(prim["indices"])]
            faces.extend(zip(indices[::3],indices[1::3],indices[2::3]))
    return BVHTree.FromPolygons(verts,faces,all_triangles=True)

form=mannequin_form({"Neck","MannequinTorso"})
arms=mannequin_form({"ArmMannequin","ArmMannequin2","Mitten","Mitten2","ArmMannequinThumb","ArmMannequinThumb2"})


def fit_skin(x,y,z,clearance):
    hit=form.ray_cast(Vector((x,y,.6)),Vector((0,0,-1)),1.2)[0]
    return max(z,hit.z+clearance) if hit else z


# A continuous shoulder surface runs from front waist over the shoulder to
# back waist. The shirt and dress share the same block and differ by ease.
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)


def upper(u,v,sign,dress):
    a=v*math.pi
    h=math.sin(a)
    # Open the neckline only above the crossing, and open the armhole
    # from underarm to shoulder. Both remaining straps follow the same dome.
    inner=(.102 if dress else .084)*smooth((h-(.68 if v<.5 and dress else .86))/.23)
    outer=.277-.038*smooth((h-.58)/.42)
    x=inner+(outer-inner)*math.sin(u*math.pi/2)
    y=1.303+h*(.641-dims["肩端下落 / x"]*.6*(x/.245)**1.65)
    z=(.20+.021*h)*math.cos(a)*math.sqrt(max(.045,1-(x/.285)**2))
    # Close the side seam below the armhole.
    z*=1-smooth((u-.85)/.15)*(1-smooth((h-.53)/.27))
    if not dress:
        x*=.966
        z*=.955
        y-=.008*h
    if v<.5:
        z=fit_skin(sign*x,y,z,.010 if dress else .004)
    else:
        # The back block must also clear the shoulder blades. Raise the
        # centre back of the dress to the collar stand and close the opening.
        if dress:
            fill=smooth((v-.5)/.095)
            x-=inner*fill*(1-math.sin(u*math.pi/2))
            y+=.048*fill*h**6*(1-u)**2
        hit=form.ray_cast(Vector((sign*x,y,-.6)),Vector((0,0,1)),1.2)[0]
        if hit:z=min(z,hit.z-(.014 if dress else .004))
    return sign*x,y,z


for sign,side in [(-1,"Right"),(1,"Left")]:
    for dress in [False,True]:
        panel(("LhasaSkirtBodice" if dress else "LhasaShirtBody")+side,
              2 if dress else 0,32,80,lambda u,v:upper(u,v,sign,dress))
    rings=[(1.04,.131,.130,.309),(1.20,.126,.123,.294),(1.52,.110,.114,.240),
           (1.71,.094,.108,.205),(1.80,.081,.096,.207),(1.849,.053,.074,.202),(1.868,.014,.029,.200)]
    sections=[]
    for row in range(83):
        y=1.04+.828*row/82
        a,b=next((a,b) for a,b in zip(rings,rings[1:]) if y<=b[0]+1e-6)
        rx,rz,cx=[lo+(hi-lo)*(y-a[0])/(b[0]-a[0]) for lo,hi in zip(a[1:],b[1:])]
        center=Vector((sign*cx,y,.013))
        # Fit the entire sleeve section so the thumb does not emboss the cloth.
        ease=1
        for column in range(64):
            angle=column*math.tau/64
            offset=Vector((rx*math.sin(angle),0,rz*math.cos(angle)))
            radial=offset.normalized()
            hit=arms.ray_cast(center+radial*.26,-radial,.26)[0]
            if hit:ease=max(ease,((hit-center).dot(radial)+.013)/offset.length)
        sections.append((center,rx*ease,rz*ease))
    def sleeve(u,v):
        center,rx,rz=sections[round(v*82)]
        return tuple(center+Vector((rx*math.sin(u*math.tau),0,rz*math.cos(u*math.tau))))
    panel("LhasaShirtSleeve"+side,0,64,82,sleeve)

# One wrapped panel with a narrow overlap, avoiding a seam floating over a tube.
def skirt(u,v):
    a=.86+u*(math.tau+.23)-.17*(1-v)
    ease=(1-v)**.86
    rx=.265+(dims["裙摆半宽 / x"]*.6-.265)*ease
    rz=.192+.096*ease
    overlap=.006*smooth((u-.91)/.09)
    fold=.004*ease*math.cos(7*a+.3*v)
    return ((rx+fold+overlap)*math.sin(a),.085+1.245*v,(rz+fold+overlap)*math.cos(a))
panel("LhasaSkirtWrap",2,120,28,skirt)
belt_width=.6*dims["腰带宽 / x"]
shell("LhasaSash",3,[(1.30,.286,.217,0),(1.31,.287,.218,0),
                      (1.30+belt_width,.286,.217,0)])
panel("LhasaSashEnd",3,6,20,lambda u,v:(
    .249+.018*u+.014*v,1.36-.195*v,.207*math.sqrt(max(.02,1-((.249+.018*u)/.282)**2))+.006))

# In Blender, drape both folded leaves onto the already assembled chest.
# Cast from the front in glTF coordinates. Include the underlap when fitting
# the outer leaf, so the crossing has exactly one cloth thickness of relief.
def surface_tree(selection):
    verts=[];tris=[]
    for _,_,pts,idx in selection:
        start=len(verts);verts.extend(pts)
        tris.extend(tuple(start+i for i in idx[j:j+3]) for j in range(0,len(idx),3))
    return BVHTree.FromPolygons(verts,tris,all_triangles=True)


def depth_at(tree,x,y):
    hit=tree.ray_cast(Vector((x,y,.60)),Vector((0,0,-1)),1.2)[0]
    return hit.z if hit else 0


def collar_root(u,sign):
    return (sign*(.089+.035*u),1.986-.047*u,.014+.030*u)


def back_collar(v,u):
    x,y,z=collar_root(u,1)
    # Match the turned leaves at the two ends before sweeping behind the neck.
    front=fit_skin(x,y,z,.006)
    return (x*math.cos(math.pi*v),y-.026*u*math.sin(math.pi*v),front-(front+.102+.026*u)*math.sin(math.pi*v))
panel("LhasaShirtBackCollar",1,48,12,back_collar)
# The inner collar stand joins the shirt around the back of the neck.
# It folds out over the shoulder; its lower edge is sewn inside the shirt.
def collar_stand(v,u):
    x,y,z=back_collar(v,0)
    return x*(1+.18*u),y-.091*u,z*(1+.07*u)
panel("LhasaShirtCollarStand",0,48,8,collar_stand)
for long in [False,True]:
    tree=surface_tree(parts)
    sign=1 if long else -1
    def lapel(u,v):
        x0,y0,z0=collar_root(u,sign)
        width=dims["长领片宽 / x"]*.6
        x1=(-.115 if long else -.018)+sign*(u-.5)*width
        y1=(1.575 if long else 1.755)-sign*(u-.5)*.033
        x=x0+(x1-x0)*v
        y=y0+(y1-y0)*v
        # The turn follows the neck around to the front, then follows the
        # garment surface. No planar patch spans the neck-to-chest hollow.
        neck=z0+.077*math.sin(min(1,v*5)*math.pi/2)*(1-smooth((v-.1)/.35))
        clearance=.0022+.0016*math.sin(math.pi*u)
        z=fit_skin(x,y,max(neck,depth_at(tree,x,y)+clearance),clearance+.003)
        return x,y,z
    panel("LhasaShirtFold"+("Outer" if long else "Inner"),1,16,90,lapel)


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


# Save editable smooth garment parts in Blender coordinates (+Z up).
def save_blender_scene():
    scene=bpy.data.scenes.new("拉萨服 · 博拉")
    bpy.context.window.scene=scene
    mats=[]
    for name,color in materials:
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*color,1)
        mats.append(mat)
    for name,mat,pts,idx in parts:
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(x,-z,y) for x,y,z in pts],[],[idx[i:i+3] for i in range(0,len(idx),3)])
        mesh.materials.append(mats[mat])
        mesh.update()
        for face in mesh.polygons:face.use_smooth=True
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
    from mathutils import Euler
    for area in bpy.context.screen.areas:
        if area.type=="VIEW_3D":
            view=area.spaces.active
            view.shading.color_type="MATERIAL"
            view.overlay.show_overlays=False
            view.region_3d.view_rotation=Euler((math.radians(85),0,math.radians(10))).to_quaternion()
            view.region_3d.view_distance=3.7
            view.region_3d.view_location=(0,0,1.04)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"lhasa_bola.blend"),compress=True)

save_blender_scene()
