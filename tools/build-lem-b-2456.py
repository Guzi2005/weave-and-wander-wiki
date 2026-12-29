"""Gėlių staliukas, LEM B 2456. Blender 4.2 -b -P tools/build-lem-b-2456.py
Millimetres, X across wings, D towards the viewer, Z up. The museum gives
height and width. Fit the other dimensions to LIMIS image 1282547988.
"""
from math import sin, cos, pi, hypot
from pathlib import Path
from tempfile import TemporaryDirectory
import bmesh
import bpy
import numpy as np
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2456.glb'
rng = np.random.default_rng(2456)


def timber(n, tray=None):
    # Long grain along U. Board joins and water marks have their own coordinates.
    y,x = np.mgrid[0:n,0:n].astype('f')/n

    def noise(w,h):
        grid = rng.standard_normal((h+1,w+1),dtype='f')
        X,Y = x*w,y*h
        i,j = X.astype('i'),Y.astype('i')
        u,v = X-i,Y-j
        u,v = u*u*(3-2*u),v*v*(3-2*v)
        return (grid[j,i]*(1-u)+grid[j,i+1]*u)*(1-v)+(grid[j+1,i]*(1-u)+grid[j+1,i+1]*u)*v

    if tray is not None:
        # Different plank halves. Stains run over the joint.
        seam = [.543,.5,.49,.51][tray]
        stock = y+.21*(y>seam)+.003*noise(4,7)+.0009*noise(12,29)
        coarse = noise(5,9)
        fine = noise(39,61)
        radius = np.hypot(x-.5+.038*tray,y-.51)+.005*noise(14,12)+.003*fine
        ring = [.243,.23,.27,.255][tray]
        tide = np.exp(-((radius-ring)/.021)**2)+.33*np.exp(-((radius-ring-.031)/.009)**2)
        wet = np.clip(.69-2*abs(radius-.2)+coarse*.26+.14*fine,0,1)
        bare = np.clip((noise(13,11)+.46*fine+.24*noise(113,112)-.24)*1.25,0,1)
        shade = (noise(14,390)*10+noise(56,713)*12+6*np.sin(stock*490)
                 +8*noise(3,34)+9*fine+9*coarse-45*wet-tide*[19,35,17,14][tray]+41*bare)
        rgb = [142,117,91]+shade[...,None]*[1,.97,.87]
        rgb -= (bare*.47+wet*.53)[...,None]*[6,1,-3]
    else:
        warp = y+.006*noise(4,12)+.0014*noise(15,41)+.00067*noise(33,84)
        lines = np.sin(1070*warp+noise(5,32)*1.22)
        pores = np.clip((lines-.62)*3,0,1)
        shade = (noise(7,38)*10+noise(18,165)*6+noise(50,1060)*9
                 +noise(129,1522)*10+7*np.sin(warp*3200)-pores*25)
        wear = np.clip(noise(84,123)+.48*noise(160,224)-1.27,0,1)
        rgb = [117,83,58]+shade[...,None]*[1,.8,.58]+wear[...,None]*[39,44,46]
        # Reserve the upper strip of the frame map for the much paler braces.
        band = y>.915
        rgb[band] = [145,94,61]+shade[band,None]*[1.64,1.35,1.13]
    rgb += rng.standard_normal((n,n,1),dtype='f')*11
    for _ in range(n*6):
        i,j = rng.integers(n,size=2)
        phase = rng.uniform(0,2*pi)
        t = np.arange(rng.integers(1,21))
        rgb[(i+t*sin(phase)).astype(int)%n,(j+t*cos(phase)).astype(int)%n] += rng.uniform(-34,77)
    return np.clip(rgb/255,0,1).astype('f')


