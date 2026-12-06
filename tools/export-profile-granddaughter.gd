extends SceneTree
## Run against the game project with --script ABSOLUTE_SCRIPT -- ABSOLUTE_OUTPUT.glb.
## Exports the smooth VolumeDoll mannequin (matching skirt-avatar.glb) with full 22-bone rig,
## idle/walk/sewing animations, smooth PreviewThigh legs, and HeadwearSlot anchor.

class ProfileAvatarDoll extends "res://scripts/volume_doll.gd":
	func _build_volume_body() -> void:
		super._build_volume_body()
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


func export_doll() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1 or not args[0].is_absolute_path():
		push_error("Expected the absolute destination GLB path")
		quit(1)
		return
	var doll := ProfileAvatarDoll.new()
	root.add_child(doll)
	doll.configure({"outfit": 0, "hair": 0, "palette": 0, "skin": 0})
	doll.set_process(false)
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
	if doc.append_from_scene(model, state) != OK or doc.write_to_filesystem(state, args[0]) != OK:
		push_error("Failed to export the smooth VolumeDoll profile model")
		quit(1)
		return
	print("EXPORTED SMOOTH PROFILE DOLL -> ", args[0])
	doll.free()
	quit()
