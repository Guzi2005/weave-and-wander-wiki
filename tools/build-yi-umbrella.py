"""Inspect and render the canonical umbrella exported by export-yi-umbrella.mjs.
The browser and downloadable GLB share umbrella-model.js as their geometry source.
Run the Node exporter first, then execute this file through Blender MCP.
"""
import bpy
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
scene=bpy.data.scenes.new('彝族黄伞 · 分离铰点与参数模型')
bpy.context.window.scene=scene
scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/assets/models/yi-yellow-umbrella.glb'))
scene.frame_start=1
scene.frame_end=121
scene.render.fps=30
scene.frame_set(61)
umbrella=[obj for obj in scene.objects if obj.type=='MESH']
for obj in umbrella:
    obj.select_set(True)
camera_data=bpy.data.cameras.new('黄伞结构相机')
camera=bpy.data.objects.new('黄伞结构相机',camera_data)
scene.collection.objects.link(camera)
camera.location=(2.2,-5.4,1.12)
camera.rotation_euler=(Vector((0,0,1.02))-camera.location).to_track_quat('-Z','Y').to_euler()
camera_data.type='ORTHO'
camera_data.ortho_scale=2.7
scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('黄伞柔光')
scene.world.use_nodes=True
next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs['Color'].default_value=(.7,.7,.7,1)
scene.render.resolution_x=720
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(ROOT/'public/assets/node-styles/yi-yellow-umbrella.webp')
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.local-development/彝族黄伞.blend'))
print('Imported canonical animated model:',[obj.name for obj in umbrella])
