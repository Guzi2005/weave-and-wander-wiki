"""Blender 4.2 LTS, run with -b --factory-startup -P tools/build-lem-b-694.py.
Kėdė, LEM B 694. X across, D towards the viewer, Z up, all dimensions in mm.
Use the two local museum views for measurements only. All textures are generated.
"""
from math import pi, cos, sin, sqrt, hypot
from pathlib import Path
from tempfile import TemporaryDirectory
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

bpy.ops.wm.read_factory_settings(use_empty=True)
target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-694.glb'
rng = np.random.default_rng(694)

# Centres measured on LIMIS bv1/f1 (digital object 1282525653). Rectify the
# seat trapezoid and compensate for the hollow before measuring pitch.
# The five arcs contain nine larger bores each, plus a pentagon and a hub.
large = [
    (-108,-44.2),(-93.7,-64.6),(-75.9,-81.2),(-54.9,-94.8),(-31.5,-103.6),(-79.7,-44.9),
    (-61.8,-63.3),(-38.6,-76.8),(-48.2,-45.7),(25.3,-105.7),(48.6,-98.6),(69.8,-86.1),
    (88.3,-69.5),(104.1,-49.5),(35.2,-79.9),(57.9,-66.9),(77.1,-48.8),(45.4,-48.4),
    (122.6,1.1),(122.9,25.8),(118.8,50.6),(109.8,74.4),(95.6,95.7),(100.5,18.8),
    (75.4,38.9),(96.6,45.2),(86.3,70.2),(51.5,128.9),(27.8,136.5),(2.7,140.8),
    (-21.7,139.9),(-46.8,131.8),(28.7,114.1),(2.4,118.8),(-24.4,115.8),(2.1,95.3),
    (-92.5,101.1),(-107.8,80.6),(-118.3,57.8),(-123,33.6),(-124.3,8.9),(-101.5,25.1),
    (-74.4,43.2),(-96.7,51),(-84.2,74.9),(-1.3,-25.3),(40.4,2.4),(25.8,49.6),
    (-24.1,51.9),(-40.6,4.6),(0.1,16.5),
]
# Ten edges (8+7 bores per point) followed by five sets of three spokes.
small = [
    (-7.2,-108.7),(-10.3,-97.3),(-13.9,-84.7),(-17.6,-72.9),(-20.6,-60.2),(-24.4,-47.3),
    (-27.6,-36.3),(-31.3,-24.5),(-44.1,-23.4),(-56.3,-23.5),(-69.1,-24.1),(-81.4,-23.6),
    (-93.5,-23.2),(-106.4,-22.9),(-118.8,-22.2),(-120.6,-14.8),(-111.1,-7.9),(-101,-1.2),
    (-89,6.8),(-80.7,13.9),(-70.1,20.2),(-59.6,26.6),(-48.2,34),(-52.7,45.3),
    (-56.8,56.7),(-59.8,68.9),(-63.5,80.6),(-67.2,92.6),(-71.6,105.1),(-75.2,117.1),
    (-67.9,121.1),(-57.8,114.4),(-47.8,107.4),(-37.9,99),(-27.7,91.3),(-17.4,83.9),
    (-7.5,76.8),(1.4,68.8),(11.9,77.3),(22.1,84),(32.8,90.8),(42.4,98),
    (52.1,104.2),(62.5,112),(72.3,118.7),(80,114.2),(75.4,102.2),(71.1,91.3),
    (67.3,79.5),(62.6,67.6),(58.6,55.6),(55.1,44.4),(50.2,32.1),(60.1,24.5),
    (69.6,17.7),(79.3,10.1),(89.2,2.1),(99,-5.3),(108.8,-12.5),(118.2,-20.4),
    (116.1,-28.5),(103.8,-28.1),(91.1,-27.7),(79.6,-26.8),(67.1,-26.2),(54.9,-26.6),
    (42.2,-26.5),(30,-26.1),(26.7,-37.8),(22.2,-49.1),(17.9,-60.7),(13.4,-72.6),
    (9.6,-84.8),(5.7,-97.3),(1.3,-108.9),(-22.7,-14.4),(-14.9,-4.6),(-8.4,5.1),
    (22.1,-15.3),(14.8,-5),(8.2,4.8),(-35.9,28.6),(-25,24.9),(-13.1,20.7),
    (13.5,19.8),(25.1,23.4),(37.7,26.9),(0.4,30.5),(0.4,42.5),(0.7,55.3),
]
assert len(large)==51 and len(small)==90


