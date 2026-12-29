"""blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-1799.py
LEM B 1799. Millimetres, front at -Y. Only the outer dimensions are measured.
The two photos inform profiles and proportions, never the texture pixels.
"""
import math
from pathlib import Path
from tempfile import TemporaryDirectory
import bpy
import bmesh
import numpy as np

target = Path(__file__).resolve().parents[1] / "public/assets/guide/props/lem-b-1799.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)


def grain():
    # Longitudinal fibres, wavy growth lines, open pores and scattered finish loss.
    n = 1024
    rng = np.random.default_rng(1799)
    y, x = np.mgrid[0:n, 0:n] / n

    def noise(a, b):
        lattice = rng.normal(size=(b+1, a+1))
        j, i = (y*b).astype(int), (x*a).astype(int)
        u, v = x*a-i, y*b-j
        u, v = u*u*(3-2*u), v*v*(3-2*v)
        return ((1-u)*lattice[j, i]+u*lattice[j, i+1])*(1-v) + (
            (1-u)*lattice[j+1, i]+u*lattice[j+1, i+1])*v

    t = y + .009*noise(4, 11) + .0014*noise(11, 30)
    rings = np.sin(t*435 + 6*noise(2, 9) + 1.1*np.sin(21*x))
    fine = noise(86, 920)
    wear = np.maximum(noise(520, 640)-2.15, 0)
    value = (noise(4, 22)*.115 + noise(8, 105)*.053 + fine*.11 + rings*.091
             - np.maximum(rings-.74, 0)*.63 + noise(1024, 1024)*.045 + wear*.58)
    rgb = np.array([117, 70, 47]) + value[:, :, None]*np.array([116, 85, 61])
    pixels = np.ones((n, n, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb*np.array([1.82, 1.97, 1.86])/255, 0, 1)
    img = bpy.data.images.new('Hand rubbed wood', n, n, alpha=False)
    img.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as folder:
        img.filepath_raw = str(Path(folder)/'grain.jpg')
        img.file_format = 'JPEG'
        img.save()
        img.pack()
    mat = bpy.data.materials.new('Polished timber')
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = img
    bsdf = tree.nodes.get('Principled BSDF')
    tree.links.new(tex.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .49
    return mat


wood = grain()
parts = []


def piece(name, rings, axis, tint, edge, segments=2):
    # Stack equal-sized rings. All objects share the ground-centred pivot.
    count = len(rings[0])
    verts = [tuple(c*.001 for c in p) for ring in rings for p in ring]
    faces = [list(reversed(range(count))), list(range(len(verts)-count, len(verts)))]
    for k in range(len(rings)-1):
        for i in range(count):
            a, b = k*count+i, k*count+(i+1) % count
            faces.append((a, b, b+count, a+count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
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
    # Project along each board, including the curved sides of the legs.
    mesh.uv_layers.new()
    color = mesh.color_attributes.new('Patina', 'FLOAT_COLOR', 'CORNER')
    # Attribute creation can move loop storage. Reacquire UVs after adding color.
    uv = mesh.uv_layers.active
    # Fit the whole board inside the tile. Crossing a tile boundary would
    # look like a saw cut through the unbroken surface of the shelf.
    centre = np.mean([np.min(verts, axis=0), np.max(verts, axis=0)], axis=0)
    seed = .5+.06*math.sin(len(parts)*2.4)
    for face in mesh.polygons:
        if name == 'Shaped front leg' and abs(face.normal.z) < .6:
            # Blend successive sections along the stock, not across the bevel.
            face.use_smooth = True
        normal = max(range(3), key=lambda i: abs(face.normal[i]))
        u = axis if axis != normal else (axis+1) % 3
        v = 3-normal-u
        for idx in face.loop_indices:
            pos = mesh.vertices[mesh.loops[idx].vertex_index].co
            across = pos[v]-centre[v]
            if name == 'Shaped front leg' and v == 1:
                # Follow the profiled side with the grain.
                across = pos[v]-.02+np.interp(pos.z*1000, *np.array(profile).T[:2])*.001
            uv.data[idx].uv = (pos[u]-centre[u]+seed, across*2.08+seed)
            fade = max(0, 1-pos.z/.078)
            # Lighter foot edges, darker polished faces.
            c = [a+fade*b for a, b in zip(tint, (.24, .37, .49))]
            # Tiny rubs at the foot and exposed arrises break the straight stain line.
            if name.endswith('leg') and pos.z < .04:
                fleck = math.sin(pos.y*5680+pos.x*9840+pos.z*660)
                c = [a+fade*max(0, fleck)**3*.7 for a in c]
            color.data[idx].color = (*(min(1, a/4) for a in c), 1)
    if name == 'Shaped front leg':
        bm = bmesh.new()
        bm.from_mesh(mesh)
        for e in bm.edges:
            e.smooth = e.calc_face_angle(0) < .4
        bm.to_mesh(mesh)
        bm.free()
    parts.append(obj)


def rect(x, y, z, w, d):
    return [(x+i*w/2, y+j*d/2, z) for i, j in [(-1,-1),(1,-1),(1,1),(-1,1)]]


brown = (.62, .65, .72)
dark = (.43, .58, .77)


def board(name, x, y, z, w, d, h, axis=0, tint=brown, edge=1, segments=2):
    piece(name, [rect(x, y, z+i*h/2, w, d) for i in [-1,1]], axis, tint, edge, segments)


# Rounded overhang, continuous edge radius on all four sides.
piece('Top', [rect(0, 0, z, 580, 377) for z in (742, 760)], 0, (.96, 1.44, 1.85), 7, 5)
# bv1/bv2 camera fit, millimetres. Height, forward distance to the front
# arris, forward distance to the rear arris. Feet come forward again below
# the shelf. The front and rear arrises do not have the same curvature.
profile = [
    (0, 181, 156), (25, 178, 153), (95, 169, 143), (150, 162, 135),
    (215, 155, 126), (267, 151, 120), (315, 148.5, 116.3), (370, 147, 114),
    (398, 147.5, 114), (410, 148, 114), (440, 150.5, 116), (475, 156, 120),
    (512, 164, 126.5), (540, 169.8, 131), (562, 172, 132),
    (581, 171.2, 131.4), (598, 169, 129), (623, 164, 123),
    (647, 160.5, 118.4), (660, 159.5, 117), (668, 159.5, 117),
    (706, 161, 117), (742, 164, 117)
]


def leg_sections():
    # Cubic Hermite interpolation, flat tangents at extrema and joints.
    points = np.array(profile, dtype=float)
    slopes = np.diff(points[:, 1:], axis=0) / np.diff(points[:, 0:1], axis=0)
    tangents = np.zeros_like(points[:, 1:])
    tangents[1:-1] = np.where(slopes[1:]*slopes[:-1] > 0, (slopes[1:]+slopes[:-1])/2, 0)
    tangents[0], tangents[-1] = slopes[0], slopes[-1]
    for i, (a, b) in enumerate(zip(points, points[1:])):
        yield a
        # Extra station at the midpoint of each changing bend.
        if np.any(np.abs(tangents[i]-tangents[i+1]) > .035):
            mid = (a+b)/2
            mid[1:] += (b[0]-a[0])*(tangents[i]-tangents[i+1])/8
            yield mid
    yield points[-1]


for side in (-1, 1):
    rings = []
    for z, front, rear in leg_sections():
        x = side*(227+5*max(0, 1-z/370)**2)
        rings.append(rect(x, -(front+rear)/2, z, 29, front-rear))
    piece('Shaped front leg', rings, 2, brown, 1.15, 1)
    piece('Rear leg', [rect(side*224, 149, z, 35, 27) for z in (0, 38, 742)], 2, dark, 1.3, 1)
    board('Side apron', side*226, 9, 705, 23, 254, 74, 1)
    board('Shelf rail', side*227, 11, 381, 21, 251, 26, 1)

board('Back apron', 0, 149, 705, 414, 21, 74, segments=1)
# The visible grain runs uninterrupted across the sill below the drawer.
apron = [(-213,668), (213,668), (213,742), (106,742),
         (106,684), (-106,684), (-106,742), (-213,742)]
piece('Front apron', [[(x,y,z) for x,z in apron] for y in (-136,-158)], 0, brown, .8)
# No internal measurements survive in the catalogue. Wooden runners carry
# the drawer at 685 mm, with clearance above the 684 mm apron sill.
for side in (-1, 1):
    board('Runner', side*99, -21, 680, 20, 232, 10, 1, dark, segments=1)
    board('Guide', side*110, -21, 713.5, 10, 232, 57, 1, dark, segments=1)

drawer_start = len(parts)
# A vertical inside face on the sloped front meets the ends of both sides.
piece('Drawer front', [rect(1, -156.5, 685, 208, 23), rect(1, -152, 741.5, 208, 14)],
      0, dark, 1.2)
board('Pull base', 8, -166, 716, 26, 10, 14, tint=brown, edge=1.4)
board('Worn pull', 8, -173, 716, 24, 7, 11, tint=(3.8, 3.9, 3.5), edge=1.8)
board('Pin', 8, -177, 716, 4, 1.8, 3, tint=dark, edge=.7)


inner = (1.25, 1.56, 1.74)
board('Bottom', 0, -35, 688, 186, 220, 6, tint=inner, edge=.45, segments=1)
for side in (-1, 1):
    board('Cheek', side*98, -35, 710, 10, 220, 50, 1, inner, .7, segments=1)
board('Drawer back', 0, 70, 713, 186, 10, 44, tint=inner, edge=.6, segments=1)
drawer_parts = parts[drawer_start:]

# One board, one flat uninterrupted top face. Round only exposed edges,
# carrying each lip into the post instead of bevelling the corner joints.
def shelf(z, inset):
    left, right = -240+inset, 240-inset
    front, back = -148+inset, 162-inset
    outline = [(-213,front), (213,front), (213,-114.5), (right,-114.5),
               (right,136), (207,136), (207,back), (-207,back),
               (-207,136), (left,136), (left,-114.5), (-213,-114.5)]
    return [(x, y, z) for x, y in outline]


lip = [(394, 3.5), (394.6, 1.5), (396, .45), (398, 0), (404, 0),
       (406.5, .6), (408.4, 2.4), (409, 4.5)]
piece('Shelf', [shelf(*row) for row in lip], 0, (.53,.70,.92), 0)

def assemble(name, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    result = bpy.context.object
    result.name = result.data.name = name
    return result


table = assemble('LEM B 1799', [o for o in parts if o not in drawer_parts])
drawer = assemble('Drawer', drawer_parts)
drawer.parent = table
# A single reversible slide. At full extension 48 mm stays on the runners.
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 0, 12
scene.render.fps = 24
for frame, y in [(0, 0), (12, -.164)]:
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
table['limis'] = 'https://www.limis.lt/valuables/e/805307/1282503999'
table['referenceViews'] = [1282504033, 1282504042]
table['units'] = 'metres'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_extras=True,
                          export_animations=True, export_force_sampling=False, export_image_format='JPEG',
                          export_vertex_color='ACTIVE', export_jpeg_quality=91)
# Fresh import, not the pre-export mesh.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(target))
scene = bpy.context.scene
table, drawer = scene.objects['LEM B 1799'], scene.objects['Drawer']
assert drawer.parent == table and drawer.animation_data
assert max(abs(a-b) for a,b in zip(table.dimensions, (.58,.377,.76))) < .00001
for frame, y in [(0, 0), (6, -.082), (12, -.164)]:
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
assert triangles < 3500 and table.active_material == drawer.active_material
print('Round trip:', table.dimensions[:], triangles, 'triangles', target.stat().st_size, 'bytes')
