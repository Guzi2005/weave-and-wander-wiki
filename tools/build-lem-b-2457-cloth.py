"""Blender 4.2: build the removable embroidered top cloth for LEM B 2457.
The front decoration is drawn in cloth coordinates, not sampled from a photo.
The hidden field is plain. Place both GLBs at the same origin (floor centre).
"""
import math
from pathlib import Path
from tempfile import TemporaryDirectory
import bpy
import numpy as np

target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2457-cloth.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(2457)
sin,cos,pi = math.sin,math.cos,math.pi


def embroidered():
    n = 2048
    coords = np.arange(n,dtype='f')
    y,x = coords[:,None],coords[None,:]
    weave = (np.cos(1.93*(x+y))+np.sin(2.23*(x-y)))*5
    surface = 244+weave+rng.standard_normal((n,n),dtype='f')*3
    pixels = np.ones((n,n,4),dtype='f')
    rgb = pixels[:,:,:3]
    rgb[:] = surface[:,:,None]*[1,.982,.96]

    # Anchor the embroidery to the corner, allowing a small skew in the hem.
    def map_point(point):
        a,b = point
        v = (b-170-.066*(a-935))*.614
        u = (a-935)*.613+.049*v
        return np.array([u+270,225-v])*n/540

    def stitch(a,b,width,color):
        p,q = map_point(a),map_point(b)
        r = width*1.16
        x0,y0 = np.maximum(0,np.floor(np.minimum(p,q)-r-2)).astype(int)
        x1,y1 = np.minimum(n,np.ceil(np.maximum(p,q)+r+2)).astype(int)
        if x0>=x1 or y0>=y1:
            return
        vx,vy = coords[x0:x1][None,:]-p[0],coords[y0:y1][:,None]-p[1]
        dx,dy = q-p
        t = np.clip((vx*dx+vy*dy)/(dx*dx+dy*dy+.001),0,1)
        dist = np.hypot(vx-t*dx,vy-t*dy)
        mask = np.clip(r+.67-dist,0,1)
        thread = .93+.08*np.cos((vx*dx+vy*dy)*1.72/(np.hypot(dx,dy)+.001))
        shade = thread+.12*np.cos(2.35*dist/(r+.01))+.075*rng.standard_normal(dist.shape)
        local = rgb[y0:y1,x0:x1]
        local += mask[:,:,None]*(np.asarray(color)*shade[:,:,None]-local)

    def curve(a,b,c,width,color,end=None):
        last = np.array(a)
        for t in np.linspace(.0625,1,16):
            p = (1-t)**2*np.array(a)+2*t*(1-t)*np.array(b)+t*t*np.array(c)
            mix = max(0,t-.57)/.43
            dye = np.array(color)*(1-mix)+np.array(end if end else color)*mix
            stitch(last,p,width*(.61+.44*sin(pi*t)),dye)
            last = p

    gold = (244,193,83)
    for a,b,w,h in [(758,162,16,16),(803,179,23,23),(805,220,16,19),
                    (843,261,22,23),(1060,237,20,24),(1094,236,13,16),
                    (1060,278,13,15),(1016,314,24,25),(980,315,18,20),(912,427,18,22)]:
        corners = [(a-3,b-h),(a+w,b),(a+3,b+h),(a-w,b),(a-3,b-h)]
        for p,q in zip(corners,corners[1:]):
            stitch(p,q,7.1,gold)
    for a,b,c in [((843,219),(872,258),(922,226)),((940,234),(963,284),(999,255))]:
        for off,color in [(9,(151,194,183)),(4,(190,216,184)),(0,(72,144,99))]:
            curve((a[0],a[1]+off),(b[0],b[1]+off),(c[0],c[1]+off),6,color)
    green = (67,132,85)
    for a,b,c in [((902,311),(917,296),(940,322)),((903,308),(899,300),(910,285)),
                  ((912,311),(926,286),(935,318)),((945,321),(951,306),(961,302)),
                  ((947,319),(957,312),(975,317))]:
        for shift in (-2,0,2):
            curve(a,(b[0]+shift*2,b[1]+shift),c,4,green)
    purple = (120,52,134)
    for a,b,angle,count in [(942,323,.05,12),(900,310,1.06,10)]:
        def rot(u,v):
            return (a+u*cos(angle)-v*sin(angle), b+u*sin(angle)+v*cos(angle))
        for j,k in enumerate(np.linspace(-1,1,count)):
            stem = rot(11*k,1+5*abs(k))
            tip = rot(36*k,43-6*abs(k)+rng.uniform(-3,3))
            for o in (-1,1):
                curve(stem,rot(33*k+o,11), (tip[0]+o,tip[1]),3.2,purple,(205,143,192))
    for a,b,w,h in [(846,318,5,8),(858,350,6,9),(933,393,6,10),(961,393,4,8)]:
        for i in range(-w,w+1,2):
            length = h*(1-abs(i)/(w+1))
            stitch((a+i+2,b-length),(a+i-2,b+length),3.15,purple)

    # Double sewn border just inside the lace.
    U,V = x*540/n-270,225-y*540/n
    border = np.minimum(210-V,286+V)*.928-np.abs(U)
    for offset in (1.8,4.1):
        m = np.exp(-((border-offset)/.61)**2)
        rgb[:] -= m[:,:,None]*24
    np.clip(rgb/255,0,1,out=rgb)
    image = bpy.data.images.new('Corner embroidery',n,n,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as folder:
        image.filepath_raw = str(Path(folder)/'corner.jpg')
        image.file_format = 'JPEG'
        image.save()
        image.pack()
    mat = bpy.data.materials.new('Off-white cloth')
    mat.use_nodes = True
    mat.use_backface_culling = False
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    shader = tree.nodes.get('Principled BSDF')
    tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .9
    return mat


# Grid lines cluster at the roll over the front lip.
uv,faces = [],[]
n = 48
rows = [*np.linspace(-285.5,-38,25), *np.linspace(-38,0,6)[1:],
        *np.arange(2,32,2), *np.linspace(30,209.5,29)[1:]]
for j,v in enumerate(rows):
    w = .928*min(210-v,286+v)
    for i,u in enumerate(np.linspace(-w,w,n+1)):
        k = len(uv)
        uv.append((u,v))
        if i<n and j<len(rows)-1:
            faces.append((k,k+n+1,k+n+2,k+1))

# Tiny open loops along each diagonal hem, continuous at each join.
for s in (-1,1):
    for v0,v1 in [(-285.5,-38),(-38,209.5)]:
        steps = 60*6
        for j,v in enumerate(np.linspace(v0,v1,steps+1)):
            u = .928*min(210-v,286+v)
            h = 2.8*sin(pi*j/6)**2
            k = len(uv)
            uv.extend([(s*(u+h-.24),v),(s*(u+h+.94),v)])
            if j<steps:
                f = (k,k+2,k+3,k+1)
                faces.append(f if s>0 else f[::-1])


def drape(u,v,t):
    # Signed bend around the front edge, conserving the length of each strip.
    v += .056*max(0,v)
    angle = pi/2-1.5*pi*t
    r = 8
    q = min(max(0,v)/r,abs(angle))
    tail = max(0,v)-q*r
    folds = sin(u*.078+v*.012)+.48*sin(u*.17)+.3*cos(u*.24+v*.05)
    grain = .42*(sin(v*.081+u*.031)+cos(.087*u))
    ripple = min(1,max(0,v)/62)*(folds*1.6+.6*grain)
    d = 205.7+min(0,v)+r*sin(q)+tail*cos(q)+ripple*sin(angle)
    z = 1854+grain-math.copysign(r*(1-cos(q))+tail*sin(q),angle)+ripple*cos(angle)
    x = 42+u-.05*max(0,v)+.75*sin(v*.094+u*.023)
    x += min(1,max(0,v)/95)*(3.6*sin(v*.029)+2.2*cos(v*.067+u*.033))
    return (x*.001,-d*.001,z*.001)


mesh = bpy.data.meshes.new('Cover')
mesh.from_pydata([drape(u,v,0) for u,v in uv],[],faces)
mesh.update()
mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
layer = mesh.uv_layers.new()
for loop in mesh.loops:
    u,v = uv[loop.vertex_index]
    layer.data[loop.index].uv = ((u+270)/540,(225-v)/540)
mesh.materials.append(embroidered())
obj = bpy.data.objects.new('Cover',mesh)
bpy.context.collection.objects.link(obj)
obj['companion'] = 'LEM B 2457'
obj['referenceViews'] = [1281277822]
obj.shape_key_add(name='Basis')
for k in range(1,7):
    key = obj.shape_key_add(name=f'Bend{k}')
    for i,(u,v) in enumerate(uv):
        key.data[i].co = drape(u,v,k/6)
    for j in range(7):
        key.value = float(j==k)
        key.keyframe_insert('value',frame=2*j)
action = mesh.shape_keys.animation_data.action
action.name = 'FoldCorner'
for curve in action.fcurves:
    for p in curve.keyframe_points:
        p.interpolation = 'LINEAR'
scene = bpy.context.scene
scene.frame_start,scene.frame_end = 0,12
scene.render.fps = 24
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_extras=True,
    export_animations=True,export_force_sampling=False,export_image_format='JPEG',
    export_jpeg_quality=94,export_morph=True,export_morph_normal=True)
print(target,target.stat().st_size)