def wood(panel=False):
    n = 1024 if panel else 2048
    y,x = np.mgrid[0:n,0:n].astype(np.float32)/n

    def noise(w,h):
        grid = rng.standard_normal((h+1,w+1),dtype=np.float32)
        X,Y = x*w,y*h
        i,j = X.astype(np.int32),Y.astype(np.int32)
        u,v = X-i,Y-j
        u,v = u*u*(3-2*u),v*v*(3-2*v)
        return (grid[j,i]*(1-u)+grid[j,i+1]*u)*(1-v)+(grid[j+1,i]*(1-u)+grid[j+1,i+1]*u)*v

    # Dark, broad growth bands and narrow longitudinal pores under worn lacquer.
    warp = y+.011*noise(4,9)+.0012*noise(12,24)+.0009*noise(22,82)
    wave = 590*warp+noise(4,20)*.97
    dark = np.clip((np.sin(wave)-.43)*2.8,0,1)
    fibre = noise(41,870)*13+noise(105,1710)*12
    fine = rng.standard_normal((n,n),dtype=np.float32)
    if panel:
        shade = noise(9,18)*10+4*np.sin(460*warp)+fibre*.54+fine*10+noise(27,37)*4
        rgb = np.array([143,109,76])+shade[...,None]*[1,.86,.76]
    else:
        shade = fibre + 12*noise(6,20)+noise(29,201)*8+6*np.sin(3*wave)+fine*12
        rgb = np.array([184,132,79])+shade[...,None]*[1,.87,.65]
        rgb -= (dark*(.86+noise(35,590)*.47))[...,None]*[88,69,43]
        # Reserve a strip of the atlas for the rubbed front apron.
        lost = ((x-.5)/.318)**2+((y-.086)/.033)**2+noise(16,85)*.49+noise(40,240)*.25+fine*.085
        wear = np.clip((1-lost)*9,0,1)*(y<.158)
        rgb += wear[...,None]*([46,54,46]+dark[...,None]*[22,20,13])
    for i in range(n if panel else n*4):
        a,b = rng.integers(n,size=2)
        t = np.arange(rng.integers(2,10 if panel else 22))
        angle = rng.uniform(-pi,pi)
        rgb[(a+t*cos(angle)).astype(int)%n,(b+t*sin(angle)).astype(int)%n] += rng.uniform(-42,76)
    pixels = np.ones((n,n,4),dtype='f')
    pixels[:,:,:3] = np.clip(rgb/255,0,1)
    name = 'Seat' if panel else 'Frame'
    image = bpy.data.images.new(name,n,n,alpha=False)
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
    bsdf = tree.nodes.get('Principled BSDF')
    tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .47 if panel else .43
    return mat


materials = [wood(),wood(True)]
points,faces,finish = [],[],[]


def face(ids,grain,tint,patch=0,smooth=False):
    faces.append(tuple(ids))
    finish.append((grain,tint,patch,smooth))


def loft(rows,grain,tint,patch,closed=False,smooth=True):
    base = len(points)
    n = len(rows[0])
    points.extend(p for row in rows for p in row)
    for j in range(len(rows) if closed else len(rows)-1):
        a,b = base+j*n,base+(j+1)%len(rows)*n
        for i in range(n):
            k = (i+1)%n
            face((a+i,a+k,b+k,b+i),grain,tint,patch,smooth)
    if not closed:
        face(range(base+n-1,base-1,-1),grain,tint,patch)
        end = len(points)
        face(range(end-n,end),grain,tint,patch)


def section(w,h,r=1.5):
    return [(s*(w/2-r)+r*cos(t*pi/4),q*(h/2-r)+r*sin(t*pi/4))
            for s,q,start in [(1,1,0),(-1,1,2),(-1,-1,4),(1,-1,6)]
            for t in (start,start+1,start+2)]


def rear(z):
    # Depth through the two back feet, following the paired silhouettes in bv1.
    # Hermite sections keep the lower leg nearly vertical and the waist smooth.
    profile = [(0,-206,0,27),(56,-205,.038,27.8),(100,-202,.092,29),
               (155,-195,.168,31),(210,-184,.22,33),(265,-172,.20,35),
               (315,-163,.13,38),(380,-158,.02,41),(440,-159,-.046,42),
               (480,-161.5,-.075,43),(630,-174,-.09,41),(850,-194,-.092,37),
               (1014,-207,-.06,26)]
    for (a,u,m,w),(b,v,n,h) in zip(profile,profile[1:]):
        if z<=b:
            t=(z-a)/(b-a)
            return (u+(v-u)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*m-t*n),w+(h-w)*t)


