extends "res://modelos.gd"

const WEB_SURFACE = preload("res://shaders/vale-web.gdshader")
const WEB_PAVEMENT = preload("res://shaders/pavimento-web.gdshader")
const PATCH := 16.0
const NEW_MAP := Rect2(-56, -48, 112, 96)

var land_material: StandardMaterial3D
var stream_material: StandardMaterial3D
var leaf_material: StandardMaterial3D
var distant_trunk: CylinderMesh
var distant_crowns: Array[Mesh] = []
var crown_variants: Array[Mesh] = []
var riverside_paving: ShaderMaterial
var contact_surface: StandardMaterial3D
var web_view := OS.has_feature("web")
var web_materials := {}
var merge_forest_trunks := false
var authored_canopies: Array = []
var painted_water := false
var studio_landscape := false
var integrated_cais := false
var scenic_cais := false
var studio_terrain: ShaderMaterial
var studio_water: ShaderMaterial
var studio_leaves: StandardMaterial3D
var studio_crowns: Array[Mesh] = []
var studio_distant: Array[Mesh] = []

func river_x(z: float) -> float:
	return -10.3 + sin(z * 0.075 + 0.25) * 4.2 + sin(z * 0.16) * 0.96

func river_width(z: float) -> float:
	return 2.35 + cos(z * 0.12 - 0.43) * 0.47 + 0.23 * sin(z * 0.25)

func height_at(point: Vector2) -> float:
	var mountain := 4.1 * exp(-point.distance_squared_to(Vector2(30, -33)) / 245.0)
	mountain += 3.2 * exp(-point.distance_squared_to(Vector2(-40, -28)) / 190.0)
	mountain += 2.5 * exp(-point.distance_squared_to(Vector2(-36, 29)) / 224.0)
	mountain += 1.35 * exp(-point.distance_squared_to(Vector2(39, 20)) / 205.0)
	# Sculpt only two natural areas beyond the central building lots.
	if studio_landscape:
		mountain += 0.59 * exp(-point.distance_squared_to(Vector2(-15.2,8.5))/16.0)
		mountain += 0.47 * exp(-point.distance_squared_to(Vector2(-16.1,-4.0))/21.0)
	var variation := terrain_noise.get_noise_2d(point.x * 0.42 + 231, point.y * 0.42) * 0.69
	var distance := river_distance(point) - river_width(point.y)
	if integrated_cais:
		var side := 1.0 if point.x>river_x(point.y) else -1.0
		distance += shore_contour(point.y,side) * (1.-smoothstep(.23,1.24,absf(distance)))
	return lerpf(-0.92, 0.24 + variation + mountain, smoothstep(-0.38, 1.14, distance))

func land_color(point: Vector2) -> Color:
	var damp := river_distance(point) - river_width(point.y)
	var noise := terrain_noise.get_noise_2d(point.x * 0.46 + 172.0, point.y * 0.46)
	var detail := terrain_noise.get_noise_2d(point.x * 2.6, point.y * 2.6)
	var meadow := Color("#4f6244").lerp(Color("#92915c"), smoothstep(-0.58, 0.52, noise + detail * 0.29))
	var riverbank := Color("#5c5541").lerp(Color("#a29273"), clampf(0.56 + noise * 0.4 + detail * 0.28, 0, 1))
	var civic := exp(-point.distance_squared_to(Vector2(4, 0)) / 158.0)
	var worn_bank := exp(-point.distance_squared_to(Vector2(-2.9, 4.9)) / 13.0)
	meadow = meadow.lerp(Color("#9b8566"), worn_bank * (0.46 + 0.27 * detail))
	meadow = meadow.lerp(Color("#aa9470"), civic * 0.51)
	return riverbank.lerp(meadow, smoothstep(0.05, 1.63, damp + detail * 0.42))

