"""Render isolated inspection views using the Wiki's unlit flat material colours.
Run: blender --background --factory-startup --python tools/render-yi-hat-nodes.py
"""
import bpy
import sys
from pathlib import Path
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
assets = root / 'public/assets'
inspection_dir = root / '.local-development'
inspection_dir.mkdir(exist_ok=True)
scene = bpy.data.scenes.new('帽子节点样式封面')
bpy.context.window.scene = scene
camera_data = bpy.data.cameras.new('帽子相机')
camera = bpy.data.objects.new('帽子相机', camera_data)
scene.collection.objects.link(camera)
camera_data.type = 'ORTHO'
scene.camera = camera
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = 720
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 95
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'

for model, slug in [('yi_adu_hat', 'yi-adu-hat'), ('yi_liberation_cap_plain', 'yi-liberation-cap-plain'), ('beret', 'beret'), ('doctorate', 'doctorate')]:
    if '--' in sys.argv and model not in sys.argv[sys.argv.index('--')+1:]:
        continue
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(assets / 'models' / (model + '.glb')))
    imported = set(bpy.data.objects) - before
    meshes = [obj for obj in imported if obj.type == 'MESH']
    for obj in meshes:
        for slot in obj.material_slots:
            source = slot.material
            material = bpy.data.materials.new('平涂 ' + source.name)
            material.use_nodes = True
            material.node_tree.nodes.clear()
            output = material.node_tree.nodes.new('ShaderNodeOutputMaterial')
            ink = material.node_tree.nodes.new('ShaderNodeEmission')
            ink.inputs['Color'].default_value = source.diffuse_color
            material.node_tree.links.new(ink.outputs[0], output.inputs['Surface'])
            slot.material = material
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(p) for obj in meshes for p in obj.bound_box]
    low = Vector(tuple(min(p[k] for p in corners) for k in range(3)))
    high = Vector(tuple(max(p[k] for p in corners) for k in range(3)))
    center = (low + high) * .5
    camera_data.ortho_scale = max(high.x-low.x, high.z-low.z, high.y-low.y) * 1.20
    cover_direction = (1.6, -3, 2) if model == 'doctorate' else (1.1, -3, 1.15) if model == 'yi_adu_hat' else (3, -1.6, .45)
    for view, direction in [('cover', cover_direction), ('side', (3, -.15, .5)), ('inside', (1.2, -3, -2.3))]:
        camera.location = center + Vector(direction)
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z', 'Y').to_euler()
        destination = inspection_dir / (slug+'-'+view+'.webp')
        scene.render.filepath = str(destination)
        bpy.ops.render.render(write_still=True)
    for obj in imported:
        bpy.data.objects.remove(obj, do_unlink=True)
print('HAT_COVERS_READY', flush=True)
