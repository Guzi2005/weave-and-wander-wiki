"""Rebuild LEM B 2457 with Blender 4.2 LTS.
blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-2457.py

X right, depth towards the viewer, Z up, millimetres. Only the outside
dimensions and single door with two panes are documented. Shelf layout
and hidden joinery are estimates. Matching cloth is a separate GLB.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from math import cos, sin, pi, radians, sqrt, hypot
import random
import numpy as np
import bpy
import bmesh

target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2457.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(2457)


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
    rand = np.random.default_rng(2457)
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
             noise(18, 320)*6+np.sin(880*grain)*3-42*np.maximum(rings-.56, 0)+chips*52)
    # Thin rubbed streaks and scattered pits in the old finish.
    for _ in range(1360):
        row,col = rand.integers(n,size=2)
        line = np.arange(int(rand.uniform(3,34)))
        angle = rand.uniform(-1.5,1.5)
        y1,x1 = (row+line*np.sin(angle)).astype(int),(col+line*np.cos(angle)).astype(int)
        valid = (y1>=0)&(y1<n)&(x1<n)
        field[y1[valid],x1[valid]] += rand.uniform(-48,52)
    for _ in range(4900):
        row, col = rand.integers(n,size=2)
        span = 1+int(rand.exponential(3))
        field[row,col:col+span] += rand.uniform(-49,58)
    pixels = np.ones((n, n, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip((np.array([143, 95, 63])+field[..., None]*[1.1, 1, .76])/255, 0, 1)
    img = bpy.data.images.new('Stained veneer', n, n, alpha=False)
    img.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as path:
        img.filepath_raw = str(Path(path)/'veneer.jpg')
        img.file_format = 'JPEG'
        img.save()
        img.pack()
    m = material('Veneer', (1, 1, 1, 1), .53)
    tex = m.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = img
    m.node_tree.links.new(tex.outputs[0], m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return m


wood = timber()
varnish = wood.copy()
varnish.name = 'Polished relief'
varnish.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .285
brass = material('Dull metal', (.17, .143, .118, 1), .39, .74)
glass = material('Glazing', (.125, .15, .14, .092), .12)
parts = {}
base = 'LEM B 2457'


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
            off = tuple(.5+(p-.5)*.17 for p in patch)
            shade = min(.99, tint)
            for k in face.loop_indices:
                index = mesh.loops[k].vertex_index
                p = self.points[index]
                u, v = (p[a]-(0, 0, 925)[a])/2600, (p[b]-(0, 0, 925)[b])/(2600 if b==2 else 1040)
                uv[k].uv = off[0]+u, off[1]+v
                if index in self.tones:
                    # Finer grain on the applied high relief.
                    uv[k].uv = (.5+(p[a]-self.carving[a])/580,.5+(p[b]-self.carving[b])/580)
                c = shade*self.tones.get(index,1)
                if m == varnish:
                    c *= 1.23 if p[1]>176 else .86
                if m == wood:
                    # Darker recesses and edge rub at the lowest part of the carcass.
                    c *= min(1., .43+.57*max(0., (p[1]+275)/325))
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



# Frame and cornices. Tops of the four shelves plus the bottom form five bays.
for s in [-1,1]:
    x = s*365
    box(x,-13,960,30,380,1701,.69,bevel=1.2)
    box(s*354,160,960,54,47,1700,.59,bevel=2)
    box(s*349,-182,961,18,28,1702,.46)
for i in range(8):
    box((i-3.5)*88,-195,962,87.8,16,1707,rng.uniform(.19,.29))
ledge(0,796,-210,209,71,[(0,8),(3,3),(7,0),(31,0),(34,3),(36,3),(39,7)],.44)
ledge(0,800,-210,210,1810,[(0,10),(4,7),(15,2),(20,0),(34,0),(39,3),(40,6)],.50)
box(0,-27,1805,696,330,18,.51,0)
box(0,-26,116,699,328,14,.48,0,1.6)
for z in [438,766,1075,1431]:
    box(0,-24,z-6,700,336,12,.79,0,1)
    box(0,144,z-6,671,4,11,.96,0,1)
    for s in [-1,1]:
        for d in (-142,102):
            box(s*341,d,z-18,20,32,12,.46,1,1)

# Shaped bracket feet. A short return rolls down into the squared toe.
for s in [-1,1]:
    for face in [-1,1]:
        foot = [(382,0),(309,0),(307,6),(307,18),(304,24),(297,29),(287,32),
                (269,32),(251,29),(236,29),(224,32),(216,39),(210,48),(207,58),
                (207,71),(382,71)]
        polygon([(s*u,v) for u,v in foot],147 if face==1 else -190,43,.43)
        box(s*363,face*132,35.5,38,36,71,.41,1,1.4)

# The broad bottom panel, central glazing bar and latch stile all hang
# from ONE right-hand pivot. Positive Z rotation points the free edge out.
door = Mesh('Door',(324,190,113))
for s in [-1,1]:
    box(s*282,167,960,80,34,1694,.63,2,2,door)
    for v in [428,865,1243,1567]:
        oval(s*305,183.7,v,1.9,2.8,.75,.27,door,steps=7)
box(0,167,1750,484,34,114,.58,0,1.5,door)
box(0,167,746,484,34,108,.56,0,1.4,door)
box(0,167,155,484,34,84,.60,0,1.4,door)
box(0,165,1246.5,72,35,893,.52,2,1.3,door)
for s in [-1,1]:
    x = s*139
    box(x,167,1246.5,211,4,896,.99,part=door,mat=glass)
    mould(x,1246.5,169,211,898,[(0,0),(0,12),(2,15),(5,14),(10,10),(12,4),(12,0)],.43,door)
    mould(x,1246.5,165,212,899,[(0,0),(0,-12),(4,-13),(10,-10),(11,0)],.49,door)
for z in (326,936,1594):
    turned(324,190,z-30,[(0,3.5),(3,4),(7,3),(52,3),(56,4),(60,3.5)],.61,door,12,brass)
    box(318,186,z,12,6,45,.62,part=door,mat=brass)

# Round metal pull with a raised rim, central button and a small key opening.
def pull():
    rings = [[(-283+r*cos(a),d,1033+r*sin(a)) for a in np.arange(24)*pi/12]
             for d,r in [(183,13),(185,15),(188,15),(190,8),(195,8),(198,15),
                         (199,17.5),(203,17.5),(205,16),(205,14),(203,13),
                         (203,8),(205,7),(209,6),(210,3)]]
    door.surface(rings,.97,mat=brass,smooth=True)
    for d,r,t in [(184,6.4,.82),(185.1,4.5,.05)]:
        oval(-283,d,971,r,r,1.55,t,door,brass if t>.1 else wood,14)
        polygon([(-283+a*r,971+b*r) for a,b in
                 [(-.48,-.45),(-.88,-2.38),(.88,-2.38),(.48,-.45)]],d-.12,1.32,t,door,
                brass if t>.1 else wood)

pull()
mould(0,444.5,182,493,504,[(0,-12),(0,2),(3,6),(6,6),(7,4),(9,4),
                            (12,1),(14,1),(17,-5),(17,-12)],.42,door)

def carving():
    part = door
    x,z,d = -9,0,170
    part.carving = np.array((x,d,410))
    def spline(knots, steps=3, loop=False, weighted=False):
        p = np.asarray(knots,float)
        p = np.vstack((p[-1] if loop else p[0],p,p[:2] if loop else p[-1:]))
        pts = []
        for a,b,c,e in zip(p,p[1:],p[2:],p[3:]):
            m,n = (c-a)*.5,(e-b)*.5
            if weighted:
                # Short return at the petal tip follows the local chord.
                chord = hypot(*(c-b)[:2])
                m *= 2*chord/(chord+hypot(*(b-a)[:2]))
                n *= 2*chord/(chord+hypot(*(e-c)[:2]))
            for j in range(steps):
                t = j/steps
                pts.append(b+(c-b)*(3-2*t)*t*t+t*(1-t)*((1-t)*m-t*n))
        if not loop:
            pts.append(p[-1])
        return pts


    # Matched stations around the routed opening and the outer field. The
    # remaining material is continuous all the way down to the narrow stem.
    half = [(0,612),(45,608),(83,591),(116,564),(138,523),(149,480),(150,453),
            (144,409),(126,378),(92,348),(52,332),(29,325),(19,315),
            (15,302),(14,261),(14,218),(13,209),(0,208)]
    edge = spline(half+[(-a,b) for a,b in half[-2:0:-1]],loop=True,steps=4)
    n = len(edge)//2
    shape = []
    for i in range(2*n):
        j = min(i,2*n-i)
        if j<=12:
            u,v = 242*j/12,692
        elif j<=36:
            u,v = 242,692-495*(j-12)/24
        else:
            u,v = 242*(n-j)/(n-36),197
        shape.append((u if i<n else -u,v))
    def rim(inset,depth):
        points = []
        for i,(a,b) in enumerate(edge):
            dx,dz = edge[(i+1)%len(edge)]-edge[i-1]
            r = inset/hypot(dx,dz)
            points.append((x+a+r*dz,depth,b-r*dx))
        return points

    box(0,162,444.5,486,16,497,.35,part=part)
    start = len(part.points)
    rings = [[(u,y,v) for u,v in shape] for y in [169,177]]
    rings += [rim(-2,177),rim(-.5,176),rim(1.2,171),rim(1.6,169.5)]
    part.surface(rings,.44,closed=True)
    for i in range(len(edge)*4,len(edge)*6):
        part.tones[start+i] = .45
    # Narrow joint in the veneered panel passes beside the flowers.
    for lower,upper,depth in [(209,343,177),(343,577,170),(577,681,177)]:
        box(76,depth-.1,(lower+upper)/2,1.18,.65,upper-lower,.13,part=part)
    seat = 0
    def lay(rings, tint, weights):
        begin = len(part.points)
        part.surface(rings,tint,mat=varnish,smooth=True)
        for i,tone in enumerate(weights):
            part.tones[begin+i] = tone
        assert len(part.points)-begin == len(weights)

    def cross_scale(path,i,width):
        # Limit the inside edge on tight turns so the section cannot fold
        # through the next one on a bent petal or stem.
        delta = path[min(len(path)-1,i+1)]-path[max(i-1,0)]
        if 0 < i < len(path)-1:
            a,b = path[i-1][:2]-path[i][:2],path[i+1][:2]-path[i][:2]
            area = abs(a[0]*b[1]-b[0]*a[1])
            if area>1e-6:
                width = min(width,.36*hypot(*a)*hypot(*b)*hypot(*delta[:2])/area)
        return width/hypot(*delta[:2])

    # Variable width lobes. Profiles cross the stalk, ridge or central cut
    # along its normal. Each end has its own tangent and width.
    def line(points, height, tint=.29, mirror=True, steps=3):
        nonlocal seat
        profile = [(-.91,0,.45),(-1,.49,.63),(-.75,.85,.9),(0,1,1.08),
                   (.75,.85,.9),(1,.49,.63),(.91,0,.45)]
        curve = spline(points,steps)
        for s in ([1,-1] if mirror else [1]):
            seat += 1
            rings,weights = [],[]
            for i,(u,v,w) in enumerate(curve):
                dx,dz,_ = curve[min(i+1,len(curve)-1)]-curve[max(0,i-1)]
                r = cross_scale(curve,i,max(.35,w)*.665)
                ring = []
                for f,h,t in profile:
                    depth = -1.24-seat*.019 if h==0 else (height+seat*.009+1.2)*h*min(1,.49+.13*w)
                    ring.append((x+s*(u+f*r*dz),d+depth,z+v-f*r*dx))
                    weights.append(t)
                rings.append(ring)
            lay(rings,tint,weights)


    # The individual folded lobes are lofted along curved, flaring axes.
    def lobe(curve,depth,tint):
        nonlocal seat
        seat += 1
        path = spline(curve,4,weighted=True)
        rings,tones = [],[]
        for i,(a,b,w) in enumerate(path):
            dx,dz,_ = path[min(len(path)-1,i+1)]-path[max(i-1,0)]
            scale = cross_scale(path,i,max(.4,w)*.63)
            ring = []
            for t,h,c in [(-.28,0,.38),(-.95,.13,.47),(-1,.56,.64),(-.86,.8,.85),(-.53,.99,1.07),
                          (-.23,.96,.92),(0,.84,.61),(.21,.96,.98),(.56,1,1.1),
                          (.88,.8,.83),(1,.55,.58),(.95,.13,.49),(.28,0,.41)]:
                y = d-1.65-.074*seat if h==0 else d+depth*h*min(1,.57+w*.037)
                ring.append((x+a+dz*scale*t,y,b-dx*scale*t))
                tones.append(c)
            rings.append(ring)
        lay(rings,tint,tones)

    # Three reeded stems merge at the narrow root.
    line([(0,208,9),(0,364,8),(0,451,7)],10,.36,mirror=False)
    line([(9,208,6),(8,361,6),(8,432,7),(21,470,7),(53,501,7),
          (82,503,7),(106,484,6)],10,.46,steps=6)
    line([(5,220,4),(5,376,4),(9,435,5),(24,461,7),(43,460,7),
          (55,442,6),(59,404,4)],9.2,.45,steps=5)
    oval(x,169.6,464,7.7,8,11,.32,door,varnish,14)
    for s in [-1,1]:
        # Upright fan flanked by two recurved side leaves.
        lobe([(s*8,476,6),(s*23,516,14),(s*42,536,17),(s*55,536,14),
              (s*63,524,3)],9,.37)
        lobe([(s*10,475,9),(s*20,516,15),(s*42,547,14),(s*55,549,3)],10,.43)
        lobe([(s*6,480,10),(s*17,534,13),(s*34,558,13),(s*46,565,2)],11,.41)
        lobe([(s*4,474,6),(s*12,517,12),(s*15,566,13),(s*12,574,4)],12,.39)
    lobe([(0,474,12),(0,526,20),(0,568,22),(0,588,17),(0,596,10),(0,599,2)],14,.40)

    def bell(cx,cz,lean,size):
        # Four nodding flowers. One broad low central petal and two pairs
        # of rolled wings with finer ridges at their raised tips.
        for side in (-1,1):
            def blade(knots,rise,tint):
                lobe([(cx+size*(u*side+lean*v),cz-v*size,w*size) for u,v,w in knots],rise,tint)
            blade([(0,2,5),(18,15,11),(35,17,11),(42,15,6),(44,12,1)],8,.44)
            blade([(0,1,7),(14,19,13),(31,26,14),(39,25,9),(42,21,2)],10,.39)
            blade([(0,3,6),(12,24,17),(24,35,17),(34,36,12),(40,30,2)],11,.42)
            blade([(1,3,8),(10,28,18),(18,44,17),(26,47,11),(32,43,2)],12,.34)
            blade([(1,3,10),(7,32,15),(10,53,14),(13,61,10),(18,56,3)],13,.38)
        lobe([(cx+size*lean*v,cz-size*v,size*w) for v,w in
              [(0,5),(9,15),(36,19),(60,18),(73,10),(77,2)]],15,.41)
    for s in [-1,1]:
        bell(106*s,485,.218*s,.972)
        bell(59*s,409,.078*s,1.045)

carving()
case,leaf = body.build(),door.build()
leaf.parent = case
case['referenceViews'] = [1281277822]
case['limis'] = 'https://www.limis.lt/valuables/e/805307/1281277787'
case['units'] = 'metres'
case['estimatedStorageLevels'] = 5
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start,scene.frame_end = 0,18
leaf.rotation_mode = 'QUATERNION'
for frame in [0,18]:
    a = radians(101*frame/18)/2
    leaf.rotation_quaternion = (cos(a),0,0,sin(a))
    leaf.keyframe_insert(data_path='rotation_quaternion',frame=frame)
action = leaf.animation_data.action
action.name = 'OpenDoor'
for curve in action.fcurves:
    for k in curve.keyframe_points:
        k.interpolation = 'LINEAR'
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_extras=True,
                          export_animations=True,export_force_sampling=False,
                          export_image_format='JPEG',export_vertex_color='ACTIVE',export_jpeg_quality=92)
print(target,target.stat().st_size)
