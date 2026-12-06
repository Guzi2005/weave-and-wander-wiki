extends SceneTree
## Run against the game project with --script ABSOLUTE_SCRIPT -- ABSOLUTE_OUTPUT.glb.
## Exports the smooth VolumeDoll mannequin (matching skirt-avatar.glb) with full 22-bone rig,
## idle/walk/sewing animations, smooth PreviewThigh legs, and HeadwearSlot anchor.

class SmoothGarmentShell extends "res://components/simple_garment.gd":
	func rebuild() -> void:
		_pending = false
		var vertices := PackedVector3Array()
		var normals := PackedVector3Array()
		var indices := PackedInt32Array()
		var arm_weights := PackedFloat32Array()
		var body := [
			Vector3(waist_height, 0.285, 0.202),
			Vector3(1.52, 0.263, 0.194),
			Vector3(1.66, 0.256, 0.186),
			Vector3(1.76, 0.246, 0.172),
			Vector3(1.82, 0.228, 0.152),
			Vector3(1.86, 0.194, 0.132),
			Vector3(1.90, 0.150, 0.112),
			Vector3(1.93, 0.105, 0.095),
		]
		_append_part(body, [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], 0.0, vertices, normals, indices, arm_weights)
		set_meta("torso_index_count", indices.size())
		for side in [-1.0, 1.0]:
			var sleeve := [
				Vector3(1.195, 0.140, 0.144),
				Vector3(1.35, 0.124, 0.130),
				Vector3(1.42, 0.113, 0.126),
				Vector3(1.48, 0.105, 0.123),
				Vector3(1.55, 0.100, 0.120),
				Vector3(1.64, 0.096, 0.116),
				Vector3(1.72, 0.093, 0.112),
				Vector3(1.78, 0.088, 0.104),
				Vector3(1.82, 0.082, 0.095),
				Vector3(1.86, 0.072, 0.082),
				Vector3(1.89, 0.056, 0.068),
			]
			var centers := [0.300, 0.286, 0.276, 0.266, 0.250, 0.224, 0.195, 0.168, 0.146, 0.120, 0.094]
			for i in sleeve.size():
				var influence := 1.0 - smoothstep(1.20, 1.80, sleeve[i].x)
				sleeve[i].y *= lerpf(1.0, cuff_width, influence)
				sleeve[i].z *= lerpf(1.0, cuff_width, influence)
				sleeve[i].x = 1.83 - (1.83 - sleeve[i].x) * sleeve_length
				centers[i] *= side
			_append_part(sleeve, centers, side, vertices, normals, indices, arm_weights)
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = vertices
		arrays[Mesh.ARRAY_NORMAL] = normals
		arrays[Mesh.ARRAY_INDEX] = indices
		var result := ArrayMesh.new()
		result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		mesh = result
		set_meta("garment_component", "simple_shell")
		set_meta("garment_arm_weights", arm_weights)
		geometry_rebuilt.emit()


