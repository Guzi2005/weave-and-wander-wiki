"""Bake the existing game mannequin into five reference-based Lhasa outfit previews.

Run with Blender --background --python tools/build-lhasa-outfits.py.
The separate lhasa_bola/shirt/skirt/sash clothing assets are preserved.
"""
import bpy
import json
import math
import re
import struct
import tempfile
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1] / 'public/assets/models'
recipe = json.loads((ROOT / 'lhasa-recipe.json').read_text(encoding='utf-8-sig'))
scene = bpy.data.scenes.new('博拉 · 小人试穿')
bpy.context.window.scene = scene
scene.frame_set(0)


def canonical(name):
    return re.sub(r'\.\d+$', '', name)


def import_baked(filename, accept):
    before = set(bpy.data.objects)
    # Blender 4.2 predates Godot's visibility extension. Decode a temporary
    # import copy; the game exports and their visibility metadata stay intact.
    raw=(ROOT/filename).read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    document=json.loads(raw[20:20+size])
    for key in ['extensionsRequired','extensionsUsed']:
        if key in document:document[key]=[name for name in document[key] if name!='KHR_node_visibility']
    header=json.dumps(document,separators=(',',':')).encode()
    header+=b' '*((-len(header))%4)
    tail=raw[20+size:]
    normalized=struct.pack('<4sII',b'glTF',2,20+len(header)+len(tail))+struct.pack('<I4s',len(header),b'JSON')+header+tail
    with tempfile.TemporaryDirectory(prefix='ww-lhasa-import-') as tmp:
        file=Path(tmp)/Path(filename).name
        file.write_bytes(normalized)
        bpy.ops.import_scene.gltf(filepath=str(file))
    imported = set(bpy.data.objects) - before
    for obj in imported:
        if obj.type == 'ARMATURE':
            obj.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    result = []
    for obj in imported:
        name = canonical(obj.name)
        if obj.type != 'MESH' or not accept(name):
            continue
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(graph), depsgraph=graph)
        mesh.transform(obj.matrix_world)
        baked = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(baked)
        result.append(baked)
    for obj in imported:
        bpy.data.objects.remove(obj, do_unlink=True)
    return result


skin = re.compile(r'^(Head2|RoundNose|Ear|EarInner|_MeshInstance3D_[3457]|Neck|Calf2?|PreviewThigh2?|Mitten2?|BeanEye|Eyebrow|Smile|HairCap|HairPart|FlatSole2?|ShoeUpper2?)$')
body = import_baked('../../experience/profile-granddaughter.glb', lambda name: bool(skin.match(name)))
clothes = import_baked('lhasa_bola.glb', lambda name: name.startswith('Lhasa'))
assert any(canonical(obj.name) == 'Head2' for obj in body), 'Game mannequin head missing'
assert any(canonical(obj.name) == 'Mitten' for obj in body), 'Game mannequin hands missing'
assert len(clothes) == 13, 'Unexpected clothing parts'


def linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def material(name, color):
    rgb = tuple(linear(int(color[i:i+2], 16) / 255) for i in (1, 3, 5))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = .95
    mat.use_backface_culling = False
    return mat


def point(x, y, z):
    """Shared glTF mannequin coordinates (+Y up, +Z front) to Blender."""
    return (x, -z, y)


def mesh_object(name, vertices, faces, mat, collection):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def tube(name, coordinates, radius, mat, collection, cyclic=False):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 2
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    spline = curve.splines.new('POLY')
    spline.points.add(len(coordinates) - 1)
    for p, co in zip(spline.points, coordinates):
        p.co = (*co, 1)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve)
    curve.materials.append(mat)
    collection.objects.link(obj)
    return obj


def bead(name, location, radius, mat, collection):
    verts, faces = [], []
    for j in range(9):
        v = math.pi * j / 8
        for i in range(12):
            u = math.tau * i / 12
            verts.append(tuple(location[k] + radius * q for k, q in enumerate((math.sin(v)*math.cos(u), math.sin(v)*math.sin(u), math.cos(v)))))
    for j in range(8):
        for i in range(12):
            a=j*12+i; b=j*12+(i+1)%12
            faces.append((a,b,b+12,a+12))
    return mesh_object(name, verts, faces, mat, collection)