def posts(s):
    # One continuous swept member per side from floor to crest.
    rows = []
    for z in [0,1,*range(20,401,20),440,460,480,515,590,675,770,860,930,975,996,
              1000,1004,1008,1011,1013,1014]:
        d,thick = rear(z)
        w = 26+4.6*min(z/365,1)
        tip = max(0,z-996)
        inset = 18-sqrt(18**2-tip**2)
        x = s*(169.6+min(1,max(0,(z-490)/500))*3-inset*.5)
        w -= inset
        rows.append([(x+a,d+b,z) for a,b in section(w,thick,1.25)])
    loft(rows,2,.47,1 if s<0 else 2)
    rows = []
    for z in (0,1.8,120,300,412,464):
        width = 23+15*z/464
        rows.append([(s*202.6+a,196+b,z) for a,b in section(width,width+.6)])
    loft(rows,2,.33,3 if s<0 else 4)


for side in [-1,1]:
    posts(side)
    # The two broad splats follow the rake of the stiles.
    loft([[(side*59+a,rear(z)[0]+3+b,z) for a,b in section(49,16,1.1)]
          for z in (584,650,740,840,915,955)],2,.62,5 if side<0 else 6)
    # The side rails retreat towards the narrower back of the seat.
    loft([[(side*x+a,d,434+b) for a,b in section(23,56,1.1)]
          for x,d in [(169,-143),(202,180)]],1,.46,7+side)

# Back crosspiece with an arched lower edge.
rows = []
for x in np.linspace(-157,157,31):
    arch = 15.5*(1-(x/157)**2)
    rows.append([(x,rear(570)[0]+5+a,567+arch*.5+b) for a,b in section(21,42-arch)])
loft(rows,0,.57,9)
# Raised, rounded central crest, shallow sweep across the width.
rows = []
for x in sorted(set(list(range(-140,141,14))+[s*i for s in [-1,1] for i in [142,148,152,155,157,158]])):
    inset = 20-sqrt(400-max(0,abs(x)-138)**2)
    rows.append([(x,-201.5+3.5*(x/158)**2+a-.067*(b-inset*.5),
                  991-inset*.5+b) for a,b in section(25,78-inset,1.45)])
loft(rows,0,.89,10)
# Front, then rear apron.
for d,w,tint,patch in [(200,371,.54,11),(-161,315,.42,12)]:
    loft([[(x,d+a,434+b) for a,b in section(25,57,1.15)] for x in [-w/2,w/2]],0,tint,patch)


# Seat frame. All four corners of the panel bed are inset from the rails.
# The shorter rear board fits between the uprights; it does not cap their ends.
def outer(d):
    return 232.5-(220-d)*.117


def inner(d):
    return 178-(176-d)*33/315


# Loop around the rim, including the two notches that take the rear posts.
# Use a shared cross-section so the round-over is continuous at the corners.
def outline_rim(i):
    rear_x = 155
    return [(s*x,d) for s,x,d in
            [(-1,outer(220-i)-i,220-i),(1,outer(220-i)-i,220-i),
             (1,outer(-140)-i,-140),(1,rear_x,-140),(1,rear_x,-184+i),
             (-1,rear_x,-184+i),(-1,rear_x,-140),(-1,outer(-140)-i,-140)]]


def seat_frame():
    contour = [(-178,176),(178,176),(145,-138),(145,-138.5),(145,-139),
               (-145,-139),(-145,-138.5),(-145,-138)]
    layers = [(contour,462)]+[(outline_rim(i),z) for i,z in
             [(0,462),(0,471),(1,474),(3,477),(6,478.6),(9,479)]]+[(contour,479)]
    start = len(points)
    for row,z in layers:
        points.extend((x,d,z) for x,d in row)
    for j in range(len(layers)):
        a = start+8*j
        b = start+8*((j+1)%len(layers))
        for i in range(8):
            k = (i+1)%8
            front = i==0
            grain = 0 if front or i==4 else 1
            patch = 13 if front else 16 if i==4 else 15 if i<4 else 14
            face((a+i,a+k,b+k,b+i),grain,.97 if front else .91,patch,1<=j<=5)


seat_frame()


def dish(x,d):
    # A shallow dished panel with a uniform wall, including the underside.
    return 478.82-12.5*max(0,1-(x/170)**2-((d-16)/161)**2)**1.45


