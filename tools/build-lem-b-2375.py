"""Rebuild LEM B 2375 in Blender 4.2 LTS.
blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-2375.py

Millimetres in X and depth (towards viewer), height in survey levels. Front at glTF +Z.
The corner of the top is restored. Joinery and travel are estimates.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from math import cos, sin, pi, radians, sqrt, hypot
import random
import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2375.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(2375)

# LIMIS lists L82 W52 H94 cm. Fitting the two views independently gives
# frontal width/height ~1.145 and ~1.137. The L/H exchange is a hypothesis.
# Keep the original 0..940 elevation grid for the measured carving locations.
LEVEL = 820/940
TO_METRES = np.array([.001,-.001,.001*LEVEL])
POST = 411
HINGE = 376


def material(name, color, roughness, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return m


# The inside of the right stile carries the two-line inventory mark from bv2.
def inventory_mark(rgb):
    alphabet = {
        '1':'022028', '2':'02104051530858', '3':'0050244455471807',
        '4':'400555 4148', '5':'50101444564808', '7':'005018',
        '8':'1434535140100114051748574514', '-':'0454',
        'L':'000858', 'B':'08003051432404 044455573808', 'M':'0800245058'
    }
    # The first 116 rows of the door atlas are reserved for this stile.
    v,u = np.mgrid[:116,944:1024]
    xx,zz = (v-6)/2, (u-12)/1.55+115
    for line,text in enumerate(['11748 LBM','B-2375']):
        for i,char in enumerate(text):
            if char==' ':
                continue
            x = 46-i*4.35-line*.85
            z = 745-10*line-.22*i
            for stroke in alphabet[char].split():
                path = [(x-int(a)*.59,z-int(b)*.93) for a,b in zip(stroke[::2],stroke[1::2])]
                for p,q in zip(path,path[1:]):
                    a,b = np.subtract(q,p)
                    t = np.clip(((xx-p[0])*a+(zz-p[1])*b)/(a*a+b*b),0,1)
                    r = np.hypot(xx-p[0]-t*a,zz-p[1]-t*b)
                    rgb[:116,944:1024] *= (.18+.82*np.clip((r-.39)*1.85,0,1))[:,:,None]


def timber(panel=False, worn=False):
    # Longitudinal grain, wavy growth bands, pores and patchy finish.
    n = 1024
    rand = np.random.default_rng(2375)
    y, x = np.mgrid[:n, :n]/n

    def noise(w, h):
        grid = rand.normal(size=(h+1, w+1))
        a, b = x*w, y*h
        i, j = a.astype(int), b.astype(int)
        u, v = a-i, b-j
        u, v = u*u*(3-2*u), v*v*(3-2*v)
        return ((1-u)*grid[j, i]+u*grid[j, i+1])*(1-v)+((1-u)*grid[j+1, i]+u*grid[j+1, i+1])*v

    grain = y+.025*noise(3, 9)+.004*noise(9, 26)
    rings = np.sin(grain*389 + noise(3, 18)*1.2)
    fibres = noise(55, 900)
    chips = np.maximum(noise(14, 35)+noise(35, 99)*.6+fibres*.3-1.8, 0)
    field = (noise(4, 9)*6+noise(10, 44)*4+fibres*6+noise(1024, 1024)*10+
             noise(18, 320)*4+np.sin(880*grain)*2-26*np.maximum(rings-.56, 0)+chips*67)
    if panel:
        # Arched growth rings on the door fields. The two doors use
        # different portions of the same board.
        a = y-.5+.012*noise(5,3)+.004*noise(12,9)
        b = x-.28+.012*noise(7,5)
        arc = np.hypot(a*1.32,b*.38)+.0015*noise(12,28)
        figure = np.sin(arc*790+2*noise(5,15))
        field = field*.65+fibres*4+5*np.sin(arc*221)-18*np.maximum(figure-.27,0)+noise(12,54)*4
    # Thin rubbed streaks and scattered pits in the old finish.
    for _ in range(1730):
        row,col = rand.integers(n,size=2)
        line = np.arange(int(rand.uniform(3,19)))
        angle = rand.uniform(-1.5,1.5)
        y1,x1 = (row+line*np.sin(angle)).astype(int),(col+line*np.cos(angle)).astype(int)
        valid = (y1>=0)&(y1<n)&(x1<n)
        field[y1[valid],x1[valid]] += rand.uniform(-46,69)
    for _ in range(4900):
        row, col = rand.integers(n,size=2)
        span = 1+int(rand.exponential(3))
        field[row,col:col+span] += rand.uniform(-49,58)
    pixels = np.ones((n, n, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip((np.array([170, 110, 59])+field[..., None]*[1.1, 1, .76])/255, 0, 1)
    if panel:
        inventory_mark(pixels[:,:,:3])
    if worn:
        # Reserve a smaller, desaturated swatch for the low turned feet.
        n = 512
        pixels = pixels[:n,:n].copy()
        pixels[:,:,:3] = np.clip((np.array([143,119,97])+field[:n,:n,None]*1.05)/255,0,1)
        pixels[:,-1] = pixels[:,0]
    img = bpy.data.images.new('Worn base' if worn else 'Arched grain' if panel else 'Cabinet wood', n, n, alpha=False)
    img.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as path:
        img.filepath_raw = str(Path(path)/'veneer.jpg')
        img.file_format = 'JPEG'
        img.save()
        img.pack()
    m = material('Rubbed foot' if worn else 'Door panels' if panel else 'Stained timber',
                 (1, 1, 1, 1), .76 if worn else .51)
    tex = m.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = img
    m.node_tree.links.new(tex.outputs[0], m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return m


wood = timber()
field_wood = timber(True)
foot_wood = timber(worn=True)
brass = material('Worn lock plates', (.34,.30,.245,1), .54, .59)
paint = material('Blue specks', (.24,.48,.56,1), .66)
ink = material('Keyhole', (.036,.023,.016,1), .76)
parts,motion = {},{}
base = 'LEM B 2375'


class Mesh:
    def __init__(self, name, pivot):
        self.name, self.pivot = name, np.array(pivot)
        self.points, self.faces, self.shading = [], [], []
        self.tones = {}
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
        local = (np.array(self.points)-self.pivot)*TO_METRES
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
                local_p = np.array(p)-[0,0,470]
                scale = 1270 if b==2 else 1050
                u, v = local_p[a]/1390, local_p[b]/scale
                if grain==4:
                    # Follow the turning continuously over both flares and
                    # necks. Keep the cylindrical seam inside the post.
                    dz = (p[2]-(726 if p[2]>500 else 307))*LEVEL
                    depth = p[1]-229
                    if abs(p[0]-POST*np.sign(p[0]))>29 and abs(normal.x)>.7:
                        uv[k].uv = off[0]+dz/215,off[1]+depth/205
                    else:
                        angle = np.arctan2(dz,depth)
                        if abs(abs(angle)-pi)<.0001:
                            angle = pi if normal.z>0 else -pi
                        uv[k].uv = off[0]+angle*23/390,off[1]+p[0]/710
                elif m==foot_wood:
                    # Unwrap each turned profile continuously around its axis.
                    # Split at the back, never at the front diagonal.
                    dx = p[0]-POST*np.sign(p[0])
                    dy = p[1]-204
                    if abs(normal.z)>.9999:
                        uv[k].uv = (.5+dx/124,.5+dy/124)
                    else:
                        angle = np.arctan2(dx,dy)
                        if abs(abs(angle)-pi)<.0001:
                            angle = pi if normal.x>0 else -pi
                        uv[k].uv = (angle/(2*pi)+.5,.12+p[2]/140)
                elif m == field_wood and patch==(0,0):
                    uv[k].uv = ((12+1.55*(p[2]-115))/1024,(6+2*p[0])/1024)
                elif m == field_wood and other==1:
                    uv[k].uv = (.5+(p[2]-433)/660, .51+(abs(p[0])-188)/390+.064*np.sign(p[0]))
                else:
                    uv[k].uv = off[0]+u, off[1]+v
                c = shade*self.tones.get(index,1)
                if m == wood:
                    if self.name==base and abs(p[0])<420 and 104<p[2]<919:
                        c *= min(1., .29+.71*max(0., (p[1]+180)/390))
                    if self.name==base and 113<p[2]<919 and abs(p[0])<=422 and p[1]<184:
                        c *= .51
                    if self.name==base and p[2]<920 and abs(p[0])>430 and p[1]<184:
                        c *= 1.22
                if m==foot_wood:
                    c *= np.interp(p[2],[0,9,20,32,43,47,52,60,66,74,81,83],
                                   [.48,.51,.84,1.11,.83,.54,.98,.44,.41,1.08,.96,.53])
                colors.data[k].color = (min(.995,c), min(.995,c*(.95+.05*c)),
                                        min(.995,c*(1.03-.03*c)), 1.)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = self.pivot*TO_METRES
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


def turned(x, d, z, profile, tint, part=body, count=24, mat=wood):
    rings = [[(x+r*cos(i*2*pi/count), d+r*sin(i*2*pi/count), z+h)
              for i in range(count)] for h, r in profile]
    part.surface(rings, tint, mat=mat, smooth=True)


def polygon(points, d, thickness, tint, part=body, mat=wood):
    part.surface([[(x, depth, z) for x, z in points] for depth in (d, d+thickness)], tint, mat=mat)


def oval(x, d, z, w, h, depth, tint, part=body, mat=wood, steps=10):
    rings = [[(x+w*r*cos(i*2*pi/steps), d+depth*t, z+h*r*sin(i*2*pi/steps))
              for i in range(steps)] for t, r in [(0,.86),(.4,1),(.82,.7),(1,.32)]]
    part.surface(rings, tint, mat=mat, smooth=True)



# Chamfered work surface with a continuous, repaired nose.
ledge(0,940,-260,260,922,[(0,1),(2,0),(5,0),(10,2),(14,5),(17,9),(18,13)],.99)
# The sides stop short of the projecting pilasters. Eight boards close the back.
for s in [-1,1]:
    box(s*434,-31,506,25,425,840,.76,bevel=1)
    box(s*410,158,507,64,65,833,.49,bevel=1.5)
    box(s*POST,203,837,70,42,166,.59,bevel=1)
    # The upper cove is cut back behind the face of the long stile.
    box(s*POST,198,355,60.5,25,542,.55,bevel=1)
    box(s*POST,192,661,60,15,73,.53,bevel=.6)
    box(s*410,-208,45,56,62,90,.43,bevel=1.2)
    # Drawer runners and side guides.
    box(s*360,-20,774,36,426,21,.45,1,1)
    box(s*380,-32,831,12,381,112,.47,1)
    for d in [-170,95]:
        box(s*412,d,382,22,50,20,.41,1,1)
for i in range(8):
    box(105.6*(i-3.5),-234,508,105.4,15,837,rng.uniform(.42,.61))
box(0,-17,99,851,418,24,.53,0,1)
box(0,200,99,764,41,26,.60,0,2)
box(0,-24,401,844,414,18,.54,0,1)
box(0,-22,761,841,407,14,.37,0)
box(0,203,766,758,39,23,.66,0,1.4)
box(0,204,909,755,33,27,.56,0,1.5)

# Half section of the horizontal turning, measured from its centre seam.
# Axial distance / half length, radius / outside radius, finish multiplier.
# Two narrow flares share a cove. Their backs sweep into the necks, then
# a small fillet and a scribed line separate each neck from the end disc.
TURNING = [
    (0,.842,.36),(.034,.848,.52),(.066,.870,.76),(.092,.912,1.02),
    (.120,.967,1.45),(.138,.989,1.72),(.158,1,2.05),(.178,.998,1.8),
    (.201,.978,1.36),(.231,.936,1.05),(.273,.878,.93),(.320,.826,.84),
    (.367,.792,.8),(.417,.77,.78),(.470,.762,.76),(.513,.766,.8),
    (.553,.787,.83),(.586,.824,.95),(.610,.890,1.3),(.628,.925,1.34),
    (.645,.920,.95),(.660,.881,.46),(.675,.879,.38),(.688,.958,1.23),
    (.706,.99,1.4),(.728,1,1.2),(.963,1,1.18),(.989,.989,1.47),
    (1,.961,1.21),
]


def roll(x,z,d,width,r,pin=False,lower=False):
    if pin:
        right = [(0,1.04,1),(.056,1.04,1),(.08,.91,1),(.105,1,1),(.145,1,1),
                 (.735,1,1.43),(.765,1,1.43),(.92,1,1.43),(.982,.965,1.43),(1,.88,1)]
    else:
        score = .56 if lower else .716
        right = TURNING+[(1,score+.049,1),(.99,score+.029,1.3),(.932,score,.24),
                         (.946,score-.023,.32),(.995,score-.043,.85),(1,score-.076,.88)]
    profile = [(-a,b,tone) for a,b,tone in right[:0:-1]]+right
    n = 32 if pin else 48
    rings = []
    for a,b,_ in profile:
        ring = []
        for i in range(n):
            t = i*2*pi/n
            cut = pin and .145<=abs(a)<=.735 and i==n-2
            radius = r*b-(1.25 if cut else 0)
            ring.append((x+a*width/2,d+radius*LEVEL*cos(t),z+radius*sin(t)))
        rings.append(ring)
    start = len(body.points)
    body.surface(rings,.58,0 if pin else 4,smooth=True)
    for i,(a,_,tone) in enumerate(profile):
        for j in range(n):
            shadow = .58+.42*max(0,cos(j*2*pi/n))
            if not pin:
                shadow *= 1+.32*sin(j*2*pi/n)
            if pin and .145<=abs(a)<=.735 and j in (n-2,n-1):
                body.tones[start+i*n+j] = 2.5 if j==n-2 else .48
            else:
                body.tones[start+i*n+j] = tone*shadow


def tablet(x,z,d,w,h,depth):
    rings = [rect(x,d+depth*t,z,w*sw,h*sh) for t,sw,sh in
             [(0,1,1),(.08,.98,.99),(.21,.84,.95),(.32,.81,.94),(.43,.68,.86),
              (.59,.57,.82),(.74,.52,.80),(.77,.43,.79),(.88,.44,.78),(.97,.36,.76),(1,.3,.74)]]
    start = len(body.points)
    body.surface(rings,.61)
    for i,tone in enumerate([.38,.57,.98,.48,.74,.99,1.15,.24,1.55,1.19,1.32]):
        for j in range(4):
            body.tones[start+i*4+j] = tone


# Triangulate the cut lines as constraints in the surface itself. The
# border ring is stitched to a recessed back, including new edge vertices.
def carved_face(points,edges,project,shade,back=202.25,side=.54):
    vertices,_,triangles,*_ = delaunay_2d_cdt([Vector(p) for p in points],edges,[],0,.0001)
    start = len(body.points)
    patch = (rng.random(),rng.random())
    perimeter = set()

    def face(ids,tone):
        body.faces.append(tuple(start+i for i in ids))
        body.shading.append((wood,tone,2,patch,False))

    for p in vertices:
        body.points.append(project(*p))
    for tri in triangles:
        face(tri,shade(*(sum(vertices[k][axis] for k in tri)/3 for axis in (0,1))))
        for a,b in zip(tri,tri[1:]+tri[:1]):
            if (b,a) in perimeter:
                perimeter.remove((b,a))
            else:
                perimeter.add((a,b))
    border = dict(perimeter)
    root = a = next(iter(border))
    centre = len(vertices)
    body.points.append((sum(body.points[start+k][0] for k in border)/len(border),back,
                        sum(body.points[start+k][2] for k in border)/len(border)))
    bottom = {}
    for k in border:
        x,_,z = body.points[start+k]
        bottom[k] = len(body.points)-start
        body.points.append((x,back,z))
    while True:
        b = border.pop(a)
        face([a,b,bottom[b],bottom[a]],side)
        face([bottom[a],bottom[b],centre],.39)
        a = b
        if a==root:
            break
    assert not border


def scroll_cheek(x):
    # Undercut the end of the drawer stile around the circular score.
    # The turn ends halfway into the cheek, leaving wood above and below.
    outline = [(180,692),(180,754.5),(226,754.5),(226,745.5)]
    for i in range(1,24):
        a = pi*i/24
        outline.append((226-14*sin(a),726+19.5*cos(a)))
    outline += [(226,706.5),(226,692)]
    start = len(body.points)
    front = len(body.shading)
    body.surface([[(x+t*31.65,d,z) for d,z in outline] for t in (-1,1)],.69)
    # Cast shade from the drawer and scroll onto the two short flats.
    for i in (2,len(outline)-2):
        mat,_,grain,patch,smooth = body.shading[front+i]
        body.shading[front+i] = (mat,.22,grain,patch,smooth)
    for k in range(len(outline)):
        for offset in (0,len(outline)):
            body.tones[start+offset+k] = .79 if 3<=k<len(outline)-1 else 1


def lattice(x,z,s,phase):
    # One continuous ogee from the small bead into the large scroll.
    # Dimensions below are offsets along the post and depths in mm.
    contour = [(-29,228),(-26,223),(-23,218),(-17,213),(-11,210),
               (-6,208.6),(0,208),(6,208.3),(12,209.5),(17,211.3),
               (20,213),(23,215.3),(25,217.5),(27,220.1),(29,222.9),
               (30,224.28),(31,224.28)] if s>0 else [
               (-29,228),(-24,225),(-19,222),(-14,220),(-7,219),
               (0,219.6),(7,221),(12,223),(17,226),(22,230),
               (26,234),(29,236),(31,236),(33,230),(37,228),(49,228)]
    w,h = 22,21
    slope,step = .82,15.4
    verts,edges = [],[]
    def segment(p,q):
        edges.append((len(verts),len(verts)+1))
        verts.extend([p,q])
    half = 31.65 if s>0 else 31
    for y,_ in contour:
        segment((-half,y),(half,y))
    for offset in [-1.04,0,1.04]:
        a,b = w+offset,h+offset
        for sign in [-1,1]:
            segment((-a,sign*b),(a,sign*b))
            segment((sign*a,-b),(sign*a,b))
            for k in range(-3,4):
                c = k*step+phase+1.28*offset
                lo,hi = max(-w,(-h-c)/slope),min(w,(h-c)/slope)
                if hi>lo:
                    segment((lo*sign,lo*slope+c),(hi*sign,hi*slope+c))
    def groove(u,v):
        edge = max(abs(u)-w,abs(v)-h)
        if edge>0:
            return min(1.,edge/1.04)
        dist = min(abs((v+sign*slope*u-phase+step/2)%step-step/2) for sign in [-1,1])
        return min(1.,dist/1.33,-edge/1.04)
    offsets,depths = zip(*contour)
    def xyz(u,v):
        return (x+u,np.interp(v,offsets,depths)+1.72*groove(u,v),z+s*v)
    def tone(u,v):
        f = groove(u,v)
        if f>=.999:
            tone = .30 if abs(u)<w and abs(v)<h else .49
            if s>0:
                tone *= np.interp(v,[-29,-10,9,23,31],[1.18,1,.76,.48,.31])
            return tone
        return .20 if groove(u+.17,v+.45)>f else 2.18
    carved_face(verts,edges,xyz,tone,194 if s>0 else 202.25,.7 if s>0 else .54)


def sun(x,z,s):
    # Seven lance-shaped cuts around a small incised half-circle.
    pts,edges = [],[]
    def line(row):
        start = len(pts)
        pts.extend(row)
        edges.extend((i,i+1) for i in range(start,len(pts)-1))
    def arc(r):
        return [(r*cos(pi*i/28),r*sin(pi*i/28)) for i in range(29)]
    for r in (6.1,7.35,8.6,28,30.5):
        line(arc(r))
    cuts = []
    for i in range(7):
        a = (i+1)*pi/8
        def ray(r,w):
            return (r*cos(a)-w*sin(a),r*sin(a)+w*cos(a))
        points = [ray(r,w) for r,w in [(12,0),(21,-1.8),(26,.0),(21,1.8),(12,0)]]
        line(points)
        mid = ray(20,0)
        for p in points[:4]:
            line([p,mid])
        cuts.append(mid)
    def xyz(u,v):
        r = hypot(u,v)
        tip = min(hypot(u-a,v-b) for a,b in cuts)<.1
        depth = 2.5 if tip else 1.96 if abs(r-7.35)<.1 else 1.5 if r>29 else 0
        return (x+u,230-depth-.0035*v*v,z+s*v)
    def shade(u,v):
        r = hypot(u,v)
        if 6<r<8.6:
            return 1.28 if r<7.3 else .22
        for a,b in cuts:
            # Shade only faces inside the lance, leaving the wood between cuts.
            h = (a*u+b*v)/20
            if abs(u*b-v*a)<36*min((h-12)/9,(26-h)/5):
                return .31 if (u-a)*b>(v-b)*a else 1.94
        return .36 if r<28 else .81
    carved_face(pts,edges,xyz,shade)


def post_foot(x):
    # Wide face under the scroll narrows to a ridge at the turned collar.
    # Matching vertices along each arris keep both triangular side cuts flat.
    rings = []
    for z,half,front in [(82,1.5,237),(84,1.85,237),(268,28,223),(278,29,223)]:
        rings.append([(x-30.8,184,z),(x+30.8,184,z),(x+30.8,208,z),(x+30,210,z),
                      (x+half,front,z),(x-half,front,z),(x-30,210,z),(x-30.8,208,z)])
    start=len(body.points)
    body.surface(rings,.78)
    for i in range(4):
        for j,tone in enumerate([.72,.72,.82,.72,1.26,1.26,.72,.82]):
            body.tones[start+i*8+j]=tone
    # Small floor pad, squat bun, two lips framing a recessed neck, top torus.
    turned(x,204,0,[(0,29),(2,32),(5,34),(7,34),(8,32),(9,35),
                    (12,41),(16,47),(21,51),(25,52.5),(29,52.7),(33,51.8),
                    (37,49),(41,44),(44,39),(46,35),(47.5,35),(49,36),
                    (51,35),(52.5,31),(54,28),(57,26),(60,26),(62,27),
                    (64,30),(65,33),(67,37),(70,39),(74,40),(77,39.5),
                    (80,37.5),(82,34),(83,32)],.8,count=48,mat=foot_wood)


def pilaster(s):
    x = s*POST
    tablet(x,839,223,33,108,16)
    post_foot(x)
    # Heights estimated independently from the two photographs using
    # the drawer rail and the top of the foot as local registration points.
    roll(x,307,229,63,26.6,lower=True)
    box(x,205,307,62.7,46,54,.35,bevel=.8)
    ledge(x,63.5,181,230,275,[(0,1.4),(1,.35),(2.3,0),(4,.22),(5,.95)],.76)
    scroll_cheek(x)
    roll(x,726,229,63,26.6)
    tablet(x,522,208,43,152,29)
    for sign,z,base_z in [(1,661,626),(-1,381,419)]:
        lattice(x,z,sign,7.64 if s*sign>0 else 8.05)
        box(x,216,base_z,61.5,26,15,.47,bevel=1)
        sun(x,base_z-sign*6, -sign)
        roll(x,base_z,231.5,64,8.7,True)
    # Isolated surviving paint spatters on the feet and right stile.
    if s>0:
        for z,r,w in [(18,48,2.1),(23,51.5,2.6),(29,52.5,3),(34,51,3.6),(39,46,3.4)]:
            oval(x-5,204+r-2,z,w,4.3,2.9,.85,mat=paint,steps=8)
    else:
        oval(x-21,250,26,3,6,3,.98,mat=paint)
        oval(x-9,241,74,4.3,3,2,.78,mat=paint)


def keyhole(part,x,d,z,scale=1):
    oval(x,d,z+3*scale,3.8*scale,4.3*scale,1,.02,part,ink,16)
    poly = [(x+a*scale,z+b*scale) for a,b in [(-2.2,2),(-3.6,-9),(3.6,-9),(2.2,2)]]
    polygon(poly,d+.09,.84,.03,part,ink)


def escutcheon(part,x,z):
    # Scalloped iron plate with pointed tips and a stepped border.
    side = [(0,53),(2,48),(6,45),(5,41),(3,38),(5,35),(9,36),(12,32),
            (11,28),(8,26),(8,21),(11,18),(10,15),(14,13),(16,7),(15,4),(12,0)]
    half = side+[(a,-b) for a,b in side[-2::-1]]
    edge = half+[(-a,b) for a,b in half[-2:0:-1]]
    rings = [[(x+a*f,depth,z+b*f) for a,b in edge] for depth,f in
             [(210.5,1),(213,1),(213.6,.95),(213.4,.91),(213.8,.84)]]
    part.surface(rings,.79,mat=brass)
    keyhole(part,x,213.72,z)
    for a,b in [(-9,8),(9,8),(0,40),(0,-40)]:
        oval(x+a,213.65,z+b,1.4,1.4,.92,.37,part,brass,8)


def leaf(s):
    name = 'LeftDoor' if s<0 else 'RightDoor'
    x,z = 188.5*s,433
    part = Mesh(name,(s*HINGE,216,115))
    motion[name] = 90*s
    # Separate rails and stiles allow cross-grain and longitudinal timber.
    for side in [-1,1]:
        if s==1 and side==-1:
            # The first end cap faces into the cupboard.
            cap = len(part.shading)+8
        box(x+side*163,198,z,46,26,636,.63,2,1.1,part)
        if s==1 and side==-1:
            part.shading[cap] = (field_wood,.95,2,(0,0),False)
        box(x,198,z+side*293,280,26,50,.60,0,.85,part)
    box(x,194,z,284,12,540,.64,2,1,part,field_wood)
    mould(x,z,211,288,544,[(0,-9),(0,0),(2,3.7),(4,4.5),(7,4.3),(8,2),
          (11,.3),(13,-2),(15,-1),(16,-1.5),(18,-6),(19,-10),(19,-13)],.54,part)
    mould(x,z,185,283,539,[(0,7),(0,.9),(3,0),(9,1),(15,3.7),(17,6.5)],.72,part)
    escutcheon(part,s*32,483)
    for h in [226,648]:
        turned(s*HINGE,216,h-21,[(0,2),(3,2.7),(4,2.5),(36,2.5),(39,2.7),(42,2)],
               .39,part,12,brass)
        box(s*(HINGE-3),211,h,5,2.4,33,.29,part=part,mat=brass)
    # Mortise lock visible along the free edge on the open photograph.
    box(s*3,198,483,2.2,16,84,.45,part=part,mat=brass)
    box(s*2,198,493,1,9,23,.13,part=part,mat=brass)
    return part


for s in (-1,1):
    pilaster(s)
    leaf(s)

drawer = Mesh('Drawer',(0,0,0))
motion['Drawer'] = 333
box(0,207,836,745,26,108,.65,0,1.9,drawer)
box(0,-14,790,725,418,10,.87,0,1,drawer)
for s in (-1,1):
    box(s*356,-14,832,14,418,81,.9,1,1,drawer)
box(0,-215,832,698,14,81,.79,0,.8,drawer)
keyhole(drawer,0,219.9,836,1.25)
# Remnant and fixing heads to the sides of the exposed key slot.
box(-36,220,837,8,3.4,36,.5,bevel=.8,part=drawer,mat=brass)
for s in (-1,1):
    for z in (824,850):
        oval(37*s,220.3 if s<0 else 219.8,z,2.45,2.45,2.1,.36,drawer,brass,10)

objects = {name: part.build() for name,part in parts.items()}
objects[base]['referenceViews'] = [1282597277,1282597285]
objects[base]['limis'] = 'https://www.limis.lt/valuables/e/805307/1282597244'
objects[base]['units'] = 'metres'
objects[base]['dimensionBasis'] = 'Photo estimate, W/D/H 94/52/82 cm. LIMIS lists ilgis 82, plotis 52, aukštis 94 cm.'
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