func setup() -> void:
	artistic_square = true
	land_material = StandardMaterial3D.new()
	land_material.vertex_color_use_as_albedo = true
	land_material.roughness = 1.0
	texture_surface(land_material, EARTH, Vector3.ONE * 0.41)
	stream_material = land_material.duplicate() as StandardMaterial3D
	stream_material.roughness = 0.58
	texture_surface(stream_material, WATER, Vector3(0.24, 1, 0.135))
	leaf_material = StandardMaterial3D.new()
	leaf_material.albedo_texture = LEAF_CLUSTER
	leaf_material.vertex_color_use_as_albedo = true
	leaf_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	leaf_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	leaf_material.alpha_scissor_threshold = 0.37
	leaf_material.roughness = 0.98
	var oak := (load("res://architecture/praca/tronco-carvalho.glb") as PackedScene).instantiate()
	var trunk := oak.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	trunk_mesh = trunk.mesh
	trunk_material = trunk_mesh.surface_get_material(0).duplicate() as StandardMaterial3D
	trunk_material.albedo_color = Color("#9a8569")
	oak.free()
	distant_trunk = CylinderMesh.new()
	distant_trunk.bottom_radius = 0.105
	distant_trunk.top_radius = 0.032
	distant_trunk.height = 1.27
	distant_trunk.radial_segments = 5
	distant_trunk.rings = 0
	for species in 3:
		crown_variants.append(make_canopy(species, 9, 5))
		distant_crowns.append(make_canopy(species, 7, 2))

func enable_studio_landscape(integrated := false, scenic := false) -> void:
	studio_landscape = true
	integrated_cais = integrated
	scenic_cais = scenic
	var earth: Texture2D = load("res://materials/cais-solo.webp")
	studio_terrain = ShaderMaterial.new()
	studio_terrain.shader = load("res://shaders/cais-solo.gdshader")
	studio_terrain.set_shader_parameter("earth",earth)
	studio_terrain.set_shader_parameter("integrated",integrated)
	if integrated:
		studio_terrain.set_shader_parameter("paving",load("res://materials/bairro-pavimento.webp"))
	studio_water = ShaderMaterial.new()
	studio_water.shader = load("res://shaders/cais-rio.gdshader")
	studio_water.set_shader_parameter("earth",earth)
	studio_water.set_shader_parameter("integrated",integrated)
	studio_leaves = leaf_material.duplicate()
	studio_leaves.albedo_texture = load("res://materials/cais-copas.webp")
	studio_leaves.albedo_color = Color("#fff7dc")
	studio_leaves.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	studio_leaves.alpha_scissor_threshold = .35
	for species in 3:
		studio_crowns.append(studio_canopy(species,8))
		studio_distant.append(studio_canopy(species,4))


func studio_canopy(species: int, count: int) -> Mesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var colors: Array[Color] = [Color("#edf0d3"),Color("#d6e8c7"),Color("#cae1c9")]
	for i in count:
		var angle := i * 2.399 + species*.91
		var reach := .48 if i < count-1 else .05
		var at := Vector3(cos(angle)*reach,1.35+float(i%3)*.18+float(species==1)*.16,sin(angle)*reach)
		var across := Vector3(cos(angle),.034,sin(angle))
		var across_size := 2.45 if species!=1 else 2.14
		var tilt := .94 if i%2 == 0 else .67
		var upright := Vector3(-sin(angle)*tilt,sqrt(1.0-tilt*tilt),cos(angle)*tilt)
		var height := 2.24 if species==2 else 1.96
		for corner: Vector2 in [Vector2(0,0),Vector2(1,0),Vector2(0,1),Vector2(1,0),Vector2(1,1),Vector2(0,1)]:
			tool.set_color(colors[species].lerp(Color("#fef9d4"),float(i%4)*.14))
			tool.set_uv(Vector2((species+.018+corner.x*.964)/3.0,1.0-corner.y))
			tool.add_vertex(at + across*(corner.x-.5)*across_size + upright*(corner.y-.50)*height)
	tool.generate_normals()
	return tool.commit()


