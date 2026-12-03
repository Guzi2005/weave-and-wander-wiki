extends SceneTree
## Run against the game project with --script ABSOLUTE_SCRIPT -- ABSOLUTE_OUTPUT.glb.
## Use a rendering driver so procedural sweater textures can be read back.

const Doll = preload("res://scripts/characters/granddaughter_doll.gd")


func _initialize() -> void:
	export_doll.call_deferred()


func export_doll() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1 or not args[0].is_absolute_path():
		push_error("Expected the absolute destination GLB path")
		quit(1)
		return
	var doll := Doll.new()
	root.add_child(doll)
	doll.configure({})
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
		material.albedo_color = shader.get_shader_parameter("pigment")
		material.vertex_color_use_as_albedo = shader.get_shader_parameter("use_vertex_color") == true
		if shader.get_shader_parameter("use_pigment_map") == true:
			material.albedo_texture = shader.get_shader_parameter("pigment_map")
		material.roughness = 1.0
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
		part.material_override = material
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_scene(model, state) != OK or doc.write_to_filesystem(state, args[0]) != OK:
		push_error("Failed to export the granddaughter model")
		quit(1)
		return
	quit()