def accessories(outfit, collection):
    styles = outfit['accessories']
    if 'black-hat' in styles:
        mat = material('黑色宽檐帽', '#242628')
        lining_mat = material('帽腔内衬', '#15171a')
        band_mat = material('帽带', '#181a1d')
        # Sculpted Tibetan wide-brim felt hat (matches P2): snug crown opening seated at y≈2.43,
        # subtle crown crease along the top center, and saddle-curved wide brim with 4mm edge thickness.
        cols = 96
        profile = [
            # (t_brim_to_top, y_base, rx, rz, inward_inset)
            (0.0, 2.426, .276, .284, 0.000),  # inner sweatband opening bottom
            (0.1, 2.448, .271, .279, 0.000),  # crown inner rise
            (0.2, 2.470, .284, .291, 0.000),  # brim inner underside
            (0.3, 2.460, .354, .346, 0.000),  # brim mid underside
            (0.4, 2.452, .430, .385, 0.000),  # brim outer bottom edge
            (0.5, 2.457, .432, .387, 0.000),  # brim outer top edge (5mm edge thickness)
            (0.6, 2.467, .354, .346, 0.000),  # brim mid top
            (0.7, 2.480, .282, .290, 0.000),  # crown base / hatband root
            (0.8, 2.514, .255, .265, 0.000),  # lower crown
            (0.9, 2.602, .210, .223, 0.000),  # mid crown
            (1.0, 2.702, .158, .176, 0.000),  # upper shoulder
            (1.1, 2.767, .112, .138, 0.000),  # crown top rim
            (1.2, 2.744, .052, .095, 0.000),  # top pinch crease inner
            (1.3, 2.734, .000, .000, 0.000),  # top center dip
        ]
        verts = []
        for idx, (tag, y_base, rx, rz, _) in enumerate(profile):
            for i in range(cols):
                a = i * math.tau / cols
                ca, sa = math.cos(a), math.sin(a)
                # Saddle brim curl: sides (+X / -X, ca^2) curl softly up, front/back dip subtly
                brim_w = max(0.0, 1.0 - abs(idx - 4.5) / 3.0) if 2 <= idx <= 6 else 0.0
                curl = (.048 * (ca * ca) - .014 * (sa * sa)) * (max(0.0, (rx - .28) / .15)) * (1.0 if 2 <= idx <= 6 else 0.0)
                # Center-top pinch crease along front-back Z axis (sa)
                pinch = -.016 * (ca * ca) if idx >= 10 else 0.0
                # Slight natural front-back tilt (snug at brow & nape)
                tilt_y = .012 * sa
                verts.append(point(rx * ca, y_base + curl + pinch + tilt_y, .016 + rz * sa))
        faces = [(j * cols + i, j * cols + (i + 1) % cols, (j + 1) * cols + (i + 1) % cols, (j + 1) * cols + i)
                 for j in range(len(profile) - 2) for i in range(cols)]
        # Close top center cap cleanly
        top_center = len(verts) - cols
        ring_prev = top_center - cols
        for i in range(cols):
            faces.append((ring_prev + i, ring_prev + (i + 1) % cols, top_center))
        hat_obj = mesh_object('LhasaBlackHat', verts, faces, mat, collection)
        hat_obj.data.materials.append(lining_mat)
        for poly in hat_obj.data.polygons:
            if max(poly.vertices) < 2 * cols:
                poly.material_index = 1
        for poly in hat_obj.data.polygons:
            poly.use_smooth = True
        # Subtle hatband wrapping the crown base
        b_verts = []
        for k, (yb, dr) in enumerate([(2.482, .004), (2.510, .004)]):
            for i in range(cols):
                a = i * math.tau / cols
                rx = (.280 - k * .020) + dr
                rz = (.288 - k * .020) + dr
                b_verts.append(point(rx * math.cos(a), yb + .012 * math.sin(a), .016 + rz * math.sin(a)))
        b_faces = [(i, (i + 1) % cols, cols + (i + 1) % cols, cols + i) for i in range(cols)]
        band_obj = mesh_object('LhasaBlackHatBand', b_verts, b_faces, band_mat, collection)
        for poly in band_obj.data.polygons:
            poly.use_smooth = True
    if 'turquoise-necklace' in styles or 'red-cord' in styles:
        red = 'red-cord' in styles
        cord = material('颈绳', '#7c2634' if red else '#4b645b')
        coords,faces=[],[]
        for obj in collection.objects:
            if not canonical(obj.name).startswith(('LhasaShirtBody','LhasaShirtFold','LhasaShirtCollar',
                    'LhasaShirtBackCollar','LhasaSkirtBodice','MannequinTorso','Neck')):
                continue
            base=len(coords)
            coords.extend(v.co.copy() for v in obj.data.vertices)
            faces.extend([base+i for i in p.vertices] for p in obj.data.polygons)
        surface=BVHTree.FromPolygons(coords,faces)
        def on_garment(t):
            s=math.sin(t)
            height=1.965-.35*max(0,s)**1.5+.018*max(0,-s)
            radial=Vector((.65*math.cos(t),-s,0)).normalized()
            hit,normal,_,_=surface.ray_cast(Vector((0,0,height))+radial*.55,-radial,.55)
            if hit is None:raise ValueError('No neck or garment at necklace angle '+str(t))
            if normal.dot(radial)<0:normal.negate()
            return hit+normal*(.0070 if red else .0125)
        coords=[on_garment(math.tau*i/192) for i in range(192)]
        tube('LhasaNeckCord',coords,.004 if red else .0045,cord,collection,True)
        if not red:
            blue,yellow=material('青蓝珠','#60b9c3'),material('黄色珠','#e8be43')
            for i in range(21):
                t=math.pi*(i+.5)/21
                bead('LhasaNecklaceBead',on_garment(t),.016 if i%4==2 else .011,yellow if i%4==2 else blue,collection)
    if 'silver-earrings' in styles:
        mat=material('银色垂饰','#c8d2d2')
        for side in [-1,1]:
            coords=[point(side*.276+.023*math.cos(t),2.135+.040*math.sin(t),.022) for t in [math.tau*i/32 for i in range(32)]]
            tube('LhasaSilverEarring',coords,.005,mat,collection,True)