def material(name,rgb,roughness):
    h,w,_ = rgb.shape
    pixels = np.ones((h,w,4),dtype='f')
    pixels[:,:,:3] = rgb
    image = bpy.data.images.new(name,w,h,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as folder:
        image.filepath_raw = str(Path(folder)/(name+'.jpg'))
        image.file_format = 'JPEG'
        image.save()
        image.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    bsdf = tree.nodes['Principled BSDF']
    tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


wood = material('Stained timber',timber(1792),.53)
boards = [timber(768,i) for i in range(4)]
tops = material('Water marks',np.vstack([np.hstack(pair) for pair in (boards[:2],boards[2:])]),.69)
points,faces,finish = [],[],[]


def piece(rows,axis,tint,bevel=.68,panel=None):
    """Plane and soften only the exposed arrises. Keep the intersecting cuts flat."""
    bm = bmesh.new()
    a,b = [[bm.verts.new(v) for v in ring] for ring in rows]
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(a)):
        bm.faces.new([a[i-1],a[i],b[i],b[i-1]])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=3,profile=.5)
    if axis[2]>800:
        # Keep the pale worn ends and shadow under the apron local to the joint.
        for h in [7,24,513,822,867]:
            bmesh.ops.bisect_plane(bm,geom=list(bm.edges)+list(bm.faces),
                                   plane_co=(0,0,h),plane_no=(0,0,1),dist=.0001)
    bm.normal_update()
    bm.verts.index_update()
    offset = len(points)
    points.extend([tuple(v.co) for v in bm.verts])
    axis = Vector(axis).normalized()
    across = axis.cross(Vector((0,0,1)) if abs(axis.z)<.91 else Vector((0,1,0))).normalized()
    axes = [axis,across,axis.cross(across)]
    center = sum((v.co for v in bm.verts),Vector())/len(bm.verts)
    phase = rng.uniform(.22,.72,2)
    for f in bm.faces:
        faces.append(tuple(offset+v.index for v in reversed(f.verts)))
        n = f.normal
        normal = max(range(3),key=lambda i:abs(n.dot(axes[i])))
        along,transverse = [axes[i] for i in range(3) if normal!=i]
        lip = 1-max(abs(n.dot(ax)) for ax in axes)
        use_top = panel is not None and n.z>.96
        corners = []
        for v in reversed(f.verts):
            x,d,z = v.co
            if use_top:
                i,cx = panel
                u = ((i%2)+.5+d/308)/2
                w = ((i//2)+.5+(x-cx)/308)/2
                color = (1,1,1,1)
            else:
                delta = v.co-center
                u = phase[0]+delta.dot(along)/890 if abs(axis.z)<.92 else .5+delta.dot(along)/961
                w = phase[1]+delta.dot(transverse)/780
                if .5<abs(axis.z)<.85:
                    w = .958+delta.dot(transverse)/940
                value = tint*(1+min(.33,lip*1.62))*(.86 if normal==0 else 1)
                if abs(axis.z)>.92:
                    # The varnish has rubbed away on the outside ridges.
                    value *= (.64 if normal==2 else 1.40)*(.64+.61*z/876)
                    if z>850:
                        value *= .58
                    if z<10:
                        value *= 1.52
                    if lip>.02:
                        value *= 1.67
                if panel is not None:
                    value *= .91
                    if normal==0:
                        # Crosscut ends show the growth bands obliquely.
                        w += delta.dot(along)*.00062
                    if z<min(v[2] for row in rows for v in row)+.6:
                        value *= .5
                elif abs(axis.z)<.05:
                    # Contact shadow immediately below each board.
                    if z>max(v[2] for row in rows for v in row)-.85:
                        value *= .34 if lip<.04 else .15
                    if .35<abs(n.z)<.87 and abs(x)>300:
                        value *= 1.32
                if abs(n.z)>.97 and not use_top:
                    value *= .8
                if lip>.035:
                    value *= 1.16
                buff = .17 if z<10 else 0
                color = (min(1,value+buff),min(1,value*1.08+buff*1.5),min(1,value*1.17+buff*2.5),1)
            corners.append(((u,w),color))
        finish.append((int(use_top),corners))
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    bm.free()


def upright(section,low,high,axis,tint,bevel=.68,panel=None):
    piece([[(x,d,z) for x,d in section] for z in (low,high)],axis,tint,bevel,panel)


def rectangle(a,b,c,d):
    return [(a,c),(b,c),(b,d),(a,d)]


def through(profile,near,far,axis,tint,bevel=.68):
    piece([[(x,d,z) for x,z in profile] for d in (near,far)],axis,tint,bevel)

def leg(z):
    # The leg splays more in X than in depth. The two bearing ends are level.
    return 237-157*z/876,149-71*z/876


X,D = (1,0,0),(0,1,0)
r = 12.8
for s in (-1,1):
    for t in (-1,1):
        rows = []
        for z in (0,876.15):
            x,d = leg(z)
            rows.append(rectangle(s*x-r,s*x+r,t*d-r,t*d+r))
            rows[-1] = [(a,b,z) for a,b in rows[-1]]
        piece(rows,(-s*157,-t*71,876),.48 if s<0 else .44,.92)

    # Mitred skirt below the square cap.
    profile = [(-101.9,102),(101.9,102),(81.9,82),(-81.9,82)]
    upright([(x,d*s) for x,d in profile],876,908.1,X,.58)
    upright([(d*s,x) for x,d in profile],876,908.1,D,.53)

    # Lower perimeter rails terminate at the two inclined inside faces.
    def opening(z,i):
        return leg(z)[i]-r+.16

    through([(sign*opening(z,0),z) for sign,z in [(-1,512),(1,512),(1,532.1),(-1,532.1)]],
            s*105-9.5,s*105+9.5,X,.47)
    piece([[(s*141+a,t*opening(z,1),z) for a,t in [(-10,-1),(-10,1),(10,1),(10,-1)]] for z in (512.1,532.15)],D,.51)

    # One shelf per side, split along the visible plank seam. Its inner edge
    # follows the leg rake. The outer edge is plumb.
    def outside(z):
        return leg(z)[0]+r

    for a,b in ((None,236.8),(237.1,340)):
        piece([[(s*x,d,z) for x,d in rectangle(a or outside(z)-.12,b,-105,105)]
               for z in (660,673)],D,.65,.91,(1 if s<0 else 2,235*s))
    for t in (-1,1):
        # Retain the short vertical land under the lip, sloping end cut,
        # slight break at its heel and then a long flat bearing surface.
        rail = [(outside(660.1)-.2,660.1),(329,660.1),(329,657.4),
                (308.5,640.8),(306.2,639.45),(304,639),(outside(639)-.2,639)]
        through([(s*x,z) for x,z in rail],t*94.5-8,t*94.5+8,X,.59,.66)

        # Saw the brace across at the top and against the sloping leg below.
        # Across-grain thickness 12 mm. Both faces land flush at each joint.
        z0,z1 = 539,554.5
        slope = .91
        brace = [(outside(z)-.2,z) for z in (z0,z1)]
        brace += [(x+slope*(639.14-z),639.14) for x,z in reversed(brace)]
        through([(s*x,z) for x,z in brace],t*97.8-4.25,t*97.8+4.25,(s*slope,0,1),
                (1.0 if s>0 else .70) if t>0 else .42,.43)

# Middle platform with a notch at each corner, behind the two higher wings.
for s in (-1,1):
    plan = [(.14,-113.5),(126,-113.5),(126,-91.5),(139,-91.5),
            (139,91.5),(126,91.5),(126,113.5),(.14,113.5)]
    upright([(s*x,d) for x,d in plan],532,545,D,.66,.95,(3,0))
for a,b in [(-110,9.4),(9.7,110)]:
    upright(rectangle(a,b,-110,110),908,920,D,.74,.96,(0,0))

mesh = bpy.data.meshes.new('LEM B 2456')
mesh.from_pydata((np.array(points)*[.001,-.001,.001]).tolist(),[],faces)
mesh.materials.append(wood)
mesh.materials.append(tops)
mesh.update()
assert not mesh.validate()
mesh.uv_layers.new()
colors = mesh.color_attributes.new(name='Finish',type='FLOAT_COLOR',domain='CORNER')
uv = mesh.uv_layers.active.data
for poly,(mat,corners) in zip(mesh.polygons,finish):
    poly.material_index = mat
    for j,(coord,color) in zip(poly.loop_indices,corners):
        uv[j].uv = coord
        colors.data[j].color = color

obj = bpy.data.objects.new('LEM B 2456',mesh)
bpy.context.collection.objects.link(obj)
obj['referenceViews'] = [1282547988]
obj['limis'] = 'https://www.limis.lt/valuables/e/805307/1282547960'
obj['units'] = 'metres'
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_extras=True,
    export_animations=False,export_image_format='JPEG',export_vertex_color='ACTIVE',export_jpeg_quality=92)
print(target,target.stat().st_size)
