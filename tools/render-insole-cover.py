"""Render the repaired Wiki insole with the same flat colours as the viewer."""
import bpy,json,struct,tempfile
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]/'public/assets'
raw=(root/'models/mosuo_insole_001.glb').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+size])
for key in ['extensionsRequired','extensionsUsed']:
    if key in doc:doc[key]=[name for name in doc[key] if name!='KHR_node_visibility']
header=json.dumps(doc,separators=(',',':')).encode()
header+=b' '*((-len(header))%4)
tail=raw[20+size:]
normalized=struct.pack('<4sII',b'glTF',2,20+len(header)+len(tail))+struct.pack('<I4s',len(header),b'JSON')+header+tail
scene=bpy.data.scenes.new('鞋垫封面')
bpy.context.window.scene=scene
with tempfile.TemporaryDirectory(prefix='ww-insole-') as tmp:
    file=Path(tmp)/'insole.glb';file.write_bytes(normalized)
    bpy.ops.import_scene.gltf(filepath=str(file))
for obj in scene.objects:
    if obj.type=='ARMATURE':obj.data.pose_position='REST'
bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
originals=list(scene.objects)
for obj in originals:
    if obj.type=='MESH' and obj.name.startswith(('MosuoMagentaEdgedInsole','MosuoInsoleBinding')):
        mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(graph),depsgraph=graph)
        mesh.transform(obj.matrix_world)
        baked=bpy.data.objects.new(obj.name+' Cover',mesh)
        scene.collection.objects.link(baked)
for obj in originals:bpy.data.objects.remove(obj,do_unlink=True)
for obj in scene.objects:
    if obj.type=='MESH':
        for slot in obj.material_slots:
            color=slot.material.diffuse_color[:]
            mat=bpy.data.materials.new('鞋垫平涂')
            mat.use_nodes=True;mat.node_tree.nodes.clear()
            out=mat.node_tree.nodes.new('ShaderNodeOutputMaterial')
            ink=mat.node_tree.nodes.new('ShaderNodeEmission')
            ink.inputs['Color'].default_value=color
            mat.node_tree.links.new(ink.outputs[0],out.inputs['Surface'])
            slot.material=mat
bpy.context.view_layer.update()
corners=[obj.matrix_world@Vector(corner) for obj in scene.objects if obj.type=='MESH' for corner in obj.bound_box]
center=(Vector(tuple(min(p[k] for p in corners) for k in range(3)))+Vector(tuple(max(p[k] for p in corners) for k in range(3))))/2
data=bpy.data.cameras.new('鞋垫正面');camera=bpy.data.objects.new('鞋垫正面',data);scene.collection.objects.link(camera)
camera.location=center+Vector((0,-1,.025))
camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
data.type='ORTHO'
data.ortho_scale=1.16*max(max(p.z for p in corners)-min(p.z for p in corners),(max(p.x for p in corners)-min(p.x for p in corners))*760/600)
scene.camera=camera
try:scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError as error:raise RuntimeError(str(error))
scene.render.film_transparent=True
scene.render.resolution_x=600;scene.render.resolution_y=760;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
scene.render.filepath=str(root/'mosuo_insole_001-cover.png')
bpy.ops.render.render(write_still=True)
print('INSOLE_COVER_READY',flush=True)
