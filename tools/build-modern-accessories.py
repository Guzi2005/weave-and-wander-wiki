"""Assemble modern accessories (staff badge, glasses & armband) on the profile mannequin in Blender.
Run: blender --background --factory-startup --python tools/build-modern-accessories.py
"""
import json
import struct
import tempfile
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / 'public/assets/models'
MANNEQUIN = ROOT / 'public/experience/profile-granddaughter.glb'

scene = bpy.data.scenes.new('现代配饰 · 工牌、眼镜与袖章')
bpy.context.window.scene = scene


def import_glb(filepath):
    raw = Path(filepath).read_bytes()
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20 + size])
    for key in ['extensionsRequired', 'extensionsUsed']:
        if key in doc:
            doc[key] = [n for n in doc[key] if n != 'KHR_node_visibility']
    header = json.dumps(document := doc, separators=(',', ':')).encode()
    header += b' ' * ((-len(header)) % 4)
    tail = raw[20 + size:]
    normalized = struct.pack('<4sII', b'glTF', 2, 20 + len(header) + len(tail)) + struct.pack('<I4s', len(header), b'JSON') + header + tail
    before = set(bpy.data.objects)
    with tempfile.TemporaryDirectory(prefix='ww-mod-acc-') as tmp:
        f = Path(tmp) / Path(filepath).name
        f.write_bytes(normalized)
        bpy.ops.import_scene.gltf(filepath=str(f))
    return set(bpy.data.objects) - before


base_objs = import_glb(MANNEQUIN)
badge_objs = import_glb(MODELS / 'staff_badge.glb')
armband_objs = import_glb(MODELS / 'armband.glb')

glasses_objs = import_glb(MODELS / 'glasses.glb')
for o in badge_objs | armband_objs | glasses_objs:
    if o.type == 'MESH':
        for poly in o.data.polygons:
            poly.use_smooth = True

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(MODELS / 'modern_accessories.blend'), compress=True)
print('SAVED modern_accessories.blend', len(badge_objs), len(armband_objs), len(glasses_objs))
