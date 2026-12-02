extends SceneTree
## Run in the sibling game project to reuse its mesh/material helpers.
## godot --headless --path ../weave-and-wander --script <this file> -- <Wiki public/assets>
const Catalog = preload("res://captures/review_20261110/parametric_models_catalog.gd")
const SIDES := 96
const RADIUS := 0.302
const HEIGHT := 0.38
const TAPER := 1.015
const THICKNESS := 0.004
const CLOTH := Color(0.12, 0.14, 0.18)

func _initialize():
	run.call_deferred()

func run():
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		push_error("Pass the Wiki public/assets directory after --")
		quit(1)
		return
	var folder: String = args[0].path_join("models")
	DirAccess.make_dir_recursive_absolute(folder)
	var adu := Node3D.new()
	adu.name = "YiAduHat"
	root.add_child(adu)
	build_smooth_adu(adu)
	var cap := build_plain_cap()
	root.add_child(cap)
	for pair in [[adu,"yi_adu_hat"],[cap,"yi_liberation_cap_plain"]]:
		standard_materials(pair[0])
		var document := GLTFDocument.new()
		var state := GLTFState.new()
		if document.append_from_scene(pair[0], state) != OK:
			quit(1)
			return
		var output: String = folder.path_join(pair[1]+".glb")
		if document.write_to_filesystem(state,output) != OK:
			quit(1)
			return
		print("HAT_EXPORTED ",output)
	quit()

func standard_materials(node: Node):
	if node is MeshInstance3D:
		var material := StandardMaterial3D.new()
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
		material.roughness = 0.95
		if node.material_override is ShaderMaterial:
			material.albedo_color = node.material_override.get_shader_parameter("pigment")
		node.material_override = material
	for child in node.get_children():
		standard_materials(child)

func surface(parent: Node3D, label: String, vertices: PackedVector3Array, indices: PackedInt32Array, color: Color, normals := PackedVector3Array()):
	if normals.is_empty():
		normals = Catalog.compute_welded_normals(vertices,indices)
	Catalog.build_mesh_instance(parent,label,vertices,normals,indices,color)

func base_y(angle: float) -> float:
	return -0.026 * (1.0-sin(angle))*0.5

func wall_point(angle: float, t: float, inset := 0.0) -> Vector3:
	var radius := RADIUS*lerpf(1.0,TAPER,t)-inset
	return Vector3(cos(angle)*radius,lerpf(base_y(angle),HEIGHT-0.004,t),sin(angle)*(radius*1.05))

func flat_disk(parent: Node3D, label: String, y: float, radius: float, up: bool):
	var vertices := PackedVector3Array([Vector3(0,y,0)])
	var normals := PackedVector3Array([Vector3.UP if up else Vector3.DOWN])
	var indices := PackedInt32Array()
	for s in SIDES:
		var a := TAU*s/SIDES
		vertices.append(Vector3(cos(a)*radius,y,sin(a)*radius*1.05))
		normals.append(Vector3.UP if up else Vector3.DOWN)
	for s in SIDES:
		var next := (s+1)%SIDES
		indices.append_array(PackedInt32Array([0,s+1,next+1] if up else [0,next+1,s+1]))
	surface(parent,label,vertices,indices,CLOTH.lightened(0.02) if up else CLOTH.darkened(0.28),normals)