func make_canopy(species: int, limbs: int, cards: int) -> Mesh:
	var local := RandomNumberGenerator.new()
	local.seed = 630 + species * 164
	leaf_surface = SurfaceTool.new()
	leaf_surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hue := [Color("#aeb482"), Color("#91aa82"), Color("#c5b77c")][species] as Color
	for limb in limbs:
		var heading := limb * 2.399
		var radius := local.randf_range(0.28, 0.86) * (0.80 if species == 1 else 1.18 if species == 2 else 1.0)
		var lift := local.randf_range(0.78, 1.55) + (0.40 if species == 1 else -0.13 if species == 2 else 0.0)
		if limb >= limbs - 2:
			lift += 0.48
			radius *= 0.45
		var branch := Vector3(cos(heading) * radius, lift, sin(heading) * radius)
		for card in cards:
			var orbit := heading + card * 2.399
			var center := branch + Vector3(cos(orbit) * 0.31, local.randf_range(-0.19, 0.27), sin(orbit) * 0.31)
			var tint := hue.lerp(Color("#566d4e"), clampf((1.67 - center.y) * 0.47, 0, 0.53))
			add_leaf_card(center, orbit, local.randf_range(0.30, 1.31), local.randf_range(0.57, 1.10) * (1.25 if cards < 3 else 1.0), tint)
	var result := leaf_surface.commit()
	leaf_surface = null
	return result

func shore_contour(z: float, side: float) -> float:
	return (sin(z*.83+side*.73)*.16 + sin(z*2.6+side*1.6)*.092 + sin(z*.32)*.11)


func plaza_coverage(point: Vector2) -> float:
	if scenic_cais or point.x < -6.5 or point.x > 12.4 or point.y < -5.3 or point.y > 8.1:
		return 0.
	var square := ((point-Vector2(2.55,1.0))/Vector2(6.55,3.80)).length()
	var quay := ((point-Vector2(-2.75,4.59))/Vector2(3.30,1.26)).length()
	var apron := ((point-Vector2(7.30,4.80))/Vector2(2.82,1.32)).length()
	return 1.-smoothstep(.72,1.16,minf(square,minf(quay,apron)))


func studio_ground_color(point: Vector2) -> Color:
	var depth := river_distance(point)-river_width(point.y)
	var noise := terrain_noise.get_noise_2d(point.x*.27+3.,point.y*.27+80.)
	if not integrated_cais:
		return Color(1.-smoothstep(.02,1.72,depth+noise*.32),clampf(.55+noise*.90,0.,1.),0.)
	var side := 1.0 if point.x>river_x(point.y) else -1.0
	var damp := 1.-smoothstep(-.06,1.58,depth+shore_contour(point.y,side)+noise*.24)
	var paving := plaza_coverage(point)
	var civic := 0.0 if scenic_cais else .46*exp(-point.distance_squared_to(Vector2(3.8,2.5))/104.0)
	var gravel := damp * (.46 + .28 * sin(point.y*1.08+side))
	var meadow := clampf(.51+noise*1.12,0.,1.)
	return Color(damp,meadow,clampf(maxf(gravel,civic+paving*.31),0.,1.),paving)


func terrain_resolution(_key: Vector2i) -> int:
	return 24


