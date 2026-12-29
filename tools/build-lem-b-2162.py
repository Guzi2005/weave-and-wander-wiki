"""Blender 4.2 LTS. Run blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-2162.py

LEM B 2162, millimetres, front at -Y. Recorded: 1670 x 830 x 790,
five planks, a 660-deep shelf at 330 and one drawer. Remaining dimensions
and construction under the top are inferred from LIMIS image 1295622970.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import math
import bpy
import bmesh
import numpy as np
from mathutils.bvhtree import BVHTree

target = Path(__file__).resolve().parents[1]/'public/assets/guide/props/lem-b-2162.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)


def grain():
    # Lengthwise grain bent around knots, worn patches, incised lines and pits.
    # The upper strip of the texture is reserved for the heavily rubbed drawer.
    w,h = 2048,1536
    rng = np.random.default_rng(2162)
    y,x = np.mgrid[0:h,0:w].astype('f')
    x /= w
    y /= h

    def noise(a,b):
        grid = rng.standard_normal((b+1,a+1),dtype='f')
        i,j = (x*a).astype(int),(y*b).astype(int)
        u,v = (x*a-i).astype('f'),(y*b-j).astype('f')
        u,v = u*u*(3-2*u),v*v*(3-2*v)
        return ((1-u)*grid[j,i]+u*grid[j,i+1])*(1-v)+((1-u)*grid[j+1,i]+u*grid[j+1,i+1])*v

    t = y+.0065*noise(3,19)+.0012*noise(12,50)
    stain = np.zeros_like(t)
    for cx,cy,r in [(.24,.11,.024),(.75,.18,.014),(.37,.295,.02),(.55,.338,.009),
                    (.65,.411,.014),(.22,.495,.011),(.12,.55,.026),(.49,.64,.019),
                    (.81,.646,.011),(.26,.715,.019),(.693,.745,.012),(.49,.812,.007)]:
        a,b = (x-cx)/r,(y-cy)/r
        dist = np.sqrt(1.4*a*a+b*b)
        t -= .83*(y-cy)*np.exp(-(.1*a*a+b*b))
        stain -= np.exp(-dist*dist*2.6)*(71+18*np.sin(dist*37))
        stain -= np.maximum(0,1-19*abs(dist-.84))*31
    phase = t*1030+noise(3,47)*1.6
    grain = np.maximum(np.sin(phase)-.55,0)
    fibres = noise(104,1430)
    scuffed = noise(55,145)+.56*fibres+.7*noise(17,39)
    scratches = np.zeros_like(t)
    for _ in range(6700):
        j,i = rng.integers(h),rng.integers(w)
        length = rng.exponential(15)
        a = rng.uniform(-1.52,1.52)
        k = np.arange(int(length)+1)
        xx,yy = np.int32(i+k*np.cos(a)),np.int32(j+k*np.sin(a))
        valid = (xx<w)&(yy<h)&(yy>=0)
        scratches[yy[valid],xx[valid]] = rng.uniform(-72,49)
    # The long crossing scratches are most pronounced on the working edge.
    for _ in range(580):
        i,j = rng.integers(w),rng.integers(int(.628*h),h)
        a = rng.uniform(-1.55,1.55)
        k = np.arange(rng.integers(19,160))
        xx,yy = np.int32(i+k*np.cos(a)),np.int32(j+k*np.sin(a))
        valid = (xx<w)&(yy<h)&(yy>=0)
        scratches[yy[valid],xx[valid]] = rng.uniform(-117,54)
    surface = (stain*.82+noise(6,29)*8+noise(21,110)*4+noise(45,483)*5+fibres*7+noise(w,h)*7
               +np.sin(2.1*phase)*3-grain*41+np.maximum(scuffed-2.1,0)*31)
    rubbed = y>.84
    surface += scratches*np.where(rubbed,1.76,.82)
    surface -= rubbed*np.maximum(0,noise(197,306)+.43*noise(16,58)+.76*fibres-.55)*33
    pixels = np.ones((h,w,4),dtype='f')
    pixels[:,:,:3] = np.clip((np.array([197,148,107])+surface[...,None]*[1.21,1,.82])/255,0,1)
    image = bpy.data.images.new('Worn timber',w,h,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as folder:
        image.filepath_raw = str(Path(folder)/'grain.jpg')
        image.file_format = 'JPEG'
        image.save()
        image.pack()
    mat = bpy.data.materials.new('Worn timber')
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    shader = tree.nodes.get('Principled BSDF')
    tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .376
    return mat


wood = grain()
parts = []


def piece(name, rings, axis, tint, edge, segments=2, closed=False):
    # Stack equal-sized rings. All objects share the ground-centred pivot.
    count = len(rings[0])
    verts = [tuple(c*.001 for c in p) for ring in rings for p in ring]
    faces = [] if closed else [list(reversed(range(count))), list(range(len(verts)-count, len(verts)))]
    for k in range(len(rings) if closed else len(rings)-1):
        for i in range(count):
            a, b = k*count+i, k*count+(i+1) % count
            faces.append((a, b, (b+count)%len(verts), (a+count)%len(verts)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    mesh.materials.append(wood)
    if edge:
        mod = obj.modifiers.new('Soft edges', 'BEVEL')
        mod.width = edge*.001
        mod.segments = segments
        mod.angle_limit = .46
        mod.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh.uv_layers.new()
    color = mesh.color_attributes.new('Patina', 'FLOAT_COLOR', 'CORNER')
    uv = mesh.uv_layers.active
    # Map grain along the length of every timber. Keep continuous grain
    # across the four pieces surrounding the drawer opening.
    centre = (np.min(verts,axis=0)+np.max(verts,axis=0))/2
    patch = .5+.045*math.sin(len(parts)*2.41)
    level = .425+.235*math.cos(len(parts)*1.79)
    if name=='Front rail':
        centre = (0,-.317,.675)
        patch,level = .49,.702
    for face in mesh.polygons:
        normal = max(range(3),key=lambda i:abs(face.normal[i]))
        u = axis if axis!=normal else (axis+1)%3
        v = 3-normal-u
        for idx in face.loop_indices:
            p = mesh.vertices[mesh.loops[idx].vertex_index].co
            a,b = p[u]-centre[u],p[v]-centre[v]
            if name=='Drawer front':
                uv.data[idx].uv = (.5+a*.994,.92+b*1.14)
            else:
                uv.data[idx].uv = (patch+a*.526,level+b*.776)
            c = np.array(tint)
            if name=='Front rail' and normal!=1 and .605<p.z<.734:
                c *= .19
            if name=='Leg':
                wear = max(0,1-p.z/.164)
                c += np.array((.418,.562,.693))*wear*(.94+.32*math.sin(p.x*470+p.y*717))
            if name in ('Top','Shelf'):
                if normal==2:
                    c *= (.395,.415,.475) if name=='Top' else (.32,.332,.375)
                elif normal==0:
                    c *= .79
                if p.z<centre[2]-.004:
                    c *= .79
            if name=='Drawer front':
                if normal!=1:
                    c *= .12 if p.y>-.331 else .92
                elif abs(face.normal.y)<.96:
                    c *= .66 if face.normal.x>0 or face.normal.z<0 else 1.13
                else:
                    c *= (.961,.99,1.06)
            if name in ('Top','Shelf') and normal==1 and abs(p.y)<.30:
                c *= .45
            if name in ('Top','Shelf') and normal==2 and abs(face.normal.y)>.18:
                c *= .35
            color.data[idx].color = (*np.minimum(c,.99),1)
    parts.append(obj)


def rect(x,y,z,w,d):
    return [(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]


brown = (.43,.39,.34)
dark = (.28,.26,.25)
honey = (.69,.70,.68)


def board(name,x,y,z,w,d,h,axis=0,tint=brown,edge=1,segments=2):
    piece(name,[rect(x,y,z+i*h/2,w,d) for i in [-1,1]],axis,tint,edge,segments)


def peg(x,y,z,r,axis=1):
    # Flush circular marks visible at the joints and in the shelf.
    rings = []
    for off in (-2.,.36):
        ring = []
        for i in range(10):
            a = i*math.pi/5
            dx,dv = math.cos(a)*r,math.sin(a)*r
            ring.append((x+dx,y-off,z+dv) if axis==1 else (x+dx,y+dv,z+off))
        rings.append(ring)
    piece('Fixing',rings,2,(.113,.105,.098),.19,1)


# Five individually edged, lengthwise planks. The outer ends have a broader
# roundover than the fine seam between adjacent planks.
seams = [-415,-289,-133,-12,194,415]
for i, (lo,hi) in enumerate(zip(seams,seams[1:])):
    offset = .0 if i==0 else .64
    end = .0 if i==4 else .64
    y1,y2 = lo+offset,hi-end
    edge = [(829,762),(832.5,763.5),(834.5,768),(835,774),
            (835,781),(834,786),(831.5,789),(829,790)]
    profile = [(-a,b) for a,b in reversed(edge)]
    for mid in [-660,660]:
        profile += [(mid-28,762),(mid-34.5,773.3),(mid+34.5,773.3),(mid+28,762)]
    profile += edge
    rings = [[(a,y,b) for a,b in profile] for y in [y1,y2]]
    shade = [1,.89,1.085,.85,1.07][i]
    piece('Top',rings,0,tuple(v*shade for v in honey),.82)

# Shallow end keys below the top and four square legs tapering towards the floor.
for side in (-1,1):
    x = side*707
    piece('Key',[rect(side*660,0,z,w,830) for z,w in
                 [(762,55),(773,68)]],1,(.36,.343,.295),.85)
    for fore in (-1,1):
        y = fore*299
        rings = [rect(x,y,z,w,w) for z,w in [(0,42),(6,45),(68,46),(261,54),
                                            (330,60),(580,64),(762,64)]]
        piece('Leg',rings,2,(.37,.344,.321),2.7,3)
        if fore<0:
            for h in (618,684):
                peg(x-side*17,-331,h,3.6)
    board('End apron',side*721,0,676,26,536,172,1,brown,1.8)
    board('Shelf end rail',side*720,0,290,31,538,49,1,dark,1.1)
board('Back apron',0,316,676,1352,26,172,0,brown,1.45)

# Three continuous boards from left to right, corner rebates around the legs.
def shelf_piece(outline):
    piece('Shelf',[[(x,y,z) for x,y in outline] for z in (314,330)],0,(.60,.605,.554),1.12)

shelf_piece([(-676,-330),(676,-330),(676,-268),(736,-268),(736,-125),
             (-736,-125),(-736,-268),(-676,-268)])
shelf_piece([(-736,-123.9),(736,-123.9),(736,96),(-736,96)])
shelf_piece([(-736,97.1),(736,97.1),(736,268),(676,268),(676,330),
             (-676,330),(-676,268),(-736,268)])
for sign in (-1,1):
    board('Shelf rail',0,sign*312,289,1356,36,50,0,(.48,.451,.425),1.65)
board('Shelf bearer',0,0,291,32,591,46,1,dark)
board('Tenon',0,-329,302,24,3,16,1,(.30,.34,.36),.5)
for x,y in [(-574,50),(-568,50),(87,201),(463,184),(387,211),(317,266),(-241,-276)]:
    peg(x,y,330,2.6,2)

# Off-centre opening through the front apron. The drawer contains no lid.
cx = 37
apron = []
for y,inner in [(-330,False),(-330,True),(-304,True),(-304,False)]:
    left,right,low,high = (cx-331,cx+331,606,732) if inner else (-676,676,590,762)
    apron.append([(left,y,low),(right,y,low),(right,y,high),(left,y,high)])
piece('Front rail',apron,0,brown,1.35,closed=True)
for side in (-1,1):
    board('Runner',cx+side*292,-1,603,46,608,20,1,dark)
    board('Guide',cx+side*325,-1,659,16,603,116,1,brown)

# Cross rail joins the two slides just behind the lower edge of the opening.
board('Runner tie',cx,-287,602,538,34,21,0,dark)
drawer_start = len(parts)
# A broad, four-sided bevel, with a narrow flat return at the outside edge.
front = [[(cx+i*w/2,y,669+j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
         for y,w,h in [(-309,654,119),(-330,654,119),(-333,650,115),
                       (-342,611,82),(-342.5,606,79)]]
piece('Drawer front',front,0,(.977,.99,.964),1.26)
board('Drawer floor',cx,-33,620,622,552,12,0,(.67,.69,.672),.8)
for side in (-1,1):
    board('Drawer side',cx+side*302.5,-33,675,17,552,98,1,(.573,.572,.552),1.1)
board('Drawer back',cx,235,675,588,16,98,0,(.52,.53,.52),1)
drawer_parts = parts[drawer_start:]


def assemble(name, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    result = bpy.context.object
    result.name = result.data.name = name
    return result


table = assemble('LEM B 2162', [o for o in parts if o not in drawer_parts])
drawer = assemble('Drawer', drawer_parts)
drawer.parent = table
# A single reversible slide. At full extension 92 mm stays on the runners.
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 0, 12
scene.render.fps = 24
for frame, y in [(0, 0), (12, -.456)]:
    scene.frame_set(frame)
    drawer.location.y = y
    drawer.keyframe_insert(data_path='location', frame=frame)
action = drawer.animation_data.action
action.name = 'OpenDrawer'
for curve in action.fcurves:
    for key in curve.keyframe_points:
        key.interpolation = 'LINEAR'
scene.frame_set(0)
table['inventory'] = table.name
table['limis'] = 'https://www.limis.lt/valuables/e/805307/1271044176'
table['referenceViews'] = [1295622970]
table['units'] = 'metres'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_extras=True,
                          export_animations=True, export_force_sampling=False, export_image_format='JPEG',
                          export_vertex_color='ACTIVE', export_jpeg_quality=91)
# Fresh import, not the pre-export mesh.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(target))
scene = bpy.context.scene
table, drawer = scene.objects['LEM B 2162'], scene.objects['Drawer']
assert drawer.parent == table and drawer.animation_data
assert max(abs(a-b) for a,b in zip(table.dimensions, (1.67,.83,.79))) < .00001
for frame, y in [(0, 0), (6, -.228), (12, -.456)]:
    scene.frame_set(frame)
    assert abs(drawer.location.y-y) < .00001
    assert table.location.length < .00001
for obj in [table, drawer]:
    mesh = obj.data
    assert len(mesh.uv_layers) and len(mesh.color_attributes)
    assert all(abs(v.color[3]-1) < 1e-5 for v in mesh.color_attributes.active_color.data)
    assert all(0 < a < 1 for lp in mesh.uv_layers.active.data for a in lp.uv)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
    assert all(e.is_manifold for e in bm.edges)
    assert all(f.calc_area() > 1e-11 for f in bm.faces)
    bm.free()
triangles = sum(len(obj.data.polygons) for obj in [table, drawer])
assert triangles < 10000 and table.active_material == drawer.active_material
print('Round trip:', table.dimensions[:], triangles, 'triangles', target.stat().st_size, 'bytes')


# Check the exported animation against the frame, apron and runners.
def tree(obj):
    return BVHTree.FromPolygons([obj.matrix_world @ v.co for v in obj.data.vertices],
                                [p.vertices[:] for p in obj.data.polygons])

fixed = tree(table)
for frame in range(25):
    scene.frame_set(frame//2, subframe=(frame%2)/2)
    assert not fixed.overlap(tree(drawer)),frame
print('Drawer travel clear, 25 poses')