class ProfileAvatarDoll extends "res://scripts/volume_doll.gd":
	var skirt_avatar_mode := false

	func _new_garment_shell() -> MeshInstance3D:
		return SmoothGarmentShell.new()

	func _append_tube_section(
		centers: Array,
		radii: Array,
		segs: int,
		vertices: PackedVector3Array,
		normals: PackedVector3Array,
		indices: PackedInt32Array
	) -> void:
		var base := vertices.size()
		var rows := centers.size()
		for r in rows:
			var c: Vector3 = centers[r]
			var rad: Vector2 = radii[r]
			var tangent: Vector3
			if r == 0:
				tangent = (centers[1] - centers[0]).normalized()
			elif r == rows - 1:
				tangent = (centers[rows - 1] - centers[rows - 2]).normalized()
			else:
				tangent = (centers[r + 1] - centers[r - 1]).normalized()
			var ref_up := Vector3(0.0, 0.0, 1.0) if absf(tangent.dot(Vector3(0.0, 0.0, 1.0))) < 0.92 else Vector3(1.0, 0.0, 0.0)
			var u_axis := tangent.cross(ref_up).normalized()
			var v_axis := tangent.cross(u_axis).normalized()
			for j in segs + 1:
				var a := TAU * float(j) / float(segs)
				var ca := cos(a)
				var sa := sin(a)
				var offset := u_axis * (ca * rad.x) + v_axis * (sa * rad.y)
				vertices.append(c + offset)
				var nrm := (u_axis * (ca / maxf(rad.x, 0.0005)) + v_axis * (sa / maxf(rad.y, 0.0005))).normalized()
				normals.append(nrm)
		for r in rows - 1:
			for j in segs:
				var a := base + r * (segs + 1) + j
				var b := a + segs + 1
				indices.append_array([a, b, a + 1, b, b + 1, a + 1])

	func _build_shared_hand(parent: Node3D, side: float, color: Color) -> void:
		# Sleek, vertically continuous wrist-to-fingertip hand with an organic inner-front thumb
		# (replaces the oversized bulbous shared_hand.json mitten).
		var vertices := PackedVector3Array()
		var normals := PackedVector3Array()
		var indices := PackedInt32Array()

		# 1. Streamlined palm-to-fingers blade seamlessly continuing the bare wrist (rx ~ 0.040)
		var palm_rings := [
			[Vector3(0.010 * side, -0.520, 0.030), Vector2(0.037, 0.038)],
			[Vector3(0.015 * side, -0.562, 0.031), Vector2(0.039, 0.040)],
			[Vector3(0.017 * side, -0.602, 0.032), Vector2(0.040, 0.043)],
			[Vector3(0.017 * side, -0.646, 0.033), Vector2(0.039, 0.044)],
			[Vector3(0.015 * side, -0.690, 0.032), Vector2(0.035, 0.041)],
			[Vector3(0.012 * side, -0.730, 0.030), Vector2(0.028, 0.034)],
			[Vector3(0.010 * side, -0.758, 0.029), Vector2(0.019, 0.023)],
			[Vector3(0.009 * side, -0.772, 0.028), Vector2(0.010, 0.011)],
			[Vector3(0.009 * side, -0.777, 0.028), Vector2(0.001, 0.001)],
		]
		var palm_segs := 24
		var p_base := vertices.size()
		for r in palm_rings.size():
			var c: Vector3 = palm_rings[r][0]
			var rad: Vector2 = palm_rings[r][1]
			for j in palm_segs + 1:
				var a := TAU * float(j) / float(palm_segs)
				var sa := sin(a)
				var ca := cos(a)
				vertices.append(Vector3(c.x + rad.x * sa, c.y, c.z + rad.y * ca))
				normals.append(Vector3(sa / maxf(rad.x, 0.001), 0.0, ca / maxf(rad.y, 0.001)).normalized())
		for r in palm_rings.size() - 1:
			for j in palm_segs:
				var a := p_base + r * (palm_segs + 1) + j
				var b := a + palm_segs + 1
				indices.append_array([a, a + 1, b, b, a + 1, b + 1])

		# 2. Natural sculpted thumb emerging smoothly from the inner-front upper palm, clear of torso/hip
		var thumb_centers := [
			Vector3(0.002 * side, -0.580, 0.048),
			Vector3(-0.015 * side, -0.606, 0.062),
			Vector3(-0.031 * side, -0.632, 0.075),
			Vector3(-0.040 * side, -0.656, 0.083),
			Vector3(-0.042 * side, -0.674, 0.084),
			Vector3(-0.040 * side, -0.683, 0.082),
			Vector3(-0.039 * side, -0.686, 0.081),
		]
		var thumb_radii := [
			Vector2(0.020, 0.020),
			Vector2(0.0175, 0.0175),
			Vector2(0.0155, 0.0155),
			Vector2(0.0135, 0.0135),
			Vector2(0.0105, 0.0105),
			Vector2(0.0055, 0.0055),
			Vector2(0.001, 0.001),
		]
		_append_tube_section(thumb_centers, thumb_radii, 16, vertices, normals, indices)

		_mesh(parent, "Mitten", vertices, normals, indices, color)

	func _build_volume_body() -> void:
		super._build_volume_body()
		if skirt_avatar_mode:
			_garment.waist_height = 1.31
			_garment.rebuild()
		# Keep continuous smooth thighs hidden beneath LongSkirt for short skirts, trousers, and leg-warmer views.
		for leg in legs:
			var thigh := _lathe(leg, "PreviewThigh", [
				Vector3(-0.50, 0.080, 0.084),
				Vector3(-0.40, 0.075, 0.079),
				Vector3(-0.20, 0.102, 0.108),
				Vector3(0.02, 0.115, 0.120),
				Vector3(0.10, 0.105, 0.110),
			], get_skin_color(), 16)
			thigh.position.z = 0.045

	func _build_volume_head() -> void:
		super._build_volume_head()
		if head_rig.get_node_or_null("HeadwearSlot") == null:
			var slot := Node3D.new()
			slot.name = "HeadwearSlot"
			slot.position = Vector3(0.0, 0.055, -0.025)
			slot.rotation_degrees = Vector3(-8.0, 0.0, -4.0)
			head_rig.add_child(slot)