func build_plain_cap() -> Node3D:
	var hat := Node3D.new()
	hat.name = "YiLiberationCapPlain"
	var pivot := Node3D.new()
	pivot.name = "CapPivot"
	pivot.position = Vector3(0,0.378+0.015*cos(deg_to_rad(16)),0.032-0.050*sin(deg_to_rad(16)))
	pivot.rotation.x = -deg_to_rad(16)
	hat.add_child(pivot)
	# One shared profile for the outer wall, inner lining and lower binding.
	var rings := 12
	var stride := SIDES+1
	var vertices := PackedVector3Array()
	var indices := PackedInt32Array()
	var inner_indices := PackedInt32Array()
	for lining in 2:
		for r in rings+1:
			for s in SIDES+1:
				vertices.append(wall_point(TAU*s/SIDES,float(r)/rings,THICKNESS*lining))
	var count := (rings+1)*stride
	for lining in 2:
		for r in rings:
			for s in SIDES:
				var a := lining*count+r*stride+s
				var b := a+stride
				if lining == 0:
					Catalog.emit_quad_outward(vertices,indices,a,a+1,b+1,b,Vector3(0,HEIGHT/2,0))
				else:
					# Inner normals face the opening; do not reorient them radially outward.
					inner_indices.append_array(PackedInt32Array([a,b,b+1,a,b+1,a+1]))
	for s in SIDES:
		indices.append_array(PackedInt32Array([s,count+s,count+s+1,s,count+s+1,s+1]))
	surface(pivot,"CapBarrelLined",vertices,indices,CLOTH)
	surface(pivot,"CapInnerWall",vertices,inner_indices,CLOTH.darkened(0.28))
	# A closed 4 mm lid with a narrow bevel and a unique fan centre: no
	# coincident centre ring or welded radial normals on the planar top.
	flat_disk(pivot,"CapTopFlat",HEIGHT,RADIUS*TAPER-0.004,true)
	flat_disk(pivot,"CapTopLining",HEIGHT-0.004,RADIUS*TAPER-THICKNESS,false)
	vertices = PackedVector3Array()
	indices = PackedInt32Array()
	for r in 2:
		var radius := RADIUS*TAPER-0.004*r
		for s in SIDES+1:
			var a := TAU*s/SIDES
			vertices.append(Vector3(cos(a)*radius,HEIGHT-0.004+0.004*r,sin(a)*radius*1.05))
	for s in SIDES:
		Catalog.emit_quad_outward(vertices,indices,s,s+1,stride+s+1,stride+s,Vector3(0,HEIGHT-0.1,0))
	surface(pivot,"CapTopBevel",vertices,indices,CLOTH)
	# The visor starts on the barrel surface, never inside its open interior.
	# Top and underside each follow the barrel at their own attachment height.
	var visor := PackedVector3Array()
	var tris := PackedInt32Array()
	var cols := 64
	var rows := 12
	var visor_count := (cols+1)*(rows+1)
	for layer in 2:
		for r in rows+1:
			var v := float(r)/rows
			for s in cols+1:
				var u := float(s)/cols
				var a := lerpf(PI*0.12,PI*0.88,u)
				var envelope := pow(sin(PI*u),1.2)
				var t := 0.075+(0.003 if layer == 0 else -0.003)/(HEIGHT-0.004-base_y(a))
				var point := wall_point(a,t)
				point.x *= 1.0+0.025*envelope*v
				point.z += 0.135*envelope*v
				point.y -= 0.028*v*v*envelope
				visor.append(point)
	for layer in 2:
		for r in rows:
			for s in cols:
				var a := layer*visor_count+r*(cols+1)+s
				var b := a+cols+1
				tris.append_array(PackedInt32Array([a,a+1,b+1,a,b+1,b] if layer == 0 else [a,b,b+1,a,b+1,a+1]))
	# Only close the outer lip. The root is joined directly to the barrel.
	for s in cols:
		var a := rows*(cols+1)+s
		tris.append_array(PackedInt32Array([a,a+visor_count,a+visor_count+1,a,a+visor_count+1,a+1]))
	surface(pivot,"CapVisor",visor,tris,CLOTH)
	return hat

# A rotationally symmetric curved frustum: both rims are true circles.
func build_smooth_adu(parent: Node3D):
	var pivot := Node3D.new()
	pivot.name = "AduHatPivot"
	pivot.rotation.x = -0.2
	parent.add_child(pivot)
	var sides := 128
	var rings := 32
	var stride := sides+1
	var color := Color(0.08,0.08,0.10)
	for lining in 2:
		var vertices := PackedVector3Array()
		var indices := PackedInt32Array()
		for r in rings+1:
			var t := float(r)/rings
			var radius := lerpf(0.288,0.435,0.65*t+0.35*t*t)-0.004*lining
			for s in sides+1:
				var a := TAU*s/sides
				vertices.append(Vector3(cos(a)*radius,0.5*t,sin(a)*radius))
		for r in rings:
			for s in sides:
				var a := r*stride+s
				Catalog.emit_quad_outward(vertices,indices,a,a+1,a+stride+1,a+stride,Vector3(0,0.25,0))
		surface(pivot,"AduLining" if lining else "AduSmoothCrown",vertices,indices,color.darkened(0.18) if lining else color)
	var top := PackedVector3Array([Vector3(0,0.5,0)])
	var tris := PackedInt32Array()
	for s in sides:
		var a := TAU*s/sides
		top.append(Vector3(cos(a)*0.435,0.5,sin(a)*0.435))
	for s in sides:
		tris.append_array(PackedInt32Array([0,s+1,(s+1)%sides+1]))
	surface(pivot,"AduCircularTop",top,tris,color.lightened(0.015))
	var lip := PackedVector3Array()
	tris = PackedInt32Array()
	for r in 2:
		for s in sides+1:
			var a := TAU*s/sides
			lip.append(Vector3(cos(a)*(0.288-0.004*r),0,sin(a)*(0.288-0.004*r)))
	for s in sides:
		tris.append_array(PackedInt32Array([s,s+stride,s+stride+1,s,s+stride+1,s+1]))
	surface(pivot,"AduOpeningBinding",lip,tris,color)
