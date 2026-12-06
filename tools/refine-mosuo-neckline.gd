extends SceneTree
## Rebuild a joined Mandarin standing collar and flat bound diagonal opening
## on the current exported blouse. Run under the sibling game's resource root:
## --script THIS_FILE -- SOURCE_DIRECTORY OUTPUT_DIRECTORY

var blouse: Array
var collar: Array
var body_faces: Array[Vector3]=[]
var neck_indices: Array[int]=[]
var cloth_faces := PackedVector3Array()
var profile := PackedVector2Array([
	Vector2(.003,1.944),Vector2(-.038,1.908),
	Vector2(-.151,1.854),Vector2(-.202,1.782),Vector2(-.229,1.50),Vector2(-.245,1.275)
])

func _initialize() -> void: run.call_deferred()

func arrays() -> Array:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=PackedVector3Array()
	a[Mesh.ARRAY_INDEX]=PackedInt32Array()
	a[Mesh.ARRAY_TEX_UV]=PackedVector2Array()
	a[Mesh.ARRAY_BONES]=PackedInt32Array()
	a[Mesh.ARRAY_WEIGHTS]=PackedFloat32Array()
	return a

func add(a: Array,p: Vector3,uv: Vector2,source: Array,source_index: int) -> void:
	a[Mesh.ARRAY_VERTEX].append(p)
	a[Mesh.ARRAY_TEX_UV].append(uv)
	for i in 4:
		a[Mesh.ARRAY_BONES].append(source[Mesh.ARRAY_BONES][source_index*4+i])
		a[Mesh.ARRAY_WEIGHTS].append(source[Mesh.ARRAY_WEIGHTS][source_index*4+i])

func grid(a: Array,rows: int,cols: int) -> void:
	for i in rows:
		for j in cols:
			var k := i*(cols+1)+j
			a[Mesh.ARRAY_INDEX].append_array(PackedInt32Array([k,k+1,k+cols+2,k,k+cols+2,k+cols+1]))

func finish(a: Array) -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.create_from_arrays(a)
	surface.generate_normals()
	return surface.commit()

func collar_point(t: float,u: float) -> Vector3:
	var vertex: PackedVector3Array=blouse[Mesh.ARRAY_VERTEX]
	var j := clampi(roundi(u*96),0,96)
	var base := vertex[neck_indices[j]]
	var gap := .028*t
	var angle := gap+u*(TAU-2*gap)
	var front_dist := minf(angle, TAU - angle)
	var c_front := maxf(0.0, cos(angle))
	var c_side := sin(angle) * sin(angle)
	var corner_span := 0.58
	var u_corner := clampf((front_dist - gap) / maxf(0.01, corner_span - gap), 0.0, 1.0)
	var corner_round := sqrt(maxf(0.0, 1.0 - (1.0 - u_corner) * (1.0 - u_corner)))
	var local_h := 0.062 * (1.0 - 0.24 * c_front * c_front + 0.10 * c_side) * (0.14 + 0.86 * corner_round)
	var flare := 0.004 * c_side
	var top := Vector3((.110 + flare)*sin(angle), 1.935 + local_h, (.103 + flare*0.6)*cos(angle)+.009)
	# Same actual vertices at the sewn base. The collar curves into a Yuanbao arc at front.
	var blend := t*t*(3-2*t)
	return fit_body(Vector3(lerpf(base.x,top.x,blend),lerpf(base.y,top.y,t),lerpf(base.z,top.z,blend))) if t>0 else base

func fit_body(p: Vector3) -> Vector3:
	var origin := Vector3(0,p.y,0)
	var direction := Vector3(p.x,0,p.z).normalized()
	var distance := Vector2(p.x,p.z).length()
	for i in range(0,body_faces.size(),3):
		var hit=Geometry3D.ray_intersects_triangle(origin,direction,body_faces[i],body_faces[i+1],body_faces[i+2])
		if hit!=null: distance=maxf(distance,origin.distance_to(hit)+.0035)
	return origin+direction*distance