func make_tile(key: Vector2i) -> Node3D:
	var tile := Node3D.new()
	tile.name = "Regiao_%d_%d" % [key.x, key.y]
	tile.position = Vector3(key.x * PATCH, 0, key.y * PATCH)
	add_child(tile)
	var offset := Vector2(tile.position.x, tile.position.z)
	var elevations := PackedVector3Array()
	var normals := PackedVector3Array()
	var colors := PackedColorArray()
	var triangles := PackedInt32Array()
	var resolution := terrain_resolution(key)
	var row := resolution + 1
	var step := PATCH / resolution
	for z in row:
		for x in row:
			var local := Vector2(x, z) * step
			var sample := offset + local
			elevations.append(Vector3(local.x, height_at(sample), local.y))
			if studio_landscape:
				colors.append(studio_ground_color(sample))
			else:
				colors.append(land_color(sample))
	for z in row:
		for x in row:
			var index := z * row + x
			var across := elevations[z * row + mini(x + 1, resolution)] - elevations[z * row + maxi(x - 1, 0)]
			var downhill := elevations[mini(z + 1, resolution) * row + x] - elevations[maxi(z - 1, 0) * row + x]
			normals.append(downhill.cross(across).normalized())
			if x < resolution and z < resolution:
				triangles.append_array(PackedInt32Array([index, index + 1, index + row, index + 1, index + row + 1, index + row]))
	var buffers := []
	buffers.resize(Mesh.ARRAY_MAX)
	buffers[Mesh.ARRAY_VERTEX] = elevations
	buffers[Mesh.ARRAY_NORMAL] = normals
	buffers[Mesh.ARRAY_COLOR] = colors
	buffers[Mesh.ARRAY_INDEX] = triangles
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, buffers)
	var terrain := mesh_instance(tile,mesh,studio_terrain if studio_landscape else land_material)
	terrain.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	terrain.set_meta("diagnostic_layer", 8)
	var batches := Node3D.new()
	batches.name = "Arquitetura"
	tile.add_child(batches)
	return tile

func make_watercourse() -> void:
	var water := SurfaceTool.new()
	water.begin(Mesh.PRIMITIVE_TRIANGLES)
	for row in 196:
		for column in 8:
			for cell: Vector2 in [Vector2(0,0), Vector2(1,0), Vector2(0,1), Vector2(1,0), Vector2(1,1), Vector2(0,1)]:
				var z := (row + cell.y) * 0.5 - 49.0
				var across := (column + cell.x) * 0.25 - 1.0
				var wide := river_width(z) + 0.65
				var p := Vector3(river_x(z) + across * wide, -0.25, z)
				var sand := smoothstep(0.28, 0.98, absf(across))
				var glint := terrain_noise.get_noise_2d(p.x * 1.6, p.z * 1.1)
				if studio_landscape:
					var offset := shore_contour(z,1.0 if across>0 else -1.0)/wide if integrated_cais else 0.
					var shore := smoothstep(.32,.97,absf(across)+glint*.11+offset)
					water.set_color(Color(shore,.51+glint*.37+.17*sin(z*.87+across),.5+.48*sin(z*1.20)))
				elif painted_water:
					var shallows := smoothstep(.37, .98, absf(across) + glint * .13)
					var current := sin(z * 1.65 + across * 4.3) * .055 + glint * .11
					var blue := Color("#224c58").lerp(Color("#3f878f"), clampf(.48 + current, .1, .79))
					water.set_color(blue.lerp(Color("#91ac88"), shallows * .82))
				else:
					water.set_color(Color("#264c58").lerp(Color("#88a691"), clampf(sand * 0.8 + glint * 0.18, 0, 1)))
				water.add_vertex(p)
	water.index()
	water.generate_normals()
	var river := mesh_instance(self,water.commit(),studio_water if studio_landscape else stream_material)
	river.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	river.set_meta("diagnostic_layer", 32)

func scatter_woods(tile: Node3D, key: Vector2i, occupied: Array[Rect2]) -> int:
	var local := RandomNumberGenerator.new()
	local.seed = hash(Vector2i(key.x + 842, key.y + 931))
	var bases: Array = [[], [], []]
	var offset := Vector2(tile.position.x, tile.position.z)
	for attempt in 83:
		var at := Vector2(local.randf_range(0.10, PATCH - 0.10), local.randf_range(0.10, PATCH - 0.10))
		var p := at + offset
		if river_distance(p) - river_width(p.y) < 0.84:
			continue
		var blocked := false
		for cleared in occupied:
			if cleared.has_point(p):
				blocked = true
				break
		if blocked:
			continue
		var crowd := terrain_noise.get_noise_2d(p.x * 0.38 + 51, p.y * 0.38)
		if crowd < -0.29 or local.randf() > smoothstep(-0.38, 0.42, crowd) * 0.78:
			continue
		var height := local.randf_range(0.75, 1.56)
		var wide := local.randf_range(0.78, 1.13)
		var pose := Basis(Vector3.UP, local.randf_range(0, TAU)).scaled(Vector3(wide, height, wide) * local.randf_range(0.8, 1.3))
		var ground_at := Vector3(at.x, height_at(p), at.y)
		bases[attempt % 3].append(Transform3D(pose, ground_at))
	tile.set_meta("wood_poses", bases)
	var count := 0
	for trees: Array in bases:
		count += trees.size()
	return count

