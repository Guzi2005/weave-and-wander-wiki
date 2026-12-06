"""Assemble Republican garment patterns (Qipao & Aoqun) on smooth VolumeDoll mannequin in Blender.
Run: blender --background --factory-startup --python tools/build-republican-garments.py
"""
import json
import re
import struct
import tempfile
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / 'public/assets/models'
FABRICS = ROOT / 'public/assets/node-styles/fabrics'
MANNEQUIN = ROOT / 'public/experience/profile-granddaughter.glb'

scene = bpy.data.scenes.new('服装版型 · 旗袍与民国袄裙')
bpy.context.window.scene = scene

DEFAULT_CLOTH = re.compile(
    r'^(TailoredShell|LongSkirt|HemRibbon|FineHemRibbon|WaistRibbon|StandingCollar|Petal\d+|FlowerCenter|Button\d+|CuffBinding\d*|CuffThickness\d*|SleeveLining\d*)$'
)


def import_glb(filepath, accept=None):
    raw = Path(filepath).read_bytes()
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20 + size])
    for key in ['extensionsRequired', 'extensionsUsed']:
        if key in doc:
            doc[key] = [n for n in doc[key] if n != 'KHR_node_visibility']
    header = json.dumps(doc, separators=(',', ':')).encode()
    header += b' ' * ((-len(header)) % 4)
    tail = raw[20 + size:]
    normalized = struct.pack('<4sII', b'glTF', 2, 20 + len(header) + len(tail)) + struct.pack('<I4s', len(header), b'JSON') + header + tail
    before = set(bpy.data.objects)
    with tempfile.TemporaryDirectory(prefix='ww-gp-') as tmp:
        f = Path(tmp) / Path(filepath).name
        f.write_bytes(normalized)
        bpy.ops.import_scene.gltf(filepath=str(f))
    imported = set(bpy.data.objects) - before
    if accept is not None:
        for obj in list(imported):
            clean = re.sub(r'\.\d+$', '', obj.name)
            if obj.type == 'MESH' and not accept(clean):
                obj.hide_render = True
                obj.hide_viewport = True
    return imported


def assign_fabric(objs, targets, tex_path):
    if not tex_path.exists():
        return
    img = bpy.data.images.load(str(tex_path), check_existing=True)
    for o in objs:
        if o.type != 'MESH':
            continue
        clean = re.sub(r'\.\d+$', '', o.name)
        if not any(clean.startswith(t) for t in targets):
            continue
        mat = o.data.materials[0] if o.data.materials else bpy.data.materials.new(clean)
        mat.use_nodes = True
        nt = mat.node_tree
        tex_node = nt.nodes.new('ShaderNodeTexImage')
        tex_node.image = img
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            nt.links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
        if not o.data.materials:
            o.data.materials.append(mat)


body_objs = import_glb(MANNEQUIN, accept=lambda name: not DEFAULT_CLOTH.match(name))
qipao_objs = import_glb(MODELS / 'qipao.glb')
aoqun_objs = import_glb(MODELS / 'aoqun.glb')

assign_fabric(qipao_objs, ('QipaoBody', 'QipaoCollar', 'QipaoSleeve'), FABRICS / 'qipao-floral-red.webp')
assign_fabric(aoqun_objs, ('AoqunTop', 'AoqunCollar', 'AoqunSleeveL', 'AoqunSleeveR'), FABRICS / 'aoqun-brocade-apricot.webp')
assign_fabric(aoqun_objs, ('AoqunSkirt',), FABRICS / 'aoqun-skirt-black-jacquard.webp')

for o in qipao_objs | aoqun_objs:
    if o.type == 'MESH':
        for poly in o.data.polygons:
            poly.use_smooth = True

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(MODELS / 'republican_garments.blend'), compress=True)
print('SAVED republican_garments.blend', len(qipao_objs), len(aoqun_objs))