func front(x: float,y: float) -> Vector3:
	if y>=1.935:
		var t := clampf((y-1.935)/.052,0,1)
		var p := collar_point(t,0)
		p.x=x
		return p
	var z := -INF
	for i in range(0,cloth_faces.size(),3):
		var a := cloth_faces[i]
		var b := cloth_faces[i+1]
		var c := cloth_faces[i+2]
		var det := (b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
		if absf(det)<.000000001: continue
		var w := ((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/det
		var u := ((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/det
		var v := 1-w-u
		if minf(w,minf(u,v))>=-.00001: z=maxf(z,w*a.z+u*b.z+v*c.z)
	assert(is_finite(z),"Opening must stay within the blouse surface")
	return Vector3(x,y,z)

func binding(width: float,shift: float,raise: float) -> ArrayMesh:
	var a := arrays()
	var path := Curve2D.new()
	for i in profile.size():
		var tangent := (profile[mini(i+1,profile.size()-1)]-profile[maxi(0,i-1)])*.14
		path.add_point(profile[i],-tangent,tangent)
	var samples := 160
	for i in samples+1:
		var distance := path.get_baked_length()*i/samples
		var p := path.sample_baked(distance)
		var tangent := (path.sample_baked(minf(distance+.001,path.get_baked_length()))-path.sample_baked(maxf(0,distance-.001))).normalized()
		var across := Vector2(-tangent.y,tangent.x)
		for j in 4:
			var f := [-.5,-.40,.40,.5][j] as float
			var q := p+across*(shift+f*width)
			var point := front(q.x,q.y)
			point.z+=raise+(.0005 if j in [1,2] else 0.0)
			var source_index := nearest_source(point)
			add(a,point,Vector2(j/3.0,i/float(samples)),blouse,source_index)
	grid(a,samples,3)
	return finish(a)

func nearest_source(p: Vector3) -> int:
	var vertices: PackedVector3Array=blouse[Mesh.ARRAY_VERTEX]
	var nearest := 0
	var distance := INF
	for i in 3589:
		var d := vertices[i].distance_squared_to(p)
		if d<distance:
			distance=d
			nearest=i
	return nearest

func refine(model: Node) -> void:
	var parts := {}
	for part in model.find_children("*","MeshInstance3D",true,false): parts[str(part.name)]=part
	# The component uses the same mannequin clearance as the ensemble.
	if parts.has("Neck"): body_faces.clear()
	for name in ["Neck","MannequinTorso"]:
		if not parts.has(name): continue
		var faces: PackedVector3Array=parts[name].mesh.get_faces()
		for i in range(0,faces.size(),3):
			if maxf(faces[i].y,maxf(faces[i+1].y,faces[i+2].y))<1.85: continue
			body_faces.append_array([faces[i],faces[i+1],faces[i+2]])
	blouse=parts.MosuoBlouse.mesh.surface_get_arrays(0)
	assert(blouse[Mesh.ARRAY_VERTEX].size()==7879,"Expected the current Mosuo blouse")
	# Shape the upper shoulder cloth into the neck opening before sewing the
	# collar on. A broad, unaltered opening would produce a flared collar.
	var vertices: PackedVector3Array=blouse[Mesh.ARRAY_VERTEX]
	for k in 3589:
		var p := vertices[k]
		if p.y<1.877: continue
		var blend := smoothstep(1.877,1.935,p.y)
		var angle := atan2(p.x/.119,(p.z-.008)/.108)
		p.x=lerpf(p.x,.119*sin(angle),blend)
		p.z=lerpf(p.z,.108*cos(angle)+.008,blend)
		vertices[k]=fit_body(p)
	blouse[Mesh.ARRAY_VERTEX]=vertices
	parts.MosuoBlouse.mesh=finish(blouse)
	cloth_faces=parts.MosuoBlouse.mesh.get_faces().slice(0,36*96*6)
	# Native exports can reorder vertices. Recover the boundary geometrically.
	neck_indices.clear()
	for i in 3589:
		if absf(vertices[i].y-1.935)<.00001 and not neck_indices.any(func(k): return vertices[k].distance_to(vertices[i])<.000001):
			neck_indices.append(i)
	neck_indices.sort_custom(func(a,b): return fposmod(atan2(vertices[a].x,vertices[a].z-.008),TAU)<fposmod(atan2(vertices[b].x,vertices[b].z-.008),TAU))
	assert(neck_indices.size()==96)
	neck_indices.append(neck_indices[0])
	collar=arrays()
	for row in 9:
		for j in 97:
			add(collar,collar_point(row/8.0,j/96.0),Vector2(j/96.0,row/8.0),blouse,neck_indices[j])
	grid(collar,8,96)
	parts.MosuoStandingCollar.mesh=finish(collar)
	# The upper ivory binding is a flat ribbon following the curved Yuanbao collar rim.
	var edge := arrays()
	for row in 2:
		for j in 97:
			var p := collar_point(1-row*.065,j/96.0)
			p+=Vector3(p.x,0,p.z-.009).normalized()*.0010
			add(edge,p,Vector2(j/96.0,row),blouse,neck_indices[j])
	grid(edge,1,96)
	parts.MosuoCollarIvoryEdge2.mesh=finish(edge)
	parts.MosuoOverlappingLapelIvory.mesh=binding(.010,0,.0010)
	parts.MosuoOverlappingLapelRed.mesh=binding(.0023,-.0043,.0017)
	# Small curved return right at the throat meeting point (no vertical priest-collar bar).
	var original_profile := profile
	profile=PackedVector2Array([Vector2(-.003,1.943),Vector2(-.007,1.936)])
	parts.MosuoCollarReturn.mesh=binding(.0025,0,.0011)
	profile=original_profile
	for name in ["MosuoStandingCollar","MosuoCollarIvoryEdge2","MosuoOverlappingLapelIvory","MosuoOverlappingLapelRed","MosuoCollarReturn"]:
		parts[name].set_meta("source_geometry","Yuanbao curved collar sewn to blouse / flat diagonal binding v2")
	var lower: PackedVector3Array=collar[Mesh.ARRAY_VERTEX]
	for j in 97: assert(lower[j].distance_to(blouse[Mesh.ARRAY_VERTEX][neck_indices[j]])<.000001)

func run() -> void:
	var args := OS.get_cmdline_user_args()
	assert(args.size()==2,"Expected source and output directories")
	DirAccess.make_dir_recursive_absolute(args[1])
	for name in ["mosuo_ensemble","mosuo_top_001"]:
		var source := load(args[0].path_join(name+".tscn")) as PackedScene
		assert(source!=null)
		var model := source.instantiate()
		root.add_child(model)
		refine(model)
		var packed := PackedScene.new()
		assert(packed.pack(model)==OK)
		assert(ResourceSaver.save(packed,args[1].path_join(name+".tscn"))==OK)
		# Keep the source GLB's material extensions and textures when replacing
		# geometry. A separate JSON patch step transfers these mesh arrays.
		var gltf := GLTFDocument.new()
		var state := GLTFState.new()
		assert(gltf.append_from_scene(model,state)==OK)
		assert(gltf.write_to_filesystem(state,args[1].path_join(name+"-geometry.glb"))==OK)
		model.free()
		print("MOSUO_NECKLINE_PASS ",name," joined collar / flat lapel")
	quit()
