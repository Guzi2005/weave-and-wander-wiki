"""Blender -b --factory-startup --python-exit-code 1 -P tools/build-lem-b-968.py
LEM B 968. Coordinates in mm, Z up, origin on the floor. The seat diameter
and total height are recorded. Other profiles are fitted to the two views.
No photograph is sampled or distributed inside the model.
"""
import math
from pathlib import Path
from tempfile import TemporaryDirectory

import bmesh
import bpy
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
target = Path(__file__).resolve().parents[1] / 'public/assets/guide/props/lem-b-968.glb'


def paint():
    # Lower half of atlas: the crown viewed along the photo's horizontal
    # axis. Upper half: repeating worn paint for the post, rails and feet.
    n = 1024
    rng = np.random.default_rng(968)
    y, x = (np.mgrid[:2*n, :n].astype(float) - n/2) * (352/n)

    def noise(period):
        size = (2*n//period+1, n//period+1)
        a = rng.standard_normal(size)
        z, w = np.mgrid[:2*n, :n]/period
        j, i = z.astype(int), w.astype(int)
        u, v = w-i, z-j
        return ((1-u)*a[j, i]+u*a[j, i+1])*(1-v)+((1-u)*a[j+1, i]+u*a[j+1, i+1])*v

    fine = noise(1)
    value = noise(64)*2.6 + noise(16)*2 + noise(4)*2 + fine*5
    rgb = np.array([111, 68, 53]) + value[..., None]
    crown = rgb[:n]
    sx, sy = x[:n], y[:n]
    radius = np.hypot(sx, sy)
    crown += (3 + 6*np.exp(-((radius-141)/15)**2))[..., None]
    # Fine scoring, heavier paint loss close to the rim.
    for i in range(540):
        angle = rng.uniform(0, 2*math.pi)
        px, py = rng.integers(0, n), rng.integers(0, 2*n)
        l = rng.uniform(4, 61)
        d = np.linspace(-l/2, l/2, int(l*2))
        a = np.clip((py+d*np.sin(angle)).astype(int), 0, 2*n-1)
        b = np.clip((px+d*np.cos(angle)).astype(int), 0, n-1)
        rgb[a, b] += rng.uniform(-26, 50)*np.cos(d*2.7/l)[:, None]
    for i in range(610):
        j, k = rng.integers(8, 2*n-8), rng.integers(8, n-8)
        if j < n and i % 6:
            continue
        dist = np.hypot(*np.mgrid[-6:7, -6:7])
        r = rng.uniform(.7, 2.6)
        patch = rgb[j-6:j+7, k-6:k+7]
        patch[dist < r+1] += [28, 22, 14]
        patch[dist <= r] *= .22 if i % 7 else 1.5
    # Shallow square outline, fine inset lines, and several chips. The
    # outlined area is visible, its hidden joint is not reconstructed.
    a = math.radians(28)
    u = sx*math.cos(a)+sy*math.sin(a)
    v = sy*math.cos(a)-sx*math.sin(a)
    d = np.maximum(abs(u)-23, abs(v)-26)+noise(8)[:n]*.24
    crown -= (np.exp(-(d/.65)**2)*55 - np.exp(-((d-.94)/.49)**2)*37)[..., None]
    crown[(abs(u)<23) & (abs(abs(v)-18)<.24)] -= 23
    crown[(abs(u-16)<.18) & (abs(v)<18)] -= 14
    for px, py, r in [(-48, 71, 5), (-139, -75, 2.8), (86, 120, 1.6),
                      (68, -32, 1.5), (-67, 115, .9), (49, -107, 2)]:
        d = np.hypot(sx-px, sy-py) + .28*fine[:n]
        crown[d<r+.5] += [49, 43, 36]
        if r > 3:
            crown[d<r] *= .52
    # Broken finish concentrated on the leading corner of the right foot.
    board_r = (x/352+.46)*360
    board_z = (y/704-.257)*760
    contour = noise(4)+.4*fine
    chip = np.hypot((board_r-192)*1.4, (board_z-50)*.83) + contour
    rgb[chip<4] += [68, 57, 39]
    rgb[chip<1.8] *= .49
    rgb[(board_z>0) & (board_z<2.7+contour) & (abs(board_r-167)<10)] += [66, 52, 37]
    # Small checks running off opposite corners of the square.
    for sign in (-1, 1):
        line = abs(u+20+.08*(v-26)+.5*noise(16)[:n])
        crown[(line<.34) & (v*sign>26) & (v*sign<42)] *= .68
    pixels = np.ones((2*n, n, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb/255, 0, 1)
    img = bpy.data.images.new('Paint and wear', n, 2*n, alpha=False)
    img.pixels.foreach_set(pixels.ravel())
    with TemporaryDirectory() as folder:
        img.filepath_raw = str(Path(folder)/'paint.jpg')
        img.file_format = 'JPEG'
        img.save()
        img.pack()
    mat = bpy.data.materials.new('Brown painted wood')
    mat.use_nodes = True
    mat.use_backface_culling = True
    nodes = mat.node_tree.nodes
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = img
    shader = nodes.get('Principled BSDF')
    mat.node_tree.links.new(tex.outputs[0], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .46
    return mat


material = paint()


def part(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v*.001 for v in p) for p in vertices], [], faces)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    return obj


def finish(obj, project):
    mesh = obj.data
    mesh.uv_layers.new()
    tint = mesh.color_attributes.new(name='Wear', type='FLOAT_COLOR', domain='CORNER')
    uv = mesh.uv_layers.active.data
    for face in mesh.polygons:
        for loop in face.loop_indices:
            idx = mesh.loops[loop].vertex_index
            u, v, t = project(mesh.vertices[idx].co*1000, face, idx)
            assert 0 <= t <= 1
            uv[loop].uv = u, v
            tint.data[loop].color = (t, t, t, 1)


def turned(name, profile, count, rail=False, seat=False):
    # Profile follows a single outline from the lower cap to the upper cap.
    vertices, faces = [], []
    for k, (z, r, *_) in enumerate(profile):
        for i in range(count):
            a = math.tau*i/count
            x, y = r*math.cos(a), r*math.sin(a)
            vertices.append((x, -z, y+73) if rail else (x, y, z))
            if k:
                j = (k-1)*count+i
                h = (k-1)*count+(i+1)%count
                faces.append((j, h, h+count, j+count))
    faces.extend([list(reversed(range(count))), list(range(len(vertices)-count, len(vertices)))])
    obj = part(name, vertices, faces)
    for f in obj.data.polygons:
        f.use_smooth = True
    for edge in obj.data.edges:
        u, v = [idx//count for idx in edge.vertices]
        if u == v and (u == 0 or u == len(profile)-1 or len(profile[u]) == 4):
            edge.use_edge_sharp = True

    def project(p, face, idx):
        k, i = divmod(idx, count)
        level = profile[k]
        t = level[2] if len(level)>2 else 1.
        if seat and (face.index >= 4*count and face.index != len(faces)-2):
            a = math.radians(12.83)
            x, y = p.x*math.cos(a)+p.y*math.sin(a), p.y*math.cos(a)-p.x*math.sin(a)
            return .5+x/352, .25+y/704, t
        if len(face.vertices)>4 or (seat and face.index < count):
            return .5+p.x/360, .75+(p.z-73 if rail else p.y)/720, t
        if not i and face.index%count == count-1:
            i = count
        z = level[0]
        return .02+.96*i/count, .51+.48*((z-408)/37 if seat else z/(180 if rail else 432)), t

    finish(obj, project)
    return obj


seat = turned('Seat', [
    (413, 54, .63), (413, 167, .82), (414, 169.4), (415.5, 170),
    (435.5, 170, 1., True), (436.5, 169.3), (439, 164), (443, 155), (444.6, 148),
    (445, 142), (444.4, 134), (441.5, 115), (438.4, 89),
    (436.8, 61), (436, 31), (435.9, 8)
], 56, seat=True)

# Ball finial, rail sockets, flared lower collar, straight drum, upper neck.
turned('Turned post', [
    (2, 4), (3, 9), (6, 13), (11, 15.5), (16, 16), (22, 15),
    (27, 13), (29, 10, .72), (31, 10, .63), (33, 12), (39, 13),
    (43, 16), (46, 22), (48, 30), (50, 32), (96, 32), (98, 31),
    (99, 28), (100, 27), (101, 23), (104, 20), (108, 19, .72),
    (111, 20), (112, 22), (114, 22), (115.5, 20, .39, True), (117, 22),
    (119, 22), (121, 20), (130, 22), (153, 29), (173, 38), (194, 47),
    (196, 50), (198, 52), (200, 52), (202, 50, .69), (203, 49, .39, True),
    (205, 52), (207, 53), (211, 50), (213, 49, .70, True),
    (333, 49, .63, True), (335, 52), (337, 53), (340, 52), (342, 49, .38, True),
    (344, 51), (346, 53), (349, 53), (351, 51), (352, 48), (356, 43),
    (359, 40), (368, 40), (373, 43), (382, 51, .81), (389, 53, .69),
    (414, 53, .55)
], 24)

# A sawn board with a rounded shoulder, small return and asymmetric arch.
# Use continuous outlines instead of bending a tube along the centreline.
outline = [
    (45, 329), (50, 329), (54, 336), (60, 342), (67, 346), (75, 347),
    (82, 346), (89, 343), (94, 338), (99, 329), (92, 327),
    (87, 323), (85, 318), (85, 314), (88, 307), (97, 295),
    (123, 265), (143, 242), (158, 222), (170, 201), (179, 180),
    (186, 157), (191, 128), (194, 91), (196, 42), (197, 0),
    (158, 0), (156, 48), (153, 95), (148, 131), (141, 158),
    (132, 178), (120, 195), (106, 208), (91, 218), (82, 222),
    (76, 223), (71, 222), (67, 219), (64, 213), (45, 213)
]
for index in range(3):
    n = len(outline)
    leg = part('Leg', [(x, -r, z) for x in (-12.5, 12.5) for r, z in outline],
               [list(reversed(range(n))), list(range(n, 2*n))] +
               [(i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n)])
    bevel = leg.modifiers.new('Soft arrises', 'BEVEL')
    bevel.width, bevel.segments = .0016, 1
    bevel.limit_method, bevel.angle_limit = 'ANGLE', .64
    bevel.harden_normals = True
    for f in leg.data.polygons:
        f.use_smooth = True
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    # Smooth the long arc but retain sharp transitions between end grain and sides.
    mesh = leg.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle() < .81
    bm.to_mesh(mesh)
    bm.free()
    normals = leg.modifiers.new('Board normals', 'WEIGHTED_NORMAL')
    normals.keep_sharp = True
    bpy.ops.object.modifier_apply(modifier=normals.name)

    def board_uv(p, face, _):
        x, y, z = p
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        a, b = [(-y, z), (x+265, z), (-y, x+56)][axis]
        t = (.7 if -y < 52 else 1.) * (.82 if z < 3 else 1.)
        return .04+(a+index*(41 if axis==0 else 17))/360, .507+(b+index*8)/760, t

    finish(leg, board_uv)
    rail = turned('Stretcher', [
        (29, 8, .68), (36, 8), (45, 10), (55, 14), (62, 15.5), (67, 15.5),
        (72, 14), (75, 11, .78), (77, 15), (79, 16), (81, 15), (83, 11, .73),
        (87, 14), (92, 15.5), (98, 15.5), (103, 14), (106, 11, .69),
        (108, 15), (110, 16), (112, 15), (114, 11, .76), (117, 14),
        (122, 15.5), (128, 15.5), (136, 13), (145, 9.5), (153, 8), (160, 8, .59)
    ], 12, rail=True)
    leg.rotation_euler.z = rail.rotation_euler.z = math.radians(60+120*index)

bpy.context.view_layer.objects.active = seat
bpy.ops.object.join()
seat.name = seat.data.name = 'LEM B 968'
seat['inventory'] = seat.name
seat['limis'] = 'https://www.limis.lt/valuables/e/805307/1281970955'
seat['referenceViews'] = [1281970980, 1281970988]
seat['units'] = 'metres'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_extras=True,
                          export_animations=False, export_image_format='JPEG',
                          export_vertex_color='ACTIVE', export_jpeg_quality=90)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(target))
obj = bpy.context.scene.objects['LEM B 968']
mesh = obj.data
print('Round trip:', obj.dimensions[:], len(mesh.polygons), 'triangles', target.stat().st_size, 'bytes')
assert abs(obj.dimensions.z-.445)<1e-6
assert len(mesh.materials) == 1 and mesh.color_attributes and mesh.uv_layers
assert all(0 < a < 1 for lp in mesh.uv_layers.active.data for a in lp.uv)
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
assert all(f.calc_area() > 1e-11 for f in bm.faces)
bm.free()
