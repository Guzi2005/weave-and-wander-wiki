"""Rebuild LEM B 2164 with Blender 4.2 LTS.
blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-2164.py

Millimetres, (x, depth toward the observer, height). Datum at floor centre.
Overall 1320 x 620 x 1600 and upper depth 420 from LIMIS. Internal profiles,
fittings and travel are estimates. The photographs are not used as textures.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from math import cos, sin, pi, radians, sqrt, hypot
import random
import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2164.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(2164)


def material(name, color, roughness, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if color[3] < 1:
        shader.inputs['Alpha'].default_value = color[3]
        m.blend_method = 'BLEND'
        m.use_backface_culling = False
    return m


def timber():
    # Longitudinal grain, wavy growth bands, pores and patchy finish.
    n = 1024
    rand = np.random.default_rng(2164)
    y, x = np.mgrid[:n, :n]/n

    def noise(w, h):
        grid = rand.normal(size=(h+1, w+1))
        a, b = x*w, y*h
        i, j = a.astype(int), b.astype(int)
        u, v = a-i, b-j
        u, v = u*u*(3-2*u), v*v*(3-2*v)
        return ((1-u)*grid[j, i]+u*grid[j, i+1])*(1-v)+((1-u)*grid[j+1, i]+u*grid[j+1, i+1])*v

    grain = y+.013*noise(3, 9)+.003*noise(9, 26)
    rings = np.sin(grain*389 + noise(3, 18)*1.2)
    fibres = noise(55, 900)
    chips = np.maximum(noise(14, 35)+noise(35, 99)*.6+fibres*.3-1.8, 0)
    field = (noise(4, 9)*10+noise(10, 44)*5+fibres*7+noise(1024, 1024)*9+
             noise(18, 320)*6+np.sin(880*grain)*3-31*np.maximum(rings-.56, 0)+chips*32)
    # Thin rubbed streaks and scattered pits in the old finish.
    for _ in range(4900):
        row, col = rand.integers(n,size=2)
        span = 1+int(rand.exponential(3))
        field[row,col:col+span] += rand.uniform(-49,58)
    pixels = np.ones((n, n, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip((np.array([164, 117, 87])+field[..., None]*[1.1, 1, .76])/255, 0, 1)
    img = bpy.data.images.new('Walnut brown veneer', n, n, alpha=False)
    img.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as path:
        img.filepath_raw = str(Path(path)/'veneer.jpg')
        img.file_format = 'JPEG'
        img.save()
        img.pack()
    m = material('Veneer', (1, 1, 1, 1), .39)
    tex = m.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = img
    m.node_tree.links.new(tex.outputs[0], m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return m


wood = timber()
varnish = wood.copy()
varnish.name = 'Polished relief'
varnish.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .285
brass = material('Dull metal', (.38, .225, .087, 1), .48, .65)
glass = material('Glazing', (.016, .017, .022, .23), .19)
parts = {}
motion = {}
base = 'LEM B 2164'


class Mesh:
    def __init__(self, name, pivot):
        self.name, self.pivot = name, np.array(pivot)
        self.points, self.faces, self.shading = [], [], []
        self.tones = {}
        self.carving = None
        parts[name] = self

    def surface(self, rings, tint, grain=2, mat=wood, closed=False, smooth=False):
        # Rings may follow a curved cross-section or a mitred rectangular path.
        start = len(self.points)
        n = len(rings[0])
        self.points.extend(v for ring in rings for v in ring)
        patch = (rng.random(), rng.random())

        def face(indices, edge=1., curved=False):
            self.faces.append(indices)
            self.shading.append((mat, tint*edge, grain, patch, curved))

        for j in range(len(rings) if closed else len(rings)-1):
            a, b = start+j*n, start+(j+1)%len(rings)*n
            for i in range(n):
                k = (i+1)%n
                face((a+i, a+k, b+k, b+i), 1.0, smooth)
        if not closed:
            face(list(reversed(range(start, start+n))))
            end = len(self.points)
            face(list(range(end-n, end)))

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        local = (np.array(self.points)-self.pivot)*[.001, -.001, .001]
        mesh.from_pydata(local.tolist(), [], self.faces)
        materials = list(dict.fromkeys(m for m, *_ in self.shading))
        for m in materials:
            mesh.materials.append(m)
        # Carry per-face finish through winding correction and vertex splits.
        for face, (m, *_, smooth) in zip(mesh.polygons, self.shading):
            face.material_index = materials.index(m)
            face.use_smooth = smooth
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        for e in bm.edges:
            assert e.is_manifold
            e.smooth = e.calc_face_angle() < 1.06
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        mesh.uv_layers.new()
        colors = mesh.color_attributes.new(name='Finish', type='FLOAT_COLOR', domain='CORNER')
        uv = mesh.uv_layers.active.data
        for face, (m, tint, grain, patch, _) in zip(mesh.polygons, self.shading):
            normal = face.normal
            other = max(range(3), key=lambda i:abs(normal[i]))
            a, b = sorted(set(range(3))-{other}, key=lambda i:i!=grain)
            if grain == 3 and other == 1:  # mitres follow the nearest rail or stile
                span = np.ptp([self.points[i] for i in face.vertices], axis=0)
                if span[2]>span[0]:
                    a, b = 2, 0
            off = tuple(.5+(p-.5)*.27 for p in patch)
            shade = min(.99, tint)
            for k in face.loop_indices:
                index = mesh.loops[k].vertex_index
                p = self.points[index]
                u, v = (p[a]-(0, 0, 800)[a])/2360, (p[b]-(0, 0, 800)[b])/2350
                uv[k].uv = off[0]+u, off[1]+v
                if index in self.tones:
                    # Finer grain on the applied high relief.
                    uv[k].uv = (.5+(p[a]-self.carving[a])/580,.5+(p[b]-self.carving[b])/580)
                c = shade*self.tones.get(index,1)
                if m == wood:
                    # Darker recesses and edge rub at the lowest part of the carcass.
                    c *= min(1., .68+.32*max(0., (p[1]+275)/325))
                    if 730 < p[2] < 764 and abs(p[0])<524:
                        c *= .44
                    if p[2] < 115:
                        c *= 1.12
                colors.data[k].color = (min(.995,c), min(.995,c*(.95+.05*c)),
                                        min(.995,c*(1.03-.03*c)), 1.)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = self.pivot*[.001, -.001, .001]
        return obj


body = Mesh(base, (0, 0, 0))


def rect(x, d, z, width, height):
    return [(x+i*width/2, d, z+j*height/2) for i, j in [(-1,-1),(1,-1),(1,1),(-1,1)]]


def box(x, d, z, w, depth, h, tint=.64, grain=2, bevel=0, part=body, mat=wood):
    assert min(w, depth, h)>2*bevel
    rings = [rect(x, d-depth/2, z, w, h)]
    if bevel:
        rings.append(rect(x, d+depth/2-bevel, z, w, h))
    rings.append(rect(x, d+depth/2, z, w-2*bevel, h-2*bevel))
    part.surface(rings, tint, grain, mat)


def mould(x, z, d, width, height, profile, tint=.55, part=body):
    # Continuous mitred mouldings. Depth increases towards the viewer.
    rings = [rect(x, d+out, z, width-2*inset, height-2*inset) for inset, out in profile]
    part.surface(rings, tint, 3, closed=True)


def ledge(x, w, back, front, z, profile, tint=.61):
    # Profile points (height, inset) run up the cornice, including its returns.
    rings = [[(x+s*(w/2-i), t, z+h) for s, t in
              [(-1, back),(1, back),(1, front-i),(-1, front-i)]] for h, i in profile]
    body.surface(rings, tint, 0)


def turned(x, d, z, profile, tint, part=body, count=14, mat=wood):
    rings = [[(x+r*cos(i*2*pi/count), d+r*sin(i*2*pi/count), z+h)
              for i in range(count)] for h, r in profile]
    part.surface(rings, tint, mat=mat, smooth=True)


def polygon(points, d, thickness, tint, part=body, mat=wood):
    part.surface([[(x, depth, z) for x, z in points] for depth in (d, d+thickness)], tint, mat=mat)


def oval(x, d, z, w, h, depth, tint, part=body, mat=wood, steps=10):
    rings = [[(x+w*r*cos(i*2*pi/steps), d+depth*t, z+h*r*sin(i*2*pi/steps))
              for i in range(steps)] for t, r in [(0,.86),(.4,1),(.82,.7),(1,.32)]]
    part.surface(rings, tint, mat=mat, smooth=True)


def reed(x, d, z, width, h, count):
    # Narrow raised half-round reeds with dark grooves between them.
    box(x, d-16, z, width, 32, h, .26)
    for i in range(count):
        cx = x+width*((i+.5)/count-.5)
        rx = width/count*.465
        rings = [[(cx+rx*cos(t*pi/4), d-.6+4*sin(t*pi/4), level) for t in range(5)]
                 for level in [z-h/2+.25, z+h/2-.25]]
        body.surface(rings, .51, smooth=True)


def column(x, d, w, lo, hi):
    reed(x, d, (lo+hi)/2, w, hi-lo, round(w/8))
    profile = [(0,5),(4,4),(7,1),(11,1),(14,5),(18,5),(24,0),(31,0),(36,5),(44,0),(51,0)]
    ledge(x, w+7.4, d-36, d+12, hi, profile, .48)
    ledge(x, w+7.4, d-36, d+12, lo-51, [(51-h,i) for h,i in reversed(profile)], .53)


# Lower cabinet. One open bay behind the door pair, no central mullion.
for s in (-1, 1):
    for d in (-237, 217):
        turned(s*557, d, 0, [(0,22),(5,26),(12,30),(23,31),(31,27),(37,21),
                              (43,22),(46,29),(51,29),(55,34),(61,34)], .63)
        box(s*557, d, 106, 74, 78, 90, .52, bevel=3)
    box(s*550, -23, 358, 46, 520, 506, .50)
    box(s*552, 231, 365, 65, 44, 486, .55)
    column(s*553, 263, 60, 202, 554)
    box(s*553, 10, 687, 73, 498, 168, .45)
    box(s*552, 238, 700, 68, 38, 144, .62, bevel=17)
for j in range(13):
    box((j-6)*81.6, -279, 362, 81.35, 16, 508, rng.uniform(.46,.72))
box(0, -18, 91, 1120, 562, 42, .32, 0, 3)
# Uneven abrasion along the bottom rail and small scuffs inside the lower bay.
def wear(x0, x1, z, size, depth, part=body, tint=.96):
    n = max(5, round((x1-x0)/24))
    xs = np.linspace(x0,x1,n+1)
    points = [(x,z+size*sin(pi*i/n)*rng.uniform(.4,1.3)) for i,x in enumerate(xs)]
    points += [(x,z-size*sin(pi*i/n)*rng.uniform(.3,1.1)) for i,x in reversed(list(enumerate(xs))[1:-1])]
    polygon(points,depth-.35,.65,tint,part)

wear(-490,376,82,10,263)
wear(-324,183,96,5,263.17)
wear(-342,-31,94,3,263.4,tint=.46)
for _ in range(28):
    x = rng.uniform(-445,445)
    d = rng.uniform(-210,213)
    box(x,d,112,rng.uniform(14,102),rng.uniform(1,5),.55,rng.uniform(.37,.99),0)
box(0, -26, 357, 1060, 496, 17, .70, 0, 1.8)
ledge(0, 1194, -289, 278, 606, [(0,9),(3,3),(8,0),(14,2),(18,6)], .48)
box(0, -8, 677, 21, 526, 106, .49)
box(0, -9, 735, 1040, 532, 15, .48, 0, 1)
box(0, -279, 700, 1130, 18, 152, .38, 0)
for x in (-264, 264):
    for side in (-1, 1):
        box(x+side*231, -11, 627, 31, 476, 6, .48, 1)
ledge(0, 1320, -310, 310, 772, [(0,9),(4,3),(8,0),(13,0),(17,2),(20,6)], .68)

# Upper unit on four shallow pads. The front edge is set back by 200 mm.
for x in (-509, 509):
    for d in (38, -252):
        box(x, d, 800, 75, 76, 16, .72, 0, 2)
ledge(0, 1180, -310, 110, 808, [(0,3),(3,0),(9,1),(15,6),(18,10)], .57)
for s in (-1,1):
    x = s*371
    box(x, -295, 1090, 335, 15, 529.4, .45)
    for a in (213, 527):
        box(s*a, -117, 1080, 24, 351, 508.8, .59)
        column(s*a, 85, 34, 877, 1275)
    box(x, -132, 1070, 301, 315, 15, .61, 0, 1.5)
    ledge(x, 360, -303, 95, 1326, [(0,6),(4,0),(10,2),(13,7)], .46)
    box(x, -110, 1363, 342, 374, 48, .65, 0)
    ledge(x, 403, -310, 110, 1387, [(0,29),(5,24),(8,24),(12,20),(16,19),
                                       (25,9),(29,5),(32,1),(37,0)], .55)

# Glazed compartment, raised rear panel and exposed shelf.
box(0, -295, 1199, 408, 24, 746, .73)
mould(0, 1260, -283, 325, 402, [(0,-2),(0,3),(4,7),(8,6),(10,3),(13,5),(16,-1)], .42)
box(0, -110, 1085, 408, 382, 16, .67, 0, 2)
for s in (-1,1):
    box(s*205, -273, 1332, 35, 28, 481, .47)
    reed(s*205, -250, 1333, 32, 478, 5)
    box(s*213, 46, 1498, 37, 53, 148.6, .54)
    reed(s*213, 74, 1478, 35, 108, 5)
    ledge(s*213, 45, 10, 91, 1532, [(0,4),(5,0),(10,2),(15,5),(20,0),(25,1),(31,4),(36,0),(41,1)], .46)
ledge(0, 592, -310, 109, 1573, [(0,16),(4,12),(7,12),(11,6),(17,2),(22,0),(27,0)], .54)

# Pierced frieze. Build the two rails and individual slats, leaving daylight.
box(0, 60, 1565, 396, 25, 16.8, .48, 0, 2)
box(0, 64, 1550, 45, 38, 40, .59, 0, 3)
turned(0, 58, 1457, [(0,3),(4,7),(10,7),(14,4),(22,3),(25,6),(29,4),
                        (36,7),(40,19),(44,24),(49,24),(52,21),(55,12),(60,10),
                        (63,15),(66,15),(69,23),(73,23)], .28, count=18)
for s in [-1,1]:
    def arch(x):
        return 1424+111*sqrt(1-(x/197)**2)

    def scroll(x):
        return 1216-91*sqrt(1-((x-91)/105)**2)

    for function, lo, hi, depth, height in [(arch, 17, 194, 50, 13), (scroll, 66, 194, 49, -13)]:
        rings = []
        for x in np.linspace(lo,hi,23):
            z = function(x)
            rings.append([(x*s, depth+v, z+u*height) for v,u in
                          [(0,0),(19,0),(21,.16),(21,.84),(19,1),(0,1)]])
        body.surface(rings, .60, 0, smooth=True)
    for x in [44,68,92,116,140,164,188]:
        low = arch(x)+4
        box(x*s, 60, (1559+low)/2, 14, 18, 1559-low, .57, bevel=1)
    polygon([(s*x,z) for x,z in [(196,1558),(183,1558),(183,1456),(172,1447),
            (171,1441),(180,1435),(185,1423.5),(196,1423.5)]], 45, 27, .52)
    box(s*126, 58, 1098, 140, 22, 10, .54, 0, 2)
    for x in [79,102,125,148,171,191]:
        top = scroll(x)-4
        box(x*s, 59, (1099+top)/2, 12, 15, top-1099, .58, bevel=1)
    polygon([(s*x,z) for x,z in [(56,1100),(59,1106),(66,1109),(68,1123),(78,1119),(78,1100)]], 50, 18, .57)
    polygon([(s*x,z) for x,z in [(181,1101),(181,1155),(190,1194),(196,1211),(201,1211),(201,1101)]], 47, 24, .59)
    for x,z in [(69,1124),(188,1208)]:
        oval(s*x, 48, z, 8, 8, 23, .55)
        oval(s*x, 68, z, 4, 4, 5, .40)


# The two patterns were measured separately on the mitred rectangles in
# LIMIS 1295626449. Coordinates are in the panel plane relative to its centre.
def relief(part, x, d, z, width, height, border, tall):
    # A single shell from door back through mitred rails, bead and recessed
    # veneer. The cut is in this same surface, not a second plaque on top.
    patch = (rng.random(), rng.random())

    def face(indices, tone, grain=2):
        part.faces.append(indices)
        part.shading.append((wood, tone, grain, patch, False))

    def ring(points, previous=None, tone=None, grain=2):
        start = len(part.points)
        part.points.extend(points)
        indices = list(range(start, len(part.points)))
        if previous is not None:
            assert len(indices) == len(previous)
            for i in range(len(indices)):
                face((previous[i-1], previous[i], indices[i], indices[i-1]), tone, grain)
        return indices

    frame = None
    for inset, level, tone in [
        (border,-20.5,.96),(border-3,-24,.58),(0,-24,.63),(0,-2,.56),(2,0,.72),
        (border-7,0,.69),(border-5,-1.4,.46),(border-4,1,.32),(border-2,2,.45),
        (border,1.6,.38),(border+2,-1,.29),(border+4,.7,.36),(border+6,.9,.41),
        (border+8,0,.38),(border+11,-5,.31),(border+13,-5,.38),(border+14,-9,.22)
    ]:
        back = frame is None
        frame = ring([(x+i*(width/2-inset),d+level,z+j*(height/2-inset))
                      for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]], frame, tone, 3)
        if back:
            face(frame,.96)
    d -= 9

    def spline(knots, steps=3, loop=False):
        p = np.asarray(knots,float)
        p = np.vstack((p[-1] if loop else p[0],p,p[:2] if loop else p[-1:]))
        pts = []
        for a,b,c,e in zip(p,p[1:],p[2:],p[3:]):
            for j in range(steps):
                t = j/steps
                pts.append(b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*(b-c)+e-a))))
        if not loop:
            pts.append(p[-1])
        return pts

    if tall:
        edges = [(0,173),(36,173),(48,170),(52,162),(49,152),(52,148),
                 (59,146),(59,101),(58,79),(58,46),(58,-36),(56,-103),
                 (51,-128),(42,-148),(23,-162),(0,-166)]
    else:
        edges = [(0,142),(29,138),(74,126),(94,130),(118,132),(132,126),
                 (139,115),(136,109),(128,107),(130,100),(144,98),(144,77),
                 (135,73),(128,62),(129,39),(143,13),(146,-17),(140,-49),
                 (133,-57),(123,-66),(123,-78),(131,-88),(135,-100),
                 (128,-114),(110,-125),(75,-131),(0,-134)]
    outline = spline(edges+[(-a,b) for a,b in edges[-2:0:-1]],loop=True)
    # The left pair is set slightly off centre relative to its rails.
    if x < 0:
        x += 4 if tall else 4.8
        z -= 1.25
    # Clockwise aperture. Only the annulus is triangulated at field level.
    # The narrow bevel and reveal lead down to a continuous veneer floor.
    cut = 4.5
    wall = None
    for offset,depth,tone in [(0,0,.59),(.55,-.5,.32),(1,-3.8,.19),(1.8,-cut,.25)]:
        profile = []
        for i,(u,v) in enumerate(outline):
            dx,dz = outline[(i+1)%len(outline)]-outline[i-1]
            n = offset/hypot(dx,dz)
            profile.append((x+u+dz*n,d+depth,z+v-dx*n))
        wall = ring(profile, wall, tone)
        if depth == 0:
            loops = [[Vector((part.points[i][0],part.points[i][2],0)) for i in loop]
                     for loop in (frame,wall)]
            vertices = frame + wall
            triangles = tessellate_polygon(loops)
            assert len(triangles) == len(vertices)
            for triangle in triangles:
                face(tuple(vertices[i] for i in triangle),tone)
    face(wall,.465)
    d -= cut
    part.carving = np.array((x,d,z))
    seat = 0

    def lay(rings, tint, weights):
        begin = len(part.points)
        part.surface(rings,tint,mat=varnish,smooth=True)
        for i,tone in enumerate(weights):
            part.tones[begin+i] = tone
        assert len(part.points)-begin == len(weights)

    # Variable width lobes. Profiles cross the stalk, ridge or central cut
    # along its normal. Each end has its own tangent and width.
    def line(points, height, tint=.29, style='round', mirror=True, steps=3):
        nonlocal seat
        profiles = {
            'round':[(-.91,0,.45),(-1,.49,.63),(-.75,.85,.9),(0,1,1.08),
                     (.75,.85,.9),(1,.49,.63),(.91,0,.45)],
            'cut':[(-.93,0,.48),(-1,.58,.61),(-.69,.94,.91),(-.32,1,1.08),
                   (-.05,.74,.56),(.33,.97,1.13),(.76,.87,.87),(1,.52,.62),(.93,0,.44)],
            'flat':[(-1,0,.42),(-1,.84,.58),(-.85,1,1),(.85,1,1),(1,.84,.58),(1,0,.42)],
            'fine':[(-1,0,.56),(-.84,.8,.94),(0,1,1.1),(.84,.8,.94),(1,0,.56)]
        }
        curve = spline(points,steps)
        for s in ([1,-1] if mirror else [1]):
            seat += 1
            rings,weights = [],[]
            for i,(u,v,w) in enumerate(curve):
                dx,dz,_ = curve[min(i+1,len(curve)-1)]-curve[max(0,i-1)]
                radius = max(.35,w)*.5
                if 0 < i < len(curve)-1:
                    a,b = curve[i-1][:2]-curve[i][:2],curve[i+1][:2]-curve[i][:2]
                    area = abs(a[0]*b[1]-b[0]*a[1])
                    if area>1e-6:
                        # Clamp the inner rail on tight turns in the lower volutes.
                        radius = min(radius,.44*hypot(*a)*hypot(*b)*hypot(dx,dz)/area)
                r = radius/hypot(dx,dz)
                ring = []
                for f,h,t in profiles[style]:
                    depth = -1.24-seat*.019 if h==0 else (height+seat*.009)*h*min(1,.49+.13*w)
                    # Flatten the ends of bridges into the uncut veneer.
                    side = u+f*r*dz
                    if tall and style == 'flat' and abs(side)>48:
                        depth = min(depth, cut+.18+max(0,57-abs(side))*.27)
                    ring.append((x+s*side,d+depth,z+v-f*r*dx))
                    weights.append(t)
                rings.append(ring)
            lay(rings,tint,weights)

    def petal(u, v, angle, length, breadth, depth, index, bud=False):
        # Convex shell pinched towards the calyx, rolled over the broad end.
        # Three flutes are cut into the blade, deepest near the centre.
        sn,cs = sin(angle),cos(angle)
        rings,weights = [],[]
        if bud:
            stations = [(.01,.17,.2),(.12,.72,.64),(.35,1,.91),(.58,.87,1),
                        (.81,.52,.73),(.96,.32,.39),(1,.1,.12)]
        else:
            stations = [(.02,.14,.30),(.15,.46,.54),(.29,.72,.8),(.435,.91,.95),(.56,.99,.995),
                        (.665,1,1),(.795,.926,.96),(.897,.737,.82),(.96,.51,.61),(.991,.31,.38),(1,.09,.16)]
        for a,w,h in stations:
            ring = []
            for k in [-1,-.91,-.69,-.54,-.41,-.21,-.075,0,.075,.21,.41,.54,.69,.91,1]:
                notch = (.38 if k==0 else .34 if abs(k)==.54 else 0)
                flute = notch*(max(0,1-abs(a-.27)/(.88 if bud else .495)))**.8
                bump = (.19+.81*sqrt(1-k*k))*(1-flute)
                rise = h*bump*depth+2*(1-a)
                lateral = breadth*w*k
                radial = length*a
                ring.append((x+u+sn*radial+cs*lateral,d+rise,z+v+cs*radial-sn*lateral))
                weights.append((.56+.54*sqrt(1-k*k))*(1-2.35*flute)*(.72+.28*h))
            for side in (1,-1):
                half = breadth*w*side*.91
                ring.append((x+u+sn*radial+cs*half,d-.32-.07*index,z+v+cs*radial-sn*half))
                weights.append(.38)
            rings.append(ring)
        lay(rings,.24 if bud else .235,weights)

    def blossom(u,v,r,n,rotation=0):
        for j in range(n):
            angle = j*2*pi/n+rotation
            petal(u,v,angle,r,r*(.544 if n==4 else .606),r*.57,j)
        oval(x+u,d-.86,z+v,r*.206,r*.206,r*.48,.07,part,varnish,steps=14)
        oval(x+u,d+r*.39,z+v,r*.131,r*.131,r*.141,.19,part,varnish,steps=14)

    def pendant(tip,r,stretch):
        # Broad rounded underside, long concave neck. Flush, flat back.
        profile = [(0,.09),(.025,.28),(.11,.54),(.27,.77),(.48,.926),(.76,1),
                   (1.06,.985),(1.38,.907),(1.84,.706),(2.37,.46),(2.94,.35),
                   (3.61,.25),(4.33,.221),(4.94,.19)]
        rings,weights = [],[]
        for h,w in profile:
            ring = []
            for j in range(17):
                a = j*pi/16
                ring.append((x+r*w*cos(a),d-.5+r*w*.91*sin(a)+min(h,2)*2,z+tip+h*r*stretch))
                weights.append(.58+.51*sin(a))
            for s in [-1,1]:
                ring.append((x+s*r*w*.96,d-.87,z+tip+h*r*stretch))
                weights.append(.45)
            rings.append(ring)
        lay(rings,.34,weights)

    if tall:
        line([(0,157,7),(0,109,8),(0,69,7),(0,37,8)],7,.27,mirror=False)
        # Folded inner leaves, lateral sepals and arched shoots.
        line([(2,52,6),(8,79,10),(23,95,13),(30,105,12),(19,127,9),
              (18,142,6),(23,147,1)],7,.31,'cut',steps=4)
        line([(3,68,4),(12,91,8),(24,102,6),(19,118,2)],5,.4)
        line([(3,47,3),(8,65,8),(17,75,7),(27,75,6),(32,69,1)],5,.32,'cut')
        line([(2,53,2),(10,66,4),(21,70,4),(29,67,1)],4,.36,'fine')
        line([(21,72,2),(34,86,5),(29,98,4),(28,110,1)],4,.34,'fine')
        line([(23,93,2),(38,88,6),(47,79,3)],4,.32)
        line([(28,71,2),(35,60,7),(43,57,8),(52,62,7),(59,72,3)],5,.4)
        line([(28,70,2),(40,77,6),(55,80,6),(60,90,3)],5,.29,'cut')
        line([(30,76,2),(41,83,4),(49,94,4),(51,104,1)],4,.35)
        line([(5,36,9),(15,59,10),(29,75,9),(45,89,7),(50,109,6)],7,.25)
        for side in (-1,1):
            petal(side*49,101,side*.058,29,10,11,0,True)
        # The broad band passes over the central stem and the two short tails.
        line([(11,11,13),(23,-6,14),(35,-20,15),(49,-28,15),(60,-30,14)],4.8,.47,'flat')
        line([(0,10,10),(0,38,10)],4.85,.32,mirror=False)
        line([(-23,17,12),(-17,28,14),(0,36,16),(17,28,14),(23,17,12)],5.55,.5,'flat',False,5)
        line([(-60,49,5),(-45,30,9),(-18,11,13),(0,5,14),(18,11,13),
              (45,30,9),(60,49,5)],6.3,.48,'flat',False,5)
        line([(0,-127,12),(12,-126,12),(26,-122,13),(36,-129,13),(53,-130,9)],6,.34,'cut')
        line([(0,-130,6),(14,-135,10),(24,-141,14),(21,-154,12),(22,-163,9)],6,.3,'cut')
        line([(0,-132,2),(7,-139,5),(18,-142,2)],5,.39,'fine')
        line([(0,-130,6),(0,-147,17),(0,-166,8)],7,.33,'cut',False,5)
        pendant(-119,15.6,1.61)
        blossom(0,155,26.8,4)
    else:
        # Three flowers. The central head has a fourth, downward-facing petal.
        line([(0,110,9),(0,75,9),(0,38,8),(0,2,8)],7,.22,mirror=False)
        line([(10,23,2),(28,41,8),(45,52,14),(26,81,13),(32,98,6),
              (39,107,1)],7,.3,'cut',steps=4)
        line([(4,33,1),(11,49,6),(24,51,8),(38,45,2)],5,.38,'cut')
        line([(1,18,2),(12,37,7),(28,41,8),(49,33,3)],6,.32,'cut')
        line([(2,13,2),(13,29,6),(24,34,5),(43,32,2)],5,.21)
        line([(39,27,2),(63,9,10),(86,6,11),(108,13,4)],5,.34)
        line([(44,34,9),(75,15,15),(100,18,14),(129,42,3)],6,.31,'cut',steps=5)
        line([(72,80,3),(79,59,7),(90,37,11),(91,18,4)],5,.33,'cut')
        line([(76,76,2),(82,52,2),(80,45,4),(86,27,3)],3,.24)
        line([(99,78,7),(112,89,11),(126,88,10),(144,91,4)],5,.4,'cut')
        line([(103,79,7),(115,65,5),(124,49,6),(123,34,2)],5,.27)
        line([(119,29,3),(113,51,8),(121,61,9),(111,75,2)],6,.34,'cut',steps=4)
        line([(0,-13,9),(10,10,9),(27,18,8),(48,14,8),(68,5,7),(91,6,2)],4,.32)
        line([(0,-25,10),(3,1,10),(19,20,10),(46,30,11),(67,48,10),
              (72,68,8),(71,95,7)],10,.225,steps=4)
        # Two tight reverse scrolls around the foot of the pendant.
        line([(16,-97,14),(43,-114,17),(66,-96,16),(76,-99,14),
              (71,-121,10),(78,-129,6),(95,-127,1)],7,.37,'cut',steps=5)
        line([(69,-103,2),(63,-117,6),(69,-128,4),(81,-131,1)],4,.31)
        line([(77,-130,3),(92,-125,8),(101,-116,10),(112,-119,6),(129,-113,5)],5,.39,'cut')
        line([(83,-129,2),(99,-127,5),(111,-122,1)],4,.29)
        line([(3,-111,1),(9,-117,6),(11,-124,7),(23,-129,1)],4.5,.31,'round')
        line([(-24,-130,1),(0,-127,7),(24,-130,1)],5,.26,'round',False,6)
        pendant(-105,27.6,.9)
        for side in (-1,1):
            blossom(71*side,94,33.5,3,.023*side)
        blossom(0,113,35.6,4)


def lock(part, x, d, z, horizontal=False):
    w,h = (45,29) if horizontal else (22,35)
    box(x,d+.85,z,w+15,2,h+12,.29,bevel=.7,part=part)
    box(x,d+2.3,z,w,2.6,h,.94,bevel=1,part=part,mat=brass)
    for s in (-1,1):
        oval(x+s*(w*.38),d+3.2,z+s*h*.32,1.75,1.75,1.6,.38,part,brass,7)
    oval(x,d+3.3,z+4,3.6,4,1,.035,part)
    polygon([(x-1.8,z+3),(x+1.8,z+3),(x+3,z-8),(x-3,z-8)],d+3.45,1,.03,part)


def door(name, s, x, z, d, w, h, border, angle, glazed=False):
    hinge = x+s*(w/2+.5)
    part = Mesh(name,(hinge,d+3,z-h/2))
    motion[name] = angle*s
    if glazed:
        # Mitred outer frame, sunk field (lighter inside), stepped glazing bead.
        mould(x,z,d,w,h,[(0,-24),(0,-2),(2,0),(border-7,0),(border,-5),
                           (border,-21),(border-3,-24)],.65,part)
        mould(x,z,d,w-2*border+10,h-2*border+10,[(0,-10),(0,-.5),(2,2),(5,2),
                  (7,-1),(10,1),(13,0),(16,-5),(18,-5),(19,-9),(19,-11)],.72,part)
        box(x,d-13,z,w-2*border+2,4,h-2*border+2,.99,part=part,mat=glass)
        mould(x,z,d,w-2*border+3,h-2*border+3,[(0,-15),(12,-15),(12,-18),(7,-21),(0,-21)],.55,part)
    else:
        relief(part,x,d,z,w,h,border,name.startswith('Upper'))
    lock(part, x-s*(w/2-border*.48),d,z)
    offset = h*(.22 if glazed else .31)
    for level in [z-offset,z+offset]:
        turned(hinge,d+3,level-25,[(0,3),(4,3.7),(6,3),(44,3),(46,3.7),(50,3)],
               .41,part,10,brass)
        box(hinge-s*5,d+1,level,9,2.5,38,.42,part=part,mat=brass)


for s,side in [(-1,'Left'),(1,'Right')]:
    door('Upper'+side,s,s*370,1076,76,268,494,43,90)
    door('Lower'+side,s,s*259,359,258,512,486,73,92)
    # The drawer's front, bottom, both sides and rear move as one rigid box.
    x = s*264
    drawer = Mesh('Drawer'+side,(x,0,0))
    motion[drawer.name] = 395
    box(x,248,677,500,24,96,.61,0,3,drawer)
    for h in [636,718]:
        box(x,260,h,494,5,6,.52,0,2,drawer)
    wear(x+98,x+234,645,2.7,260,drawer)
    wear(x-237,x-163,647,2.3,260,drawer)
    lock(drawer,x,260,677,True)
    box(x,8,637,482,456,10,.88,0,1,drawer)
    for edge in (-1,1):
        box(x+edge*234,8,680,14,456,76,.82,1,1,drawer)
    box(x,-213,680,454,14,76,.76,0,1,drawer)

door('UpperGlass',1,0,951.5,76,378,245,42,90,True)
objects = {name: part.build() for name,part in parts.items()}
objects[base]['referenceViews'] = [1295626449,1295626462]
objects[base]['limis'] = 'https://www.limis.lt/valuables/e/805307/1271068323'
objects[base]['units'] = 'metres'
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start,scene.frame_end = 0,15
for name,value in motion.items():
    obj = objects[name]
    obj.parent = objects[base]
    obj.rotation_mode = 'QUATERNION'
    for frame,t in [(0,0),(15,1)]:
        if name.startswith('Drawer'):
            obj.location.y = -.001*value*t
            obj.keyframe_insert(data_path='location',frame=frame)
        else:
            a = radians(value*t)/2
            obj.rotation_quaternion = (cos(a),0,0,sin(a))
            obj.keyframe_insert(data_path='rotation_quaternion',frame=frame)
    action = obj.animation_data.action
    action.name = 'Open'+name
    for curve in action.fcurves:
        for k in curve.keyframe_points:
            k.interpolation = 'LINEAR'
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_extras=True,
                          export_animations=True,export_force_sampling=False,
                          export_image_format='JPEG',export_vertex_color='ACTIVE',export_jpeg_quality=90)
print(target,target.stat().st_size)