func _initialize() -> void:
	export_doll.call_deferred()


func _pigment_for_part(part: MeshInstance3D) -> Color:
	var material: Material = part.material_override
	if material == null and part.mesh != null and part.mesh.get_surface_count() > 0:
		material = part.mesh.surface_get_material(0)
	if material is ShaderMaterial:
		var pigment: Variant = material.get_shader_parameter("pigment")
		if pigment is Color:
			return pigment
	elif material is BaseMaterial3D:
		return material.albedo_color
	return Color.WHITE


func _export_skirt_avatar(doll: ProfileAvatarDoll, output_path: String) -> void:
	doll.rig.animate(0, 0, "idle", 0)
	var excluded := ["WaistRibbon", "ApronStrapL", "ApronStrapR", "ApronTie"]
	var positions := PackedVector3Array()
	var colors := PackedColorArray()
	var indices := PackedInt32Array()
	var vertex_offset := 0
	for part: MeshInstance3D in doll.rig.meshes:
		var semantic := str(part.get_meta("semantic", ""))
		if semantic in ["skirt", "apron"] or str(part.name) in excluded or not part.is_visible_in_tree():
			continue
		if part.mesh == null or part.mesh.get_surface_count() < 1:
			continue
		var arrays := part.mesh.surface_get_arrays(0)
		var deformed: PackedVector3Array = doll.rig.deformed_vertices(part)
		var color := _pigment_for_part(part).srgb_to_linear()
		var part_indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		if part_indices.is_empty():
			for i in deformed.size():
				part_indices.append(i)
		positions.append_array(deformed)
		for _i in deformed.size():
			colors.append(color)
		for idx in part_indices:
			indices.append(idx + vertex_offset)
		vertex_offset += deformed.size()
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = positions
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	var merged := ArrayMesh.new()
	merged.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.roughness = 1.0
	var mesh_node := MeshInstance3D.new()
	mesh_node.name = "SkirtAvatar"
	mesh_node.mesh = merged
	mesh_node.material_override = material
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_scene(mesh_node, state) != OK or doc.write_to_filesystem(state, output_path) != OK:
		push_error("Failed to export smooth skirt-avatar.glb")
		quit(1)
		mesh_node.free()
		return
	print("EXPORTED SMOOTH SKIRT AVATAR (", positions.size(), " verts) -> ", output_path)
	mesh_node.free()


func export_doll() -> void:
	var args := OS.get_cmdline_user_args()
	var skirt_mode := args.size() == 2 and args[0] == "--skirt-avatar" and args[1].is_absolute_path()
	var output_path := args[1] if skirt_mode else (args[0] if args.size() == 1 else "")
	if not skirt_mode and (args.size() != 1 or not output_path.is_absolute_path()):
		push_error("Expected [--skirt-avatar] ABSOLUTE_OUTPUT.glb")
		quit(1)
		return
	var doll := ProfileAvatarDoll.new()
	doll.skirt_avatar_mode = skirt_mode
	root.add_child(doll)
	doll.configure({"outfit": 0, "hair": 0, "palette": 0, "skin": 0})
	doll.set_process(false)
	if skirt_mode:
		_export_skirt_avatar(doll, output_path)
		doll.free()
		quit()
		return
	doll.rig.add_animation_player(doll.body_rig)
	var model: Node3D = doll.body_rig
	model.name = "Granddaughter"
	for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		var shader := part.material_override as ShaderMaterial
		if shader == null:
			continue
		var material := StandardMaterial3D.new()
		material.resource_name = str(part.name)
		var pigment: Variant = shader.get_shader_parameter("pigment")
		if pigment is Color:
			material.albedo_color = pigment
		material.vertex_color_use_as_albedo = shader.get_shader_parameter("use_vertex_color") == true
		if shader.get_shader_parameter("use_pigment_map") == true:
			material.albedo_texture = shader.get_shader_parameter("pigment_map")
		material.roughness = 1.0
		material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
		part.material_override = material
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_scene(model, state) != OK or doc.write_to_filesystem(state, output_path) != OK:
		push_error("Failed to export the smooth VolumeDoll profile model")
		quit(1)
		return
	print("EXPORTED SMOOTH PROFILE DOLL -> ", output_path)
	doll.free()
	quit()