func build_woods(tile: Node3D, detailed: bool) -> void:
	var old := tile.get_node_or_null("Bosque")
	if old:
		tile.remove_child(old)
		old.queue_free()
	var forest := Node3D.new()
	forest.name = "Bosque"
	tile.add_child(forest)
	var bases: Array = tile.get_meta("wood_poses")
	if not studio_landscape and not authored_canopies.is_empty():
		for species in bases.size():
			if not bases[species].is_empty():
				batch(forest, authored_canopies[species % authored_canopies.size()][0 if detailed else 1], null, bases[species], true)
		tile.set_meta("detailed_forest", detailed)
		return
	var bounds := trunk_mesh.get_aabb()
	var branch_scale := 1.33 / bounds.size.y
	var merged_trunks: Array = []
	for species in 3:
		var trees: Array = bases[species]
		if trees.is_empty():
			continue
		var trunks: Array = []
		for tree_pose: Transform3D in trees:
			var basis := Basis.from_scale(Vector3.ONE * branch_scale) if detailed else Basis.IDENTITY
			var y := -bounds.position.y * branch_scale if detailed else 0.63
			trunks.append(tree_pose * Transform3D(basis, Vector3.UP * y))
		if studio_landscape:
			batch(forest,studio_crowns[species] if detailed else studio_distant[species],studio_leaves,trees,true)
		else:
			batch(forest, crown_variants[species] if detailed else distant_crowns[species], leaf_material, trees, true)
		if merge_forest_trunks:
			merged_trunks.append_array(trunks)
		else:
			draw_trunks(forest, trunks, detailed)
	if not merged_trunks.is_empty():
		draw_trunks(forest, merged_trunks, detailed)
	tile.set_meta("detailed_forest", detailed)

func draw_trunks(forest: Node3D, trunks: Array, detailed: bool) -> void:
	var stems := batch(forest, trunk_mesh if detailed else distant_trunk,
		trunk_material if detailed else material("#69503d"), trunks)
	if not detailed:
		stems.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func batch(parent: Node3D, geometry: Mesh, shader: Material, poses: Array, shade := false) -> MultiMeshInstance3D:
	var instances := MultiMesh.new()
	instances.transform_format = MultiMesh.TRANSFORM_3D
	instances.use_colors = shade
	instances.mesh = geometry
	instances.instance_count = poses.size()
	for index in poses.size():
		instances.set_instance_transform(index, poses[index])
		if shade:
			var green := 0.80 + fposmod(float(index) * 0.618, 0.2)
			instances.set_instance_color(index, Color(green, minf(1.0, green + 0.03), green * 0.92))
	var draw := MultiMeshInstance3D.new()
	draw.multimesh = instances
	draw.material_override = presentation_material(shader)
	parent.add_child(draw)
	return draw

func plaza_large(point: Vector2, factor: float) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	root.position = ground(point)
	root.set_meta("paving_radius", factor)
	build_plaza_surface(root)
	register_piece(root, "Largo de pedra", Vector2(5.0, 4.7) * factor, 0.16, "yard")
	return root

func path(points: PackedVector2Array, ghost := false) -> MeshInstance3D:
	var stone := super.path(points, ghost)
	if not ghost and not points.is_empty() and points[floori(points.size() * 0.5)].distance_to(Vector2(-3.3, 4.0)) < 7.2:
		if riverside_paving == null:
			riverside_paving = paving_material(0.82)
			riverside_paving.set_shader_parameter("stone_tint", Vector3(1.14, 1.06, 0.87))
		stone.material_override = riverside_paving
	return stone