collections=[]
for outfit in recipe['outfits']:
    collection=bpy.data.collections.new(outfit['title'])
    scene.collection.children.link(collection)
    collections.append(collection)
    colors=outfit['colors']
    mats={key:material(outfit['id']+' · '+key,value) for key,value in colors.items()}
    for source in body+clothes:
        name=canonical(source.name)
        obj=bpy.data.objects.new(name,source.data.copy())
        collection.objects.link(obj)
        if 'black-hat' in outfit['accessories'] and name in ('HairCap','HairPart'):
            # Tuck the crown under the hat while preserving the exposed fringe.
            for vertex in obj.data.vertices:
                v=vertex.co
                t=max(0,min(1,(v.z-2.465)/.045))
                radius=math.hypot(v.x/.194,(v.y+.016)/.204)
                k=1+t*t*(3-2*t)*(1/max(1,radius)-1)
                v.x*=k
                v.y=(v.y+.016)*k-.016
                v.z-=.44*max(0,v.z-2.47)
        if name.startswith('Lhasa'):
            key='shirt' if name.startswith('LhasaShirt') else 'sash' if name.startswith('LhasaSash') else 'skirt'
            obj.data.materials.clear()
            obj.data.materials.append(mats[key])
            if name.startswith('LhasaShirtSleeve') and 'cuff' in mats:
                obj.data.materials.append(mats['cuff'])
                for poly in obj.data.polygons:
                    if max(obj.data.vertices[i].co.z for i in poly.vertices)<1.201:poly.material_index=1
            if name=='LhasaSashEnd' and outfit.get('sashLength'):
                for v in obj.data.vertices:v.co.z=1.36-(1.36-v.co.z)*outfit['sashLength']/.195
    accessories(outfit,collection)
for obj in body+clothes:bpy.data.objects.remove(obj,do_unlink=True)

camera_data=bpy.data.cameras.new('博拉试穿相机')
camera=bpy.data.objects.new('博拉试穿相机',camera_data)
scene.collection.objects.link(camera)
camera.location=(1.25,-8,2.55)
camera.rotation_euler=(Vector((0,0,1.40))-camera.location).to_track_quat('-Z','Y').to_euler()
camera_data.type='ORTHO'
camera_data.ortho_scale=3.12
scene.camera=camera
try:scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError as error:raise RuntimeError('EEVEE render engine unavailable: '+str(error))
scene.render.film_transparent=True
scene.render.resolution_x=640
scene.render.resolution_y=840
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=92
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.view_settings.exposure=0
scene.view_settings.gamma=1

for outfit,collection in zip(recipe['outfits'],collections):
    standalone={**outfit,'parameters':recipe['parameters'],'steps':recipe['steps'],'references':[ref for ref in recipe['references'] if ref['id'] in outfit['references']]}
    (ROOT/('lhasa-recipe-'+outfit['id']+'.json')).write_text(json.dumps(standalone,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    for other in collections:
        other.hide_render=other!=collection
        other.hide_viewport=other!=collection
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in collection.objects:obj.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(collection.objects))
    bpy.ops.export_scene.gltf(filepath=str(ROOT/(outfit['model']+'.glb')),export_format='GLB',use_selection=True,use_active_scene=True,export_animations=False,export_cameras=False,export_lights=False,export_apply=True)
    # Render the same unlit color used by the site's MeshBasicMaterial.
    # Restore export materials afterwards; these temporary shaders are only
    # for the transparent cover render, never a replacement for the asset.
    originals=[]
    flat={}
    for obj in collection.objects:
        for slot in obj.material_slots:
            mat=slot.material
            if mat not in flat:
                cover=bpy.data.materials.new('Cover '+mat.name)
                cover.use_nodes=True
                cover.node_tree.nodes.clear()
                output=cover.node_tree.nodes.new('ShaderNodeOutputMaterial')
                emission=cover.node_tree.nodes.new('ShaderNodeEmission')
                emission.inputs['Color'].default_value=mat.diffuse_color
                cover.node_tree.links.new(emission.outputs[0],output.inputs['Surface'])
                flat[mat]=cover
            originals.append((slot,mat))
            slot.material=flat[mat]
    scene.render.filepath=str(ROOT/(outfit['model']+'.webp'))
    bpy.ops.render.render(write_still=True)
    for slot,mat in originals:slot.material=mat
    print('OUTFIT_READY '+outfit['id'],flush=True)
for index,collection in enumerate(collections):
    collection.hide_render=collection.hide_viewport=index!=0
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'lhasa_outfits.blend'),compress=True)
print('FIVE_LHASA_OUTFITS_READY',flush=True)