def seat():
    # Constrained triangulation leaves true circular openings in both skins.
    # The rim and bore share vertices, including the tiny bevel at each lip.
    holes = [(x,d,3.42,16) for x,d in large]+[(x,d,1.93,12) for x,d in small]
    bed = [(-145.4,-139.35),(145.4,-139.35),(178.36,176.33),(-178.36,176.33)]
    flat,edges,loops = [],[],[]

    def outline(row):
        ids = list(range(len(flat),len(flat)+len(row)))
        loops.append(ids)
        edges.extend(zip(ids,ids[1:]+ids[:1]))
        flat.extend(row)

    outline(bed)
    for x,d,r,n in holes:
        outline([(x+(r+.34)*cos(i*2*pi/n),d+(r+.34)*sin(i*2*pi/n)) for i in range(n)])
    for d in range(-132,176,12):
        for x in range(-168,171,12):
            if abs(x)<inner(d)-4 and all((x-u)**2+(d-v)**2>(r+2.6)**2 for u,v,r,_ in holes):
                flat.append((x,d))

    verts,_,triangles,orig,*_ = delaunay_2d_cdt([Vector(p) for p in flat],edges,[],0,.00001)
    assert len(verts)==len(flat) and all(len(row)==1 for row in orig)
    membership = {k:i for i,loop in enumerate(loops) for k in loop}
    start = len(points)
    for height in (0,-6.2):
        points.extend((x,d,dish(x,d)+height) for x,d in flat)
    nverts = len(flat)
    for tri in triangles:
        ids = [orig[i][0] for i in tri]
        k = membership.get(ids[0])
        if k and all(membership.get(i)==k for i in ids):
            continue
        face([start+i for i in ids],1,.72,17,True)
        face([start+nverts+i for i in reversed(ids)],1,.52,17,True)
    for i,loop in enumerate(loops):
        rows = [[start+j for j in loop]]
        if i:
            x,d,r,n = holes[i-1]
            for dz in (-.37,-5.9):
                rows.append(list(range(len(points),len(points)+n)))
                for j in range(n):
                    u,v = x+r*cos(j*2*pi/n),d+r*sin(j*2*pi/n)
                    points.append((u,v,dish(u,v)+dz))
        rows.append([start+nverts+j for j in loop])
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            for t in range(len(loop)):
                face((a[t-1],a[t],b[t],b[t-1]),1,[.93,.21,.41][j],17,j==1)


seat()
mesh = bpy.data.meshes.new('LEM B 694')
mesh.from_pydata((np.array(points)*[.001,-.001,.001]).tolist(),[],faces)
for mat in materials:
    mesh.materials.append(mat)
for poly,(_,_,patch,smooth) in zip(mesh.polygons,finish):
    poly.material_index = int(patch==17)
    poly.use_smooth = smooth
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
for e in bm.edges:
    assert e.is_manifold
    e.smooth = e.calc_face_angle()<.87
bm.to_mesh(mesh)
bm.free()
mesh.update()
mesh.uv_layers.new()
col = mesh.color_attributes.new(name='Lacquer',type='FLOAT_COLOR',domain='CORNER')
uv = mesh.uv_layers.active.data
for poly,(grain,tint,patch,_) in zip(mesh.polygons,finish):
    normal = max(range(3),key=lambda a:abs(poly.normal[a]))
    along,across = sorted(set(range(3))-{normal},key=lambda i:i!=grain)
    for j in poly.loop_indices:
        k = mesh.loops[j].vertex_index
        p = points[k]
        x,d,z = p
        if patch==17:
            u,v = .5+p[along]/460,.5+p[across]/465
            if along==2:
                u -= 1
            if across==2:
                v -= 1
        elif patch==11 and normal==1:
            u,v = .5+x/505,.083+(z-434)/570
        else:
            u = .5+(p[along]-(515 if along==2 else 0))/1140
            # Vary cross grain by board. Long grain bends with the stiles.
            transverse = p[across]
            if patch in (1,2) and across==1:
                transverse -= rear(z)[0]
            if across==2:
                transverse -= {6:434,8:434,9:565,10:990,11:434,12:434}.get(patch,470)
            v = .55+.123*sin(4.7*patch)+transverse/1030
        uv[j].uv = (u,v)
        shade = tint
        if patch in (1,2,3,4,5,6):
            shade *= .61+.65*(z/1030)
            if patch<5 and z<4:
                shade *= 1.42
        if patch in (3,4) and z<25:
            shade *= .8
        if patch==17 and normal==2:
            shade *= .94+.06*cos(.009*x)
        col.data[j].color = (shade,shade*.98,shade*.97,1)
obj = bpy.data.objects.new('LEM B 694',mesh)
bpy.context.collection.objects.link(obj)
obj['referenceViews'] = [1282525645,1282525653]
obj['limis'] = 'https://www.limis.lt/valuables/e/805307/1282525616'
obj['units'] = 'metres'
obj['bores'] = [len(large),len(small)]
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_extras=True,
    export_animations=False,export_image_format='JPEG',export_vertex_color='ACTIVE',export_jpeg_quality=94)
print(target,target.stat().st_size)