func forest_contact(tile: Node3D) -> void:
	if not OS.has_feature("web") or merge_forest_trunks:
		return
	var contacts: Array[Vector3] = []
	for species: Array in tile.get_meta("wood_poses"):
		for pose: Transform3D in species:
			var center := pose.origin + tile.position
			contacts.append(Vector3(center.x, pose.basis.x.length() * 0.95, center.z))
	draw_contacts(tile, tile.position, contacts, 0.24)

func draw_contacts(parent: Node3D, origin: Vector3, contacts: Array[Vector3], opacity: float) -> void:
	if contacts.is_empty() or not OS.has_feature("web"):
		return
	if contact_surface == null:
		contact_surface = StandardMaterial3D.new()
		contact_surface.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		contact_surface.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		contact_surface.vertex_color_use_as_albedo = true
		contact_surface.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mesh := SurfaceTool.new()
	mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
	const SIDES := 9
	for contact in contacts:
		var radius := contact.y
		var middle := Vector2(contact.x + radius * 0.31, contact.z + radius * 0.40)
		for side in SIDES:
			var a := side * TAU / SIDES
			var b := (side + 1) * TAU / SIDES
			var edge_a := middle + Vector2(cos(a) * 1.14, sin(a)) * radius
			var edge_b := middle + Vector2(cos(b) * 1.14, sin(b)) * radius
			for point: Vector2 in [middle, edge_a, edge_b]:
				mesh.set_color(Color(0.18, 0.20, 0.14, opacity if point == middle else 0.0))
				mesh.add_vertex(ground(point) - origin + Vector3.UP * 0.055)
	var shadow := mesh_instance(parent, mesh.commit(), contact_surface)
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	shadow.set_meta("diagnostic_layer", 16)
func presentation_material(source: Material) -> Material:
	if not web_view or source is not StandardMaterial3D:
		return source
	if web_materials.has(source):
		return web_materials[source]
	var base := source as StandardMaterial3D
	if base.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA:
		return base
	if base.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED:
		var leaves := base.duplicate() as StandardMaterial3D
		leaves.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		web_materials[source] = leaves
		return leaves
	var simplified := ShaderMaterial.new()
	simplified.shader = WEB_SURFACE
	simplified.set_shader_parameter("tint", base.albedo_color)
	simplified.set_shader_parameter("use_vertex_color", base.vertex_color_use_as_albedo)
	simplified.set_shader_parameter("ground_mapping", base.uv1_triplanar)
	simplified.set_shader_parameter("texture_scale", Vector2(base.uv1_scale.x, base.uv1_scale.z if base.uv1_triplanar else base.uv1_scale.y))
	if base.albedo_texture:
		simplified.set_shader_parameter("use_texture", true)
		simplified.set_shader_parameter("surface_texture", base.albedo_texture)
	web_materials[source] = simplified
	return simplified

func mesh_instance(parent: Node3D, mesh: Mesh, mat: Material, at := Vector3.ZERO, angle := 0.0) -> MeshInstance3D:
	return super.mesh_instance(parent, mesh, presentation_material(mat), at, angle)

func prepare_building_mesh(mesh: Mesh) -> Mesh:
	if not web_view or mesh is not ArrayMesh:
		return mesh
	var prepared := mesh.duplicate() as ArrayMesh
	for surface in prepared.get_surface_count():
		prepared.surface_set_material(surface, presentation_material(mesh.surface_get_material(surface)))
	return prepared

func paving_material(texture_scale: float) -> ShaderMaterial:
	if not web_view:
		return super.paving_material(texture_scale)
	var surface := ShaderMaterial.new()
	surface.shader = WEB_PAVEMENT
	surface.set_shader_parameter("cobbles",load("res://materials/bairro-pavimento.webp") if integrated_cais else COBBLE)
	surface.set_shader_parameter("earth",load("res://materials/cais-solo.webp") if integrated_cais else EARTH)
	surface.set_shader_parameter("integrated",integrated_cais)
	surface.set_shader_parameter("stone_scale", texture_scale)
	return surface