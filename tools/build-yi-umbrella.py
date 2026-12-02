"""Build the articulated oilcloth umbrella in a new Blender scene; preserve existing scenes.
Run in Blender, or via its MCP execute_blender_code. Units are metres.
"""
import bpy
import math
import json
import struct
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
N, H, LENGTH, JOINT, STRUT = 10, 1.95, 1.12, .53, .59
STEPS = 20

def stable_animation_name(path):
    # Blender suffixes duplicate action names when preserving earlier scenes.
    # Keep the public download's animation identifier independent of that state.
    data = path.read_bytes()
    size = struct.unpack_from('<I',data,12)[0]
    document = json.loads(data[20:20+size])
    for animation in document.get('animations',[]):
        if animation['name'].split('.')[0] == 'Umbrella_Open_Close':
            animation['name'] = 'Umbrella_Open_Close'
    payload = json.dumps(document,separators=(',',':')).encode('utf8')
    payload += b' '*((-len(payload))%4)
    tail = data[20+size:]
    path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(payload)+len(tail))+struct.pack('<I4s',len(payload),b'JSON')+payload+tail)

def rib(t, angle, opening):
    theta = math.radians(3 + 74 * opening)
    r = LENGTH * t * math.sin(theta)
    z = H - LENGTH * t * math.cos(theta) - .11 * t * t * opening
    return Vector((r * math.cos(angle), r * math.sin(angle), z))

def panel_point(t, u, angle, opening):
    # Span the two supported ribs by a chord, not a rotating radial surface.
    # A circular cut-in has nonzero end slopes: adjacent panels meet in a
    # pointed, tensioned rib tip rather than a smooth sinusoidal wave.
    left = rib(t, angle, opening)
    right = rib(t, angle + 2*math.pi/N, opening)
    point = left.lerp(right, u)
    half_chord = (right-left).length/2
    sag = half_chord * .32 * t*t * opening
    arc = 0
    if sag > 1e-9:
        radius = (half_chord*half_chord+sag*sag)/(2*sag)
        x = (2*u-1)*half_chord
        arc = max(0, math.sqrt(max(0,radius*radius-x*x))-(radius-sag))
    inward = Vector((math.cos(angle+math.pi/N),math.sin(angle+math.pi/N),0))
    point -= inward*arc
    # A shallow recessed panel between the raised ribs; keep seams attached.
    point.z -= .055*t*opening*(arc/sag if sag > 1e-9 else 0)
    fold = 4*u*(1-u)*(1-opening)
    point.x *= 1-.72*fold
    point.y *= 1-.72*fold
    point.z -= .09*fold*4*t*(1-t)
    return point

def geometry(opening):
    verts, faces, mats = [], [], []
    def tube(a, b, radius, material, sides=8):
        a, b = Vector(a), Vector(b)
        axis = (b-a).normalized()
        u = axis.cross(Vector((0, 1, 0)))
        if u.length < .01: u = axis.cross(Vector((1, 0, 0)))
        u.normalize()
        v = axis.cross(u)
        k = len(verts)
        for point in (a,b):
            verts.extend(point + radius*(u*math.cos(i*2*math.pi/sides)+v*math.sin(i*2*math.pi/sides)) for i in range(sides))
        faces.extend(tuple(k+j for j in range(sides-1,-1,-1)) for _ in range(1))
        mats.append(material)
        faces.append(tuple(k+sides+j for j in range(sides))); mats.append(material)
        for i in range(sides):
            j=(i+1)%sides
            faces.append((k+i,k+j,k+sides+j,k+sides+i)); mats.append(material)
    tube((0,0,0),(0,0,H+.065),.018,2,12)
    tube((0,0,.04),(0,0,.29),.023,3,12)
    tube((0,0,H-.035),(0,0,H+.015),.038,3,12)
    joint = rib(JOINT/LENGTH,0,opening)
    runner = joint.z - math.sqrt(STRUT**2-joint.x**2)
    tube((0,0,runner-.035),(0,0,runner+.035),.041,3,12)
    for i in range(N):
        angle=2*math.pi*i/N
        for j in range(12):
            a=rib(j/12,angle,opening); b=rib((j+1)/12,angle,opening)
            a.z-=.009; b.z-=.009
            tube(a,b,.008 if j<6 else .0055,3 if j%4==0 else 2)
        tip=rib(1,angle,opening)
        direction=(tip-rib(.95,angle,opening)).normalized()
        tube(tip,tip+direction*.04,.0048,2)
        end=rib(JOINT/LENGTH,angle,opening)
        tube((0,0,runner),end,.006,3)
        # Joined panel grid, with inward gathering between ribs as the runner lowers.
        offset=len(verts); rows,cols=18,16
        for row in range(rows+1):
            t=.018+(1-.018)*row/rows
            for col in range(cols+1):
                u=col/cols
                verts.append(panel_point(t,u,angle,opening))
        for row in range(rows):
            for col in range(cols):
                a=offset+row*(cols+1)+col
                faces.append((a,a+1,a+cols+2,a+cols+1)); mats.append(i%2)
    return verts,faces,mats,runner

def build():
    scene=bpy.data.scenes.new('彝族黄伞 · 开合结构')
    bpy.context.window.scene=scene
    verts,faces,indices,_=geometry(1)
    mesh=bpy.data.meshes.new('油布与竹木联动网格'); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new('YiYellowUmbrella',mesh); scene.collection.objects.link(obj)
    for name,color in [('黄油布',(0.78,.45,.075,1)),('黄油布分片',(0.84,.51,.10,1)),('竹骨',(0.47,.265,.075,1)),('木滑套与撑骨',(.32,.15,.045,1))]:
        mat=bpy.data.materials.new(name); mat.diffuse_color=color; mat.use_nodes=True
        shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Base Color'].default_value=color; shader.inputs['Roughness'].default_value=.72
        mat.use_backface_culling=False; mesh.materials.append(mat)
    for polygon,index in zip(mesh.polygons,indices): polygon.material_index=index
    obj.shape_key_add(name='Basis')
    keys=[]
    for step in range(STEPS+1):
        key=obj.shape_key_add(name=f'opening_{step:02d}')
        points,_,_,_=geometry(step/STEPS)
        for vertex,point in zip(key.data,points): vertex.co=point
        keys.append(key)
    # One exported action, closed -> open -> closed. Scrubbing also works in Blender.
    for frame in range(1,122,3):
        p=1-abs((frame-1)/60-1)
        scaled=max(0,min(STEPS,p*STEPS))
        for index,key in enumerate(keys):
            key.value=max(0,1-abs(scaled-index)); key.keyframe_insert('value',frame=frame)
    action=obj.data.shape_keys.animation_data.action; action.name='Umbrella_Open_Close'
    for curve in action.fcurves:
        for point in curve.keyframe_points: point.interpolation='LINEAR'
    scene.frame_start=1; scene.frame_end=121; scene.render.fps=30; scene.frame_set(61)
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    output=ROOT/'public/assets/models/yi-yellow-umbrella.glb'
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True,use_active_scene=True,export_animations=True,export_morph=True)
    stable_animation_name(output)
    camera_data=bpy.data.cameras.new('黄伞预览相机'); camera=bpy.data.objects.new('黄伞预览相机',camera_data)
    scene.collection.objects.link(camera); camera.location=(3,-5,2.6)
    camera.rotation_euler=(Vector((0,0,1.05))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera_data.type='ORTHO'; camera_data.ortho_scale=2.7; scene.camera=camera
    scene.render.engine='CYCLES'; scene.cycles.samples=16
    scene.world=bpy.data.worlds.new('黄伞柔光'); scene.world.use_nodes=True
    next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs['Color'].default_value=(.7,.7,.7,1)
    scene.render.resolution_x=720; scene.render.resolution_y=720; scene.render.resolution_percentage=100
    scene.render.film_transparent=True; scene.render.image_settings.file_format='WEBP'; scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(ROOT/'public/assets/node-styles/yi-yellow-umbrella.webp')
    bpy.ops.render.render(write_still=True)
    scratch=ROOT/'.local-development'; scratch.mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(scratch/'彝族黄伞.blend'))
    print('Umbrella exported:',len(verts),'vertices;',len(faces),'faces; animation frames 1 closed / 61 open / 121 closed')

if __name__=='__main__': build()
