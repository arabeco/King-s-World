extends Node3D

const FORGE_PATH := "res://architecture/forja.glb"
const TAVERN_PATH := "res://architecture/taverna.glb"
const COTTAGE_PATH := "res://architecture/cabana.glb"
const LEAF_CLUSTER = preload("res://materials/remanso-folhagem.png")
const COBBLE = preload("res://materials/remanso-pedra-diff.jpg")
const COBBLE_NORMAL = preload("res://materials/remanso-pedra-nor_gl.jpg")
const TIMBER_HOUSE_PATH := "res://architecture/casa-enxaimel.glb"
const TIMBER_HOUSE_FAR_PATH := "res://architecture/casa-enxaimel-distante.glb"
const TIMBER_SCALE := 1.48
const TIMBER_HEIGHT := 2.80
const WOOD = preload("res://materials/remanso-wood-diff.jpg")
const WOOD_NORMAL = preload("res://materials/remanso-wood-nor_gl.jpg")
const PLASTER = preload("res://materials/remanso-plaster-diff.jpg")
const SLATE = preload("res://materials/remanso-slate-diff.jpg")
const SLATE_NORMAL = preload("res://materials/remanso-slate-nor_gl.jpg")
const EARTH = preload("res://materials/remanso-ground-diff.jpg")
const PAVEMENT_SHADER = preload("res://shaders/pavimento.gdshader")
const PLAZA_PAVEMENT = preload("res://shaders/pavimento-praca.gdshader")
const CONTACT_SHADER = preload("res://shaders/contato.gdshader")
const STONE = preload("res://materials/stone.png")
const WATER = preload("res://materials/water.png")

const WOOD_SHADES := ["#583f31", "#66503e", "#946448", "#714b36", "#7c563e", "#69503d", "#463528", "#785641"]
const CLAY_SHADES := ["#3d5c6e", "#4e7184", "#618191", "#884b3e", "#a75c46", "#bf7253", "#4e654f", "#657959", "#7a8963", "#8a593b", "#a77349", "#ba8758", "#715368", "#896378", "#9e778b"]
const STONE_SHADES := ["#a79479", "#b5a68c", "#c1af91", "#d0bea0", "#aa9b83", "#a59984", "#938773", "#8e8172", "#ddc39e", "#e6ceaa", "#d6bc93", "#d7bc9a", "#e0cba5", "#756e56", "#958671", "#817867", "#ac9d87", "#b0a08b", "#a99b86", "#b4a58e", "#a89a82", "#b2a084", "#a39882", "#91836f", "#d0bea0"]

const CANOPY_PALETTES := [
	["#3b593c", "#54724a", "#708756"],
	["#38583e", "#52764f", "#789058"],
	["#525739", "#74804d", "#8d8b56"],
]

var materials := {}
var timber_material: StandardMaterial3D
var timber_near: Node3D
var timber_far: Node3D
var leaf_surface: SurfaceTool
var artistic_square := false
var trunk_mesh: Mesh
var trunk_material: StandardMaterial3D
var blue_house_lods: Array[MeshInstance3D] = []
var porch_trim: Node3D
var cobble_material: ShaderMaterial
var contact_material: ShaderMaterial
var trees_near: Node3D
var trees_far: Node3D
var road_material: ShaderMaterial
var preview_material: StandardMaterial3D
var rng := RandomNumberGenerator.new()
var terrain_noise := FastNoiseLite.new()

func _init() -> void:
	rng.seed = 86051
	terrain_noise.seed = 841
	terrain_noise.frequency = 0.20

func material(hex: String) -> StandardMaterial3D:
	if not materials.has(hex):
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(hex)
		mat.roughness = 0.93
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		if hex in WOOD_SHADES:
			texture_surface(mat, WOOD, Vector3(2.15, 1.18, 2.15))
			apply_relief(mat, WOOD_NORMAL, 0.38)
		elif hex in CLAY_SHADES or hex in ["#31594b", "#467c66", "#65937a"]:
			texture_surface(mat, SLATE, Vector3.ONE * 0.94)
			apply_relief(mat, SLATE_NORMAL, 0.54)
		elif hex in ["#ddc39e", "#e6ceaa", "#d6bc93", "#eadbc7", "#e0cba5"]:
			texture_surface(mat, PLASTER, Vector3.ONE * 1.72)
		elif hex in STONE_SHADES:
			texture_surface(mat, STONE, Vector3.ONE * 1.3)
		if hex in ["#dfa65b", "#e5a758"]:
			mat.emission_enabled = true
			mat.emission = Color("#f1a14d")
			mat.emission_energy_multiplier = 0.21
		materials[hex] = mat
	return materials[hex]

func texture_surface(mat: StandardMaterial3D, texture: Texture2D, density: Vector3) -> void:
	mat.albedo_texture = texture
	mat.uv1_scale = density
	mat.uv1_triplanar = true
	mat.uv1_triplanar_sharpness = 7.0
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC

func apply_relief(mat: StandardMaterial3D, normal: Texture2D, depth: float) -> void:
	mat.normal_enabled = true
	mat.normal_texture = normal
	mat.normal_scale = depth

func mesh_instance(parent: Node3D, mesh: Mesh, mat: Material, at := Vector3.ZERO, angle := 0.0) -> MeshInstance3D:
	var piece := MeshInstance3D.new()
	piece.mesh = mesh
	piece.material_override = mat
	piece.position = at
	piece.rotation.y = angle
	parent.add_child(piece)
	return piece

func box(parent: Node3D, at: Vector3, size: Vector3, color: String, angle := 0.0) -> MeshInstance3D:
	var form := BoxMesh.new()
	form.size = size
	return mesh_instance(parent, form, material(color), at, angle)

func cylinder(parent: Node3D, at: Vector3, radius: float, tall: float, color: String, sides := 14, top := -1.0) -> MeshInstance3D:
	var form := CylinderMesh.new()
	form.bottom_radius = radius
	form.top_radius = radius if top < 0 else top
	form.height = tall
	form.radial_segments = sides
	form.rings = 0
	return mesh_instance(parent, form, material(color), at)

func oval(parent: Node3D, at: Vector3, size: Vector3, color: String) -> void:
	var form := SphereMesh.new()
	form.radius = 0.5
	form.height = 1
	form.radial_segments = 9
	form.rings = 5
	mesh_instance(parent, form, material(color), at, rng.randf_range(-PI, PI)).scale = size

func fuse(parent: Node3D) -> void:
	var batches := {}
	for child in parent.get_children():
		if child is not MeshInstance3D:
			continue
		var mat: Material = child.material_override
		if not batches.has(mat):
			batches[mat] = SurfaceTool.new()
			batches[mat].begin(Mesh.PRIMITIVE_TRIANGLES)
		batches[mat].append_from(child.mesh, 0, child.transform)
		parent.remove_child(child)
		child.queue_free()
	var combined := ArrayMesh.new()
	for mat in batches:
		batches[mat].set_material(mat)
		batches[mat].commit(combined)
	if combined.get_surface_count() > 0:
		mesh_instance(parent, combined, null)

func river_x(z: float) -> float:
	return -7.95 + 0.87 * sin(z * 0.36) + 0.32 * sin(z * 0.83)

func river_distance(point: Vector2) -> float:
	return absf(point.x - river_x(point.y))

func river_width(z: float) -> float:
	return 1.53 + 0.22 * cos(z * 0.41)

func height_at(point: Vector2) -> float:
	var edge := river_distance(point) - river_width(point.y)
	var upland := 0.17 + 0.77 * exp(-point.distance_squared_to(Vector2(5.7, -5.6)) * 0.095)
	upland += 0.39 * exp(-point.distance_squared_to(Vector2(-3.4, -4.4)) * 0.39)
	upland += 0.31 * terrain_noise.get_noise_2d(point.x, point.y)
	return lerpf(-0.81, upland, smoothstep(-0.3, 0.79, edge))

func ground(point: Vector2) -> Vector3:
	return Vector3(point.x, height_at(point), point.y)

func flat_mesh(vertices: Array[Vector3], indices: Array[int]) -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for index in indices:
		tool.add_vertex(vertices[index])
	tool.generate_normals()
	return tool.commit()

func land_color(point: Vector2) -> Color:
	var edge := river_distance(point) - river_width(point.y)
	var noise := terrain_noise.get_noise_2d(point.x, point.y)
	var dapple := terrain_noise.get_noise_2d(point.x * 5.0 + 19.0, point.y * 5.0)
	var grass := Color("#4e624b").lerp(Color("#929066"), clampf(0.52 + noise * 0.65, 0, 1))
	var bank := Color("#655745").lerp(Color("#9c936c"), 0.46 + noise * 0.43 + dapple * 0.28)
	var village := exp(-point.distance_squared_to(Vector2(0.05, -0.05)) * 0.053)
	if artistic_square:
		var open_meadow := smoothstep(-0.31, 0.29, noise + dapple * 0.17)
		grass = Color("#465838").lerp(Color("#818254"), open_meadow)
		bank = Color("#554835").lerp(Color("#9d8a69"), clampf(0.62 + noise * 0.51 + dapple * 0.23, 0, 1))
	var wear := Color("#948060") if artistic_square else Color("#ac9780")
	var worn := grass.lerp(wear, village * (0.52 + noise * 0.29 + dapple * 0.13))
	return bank.lerp(worn, smoothstep(0.03, 1.23, edge + noise * 0.44 + dapple * 0.21))

func make_landscape() -> void:
	leaf_surface = SurfaceTool.new()
	leaf_surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	if artistic_square:
		var tree_asset := (load("res://architecture/praca/tronco-carvalho.glb") as PackedScene).instantiate()
		var trunk := tree_asset.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
		trunk_mesh = trunk.mesh
		trunk_material = trunk_mesh.surface_get_material(0).duplicate() as StandardMaterial3D
		trunk_material.albedo_color = Color("#a68a68")
		tree_asset.free()
	var terrain := SurfaceTool.new()
	terrain.begin(Mesh.PRIMITIVE_TRIANGLES)
	for z in 128:
		for x in 160:
			var origin := Vector2(-20 + x * 0.25, -16 + z * 0.25)
			for offset in [Vector2.ZERO, Vector2(0.25, 0), Vector2(0, 0.25), Vector2(0.25, 0), Vector2(0.25, 0.25), Vector2(0, 0.25)]:
				var point: Vector2 = origin + offset
				terrain.set_color(land_color(point))
				terrain.add_vertex(ground(point))
	terrain.index()
	terrain.generate_normals()
	var ground_material := StandardMaterial3D.new()
	ground_material.vertex_color_use_as_albedo = true
	ground_material.roughness = 1
	texture_surface(ground_material, EARTH, Vector3.ONE * 0.64)
	mesh_instance(self, terrain.commit(), ground_material)

	var water := SurfaceTool.new()
	water.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 128:
		var z := -16 + i * 0.25
		var next := z + 0.25
		for column in 6:
			var left := float(column) / 3.0 - 1.0
			var right := float(column + 1) / 3.0 - 1.0
			var a := water_vertex(z, left)
			var b := water_vertex(z, right)
			var c := water_vertex(next, left)
			var d := water_vertex(next, right)
			for vertex: Vector3 in [a, b, c, b, d, c]:
				var flow := terrain_noise.get_noise_2d(vertex.x * 0.7, vertex.z * 1.2)
				var bank := smoothstep(0.28, 0.95, absf(vertex.x - river_x(vertex.z)) / river_width(vertex.z))
				water.set_color(Color("#24515a").lerp(Color("#87a68a"), bank * 0.86 + flow * 0.13))
				water.add_vertex(vertex)
	water.generate_normals()
	var water_mat := ground_material.duplicate() as StandardMaterial3D
	water_mat.roughness = 0.55
	texture_surface(water_mat, WATER, Vector3(0.27, 1, 0.19))
	mesh_instance(self, water.commit(), water_mat).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var ripples := Node3D.new()
	add_child(ripples)
	for i in 24:
		var z := rng.randf_range(-9.8, 9.8)
		var x := river_x(z) + rng.randf_range(-1.24, 1.24)
		var length := rng.randf_range(0.13, 0.52)
		box(ripples, Vector3(x, -0.274, z), Vector3(length, 0.004, rng.randf_range(0.012, 0.034)), ["#568985", "#527b78", "#668f84"][i % 3], rng.randf_range(-0.24, 0.24))
	fuse(ripples)

	trees_near = Node3D.new()
	trees_far = Node3D.new()
	add_child(trees_near)
	add_child(trees_far)
	var greenery := Node3D.new()
	add_child(greenery)
	plant_hedge(greenery, Vector2(-4.6, -4.15), 13)
	plant_hedge(greenery, Vector2(-2.3, -4.65), 14)
	plant_hedge(greenery, Vector2(-4.38, -2.45), 8)
	for i in 116:
		var p := Vector2(rng.randf_range(-12.7, 12.7), rng.randf_range(-9.7, 9.7))
		if river_distance(p) < river_width(p.y) + 0.20:
			continue
		if absf(p.y) > 5.8 or p.x > 8.7 or (p.x < -10.45 and absf(p.y) > 1.3):
			if terrain_noise.get_noise_2d(p.x, p.y) > -0.40:
				tree(p, rng.randf_range(0.58, 1.32), i)
	for p in [Vector2(-4.9, -4.15), Vector2(3.1, -4.3), Vector2(7.1, -2.6), Vector2(7.4, 4.6), Vector2(1.0, 4.6), Vector2(-4.4, 3.2), Vector2(-10.35, 0.8)]:
		tree(p, rng.randf_range(0.68, 0.96), rng.randi_range(0, 8))
	var cliffs := [Vector2(-6.25, 2.68), Vector2(-6.28, 3.55), Vector2(-9.72, -3.40),
		Vector2(-5.63, 5.10), Vector2(-9.45, 5.86), Vector2(-7.22, -4.58)]
	for point: Vector2 in cliffs:
		for i in 4:
			var p := point + Vector2(rng.randf_range(-0.26, 0.26), rng.randf_range(-0.53, 0.53))
			var size := rng.randf_range(0.38, 0.82)
			oval(greenery, ground(p) + Vector3.UP * size * 0.18, Vector3(1.18, 0.88, 0.98) * size, ["#797866", "#817867", "#958671"][i % 3])
	for j in 24:
		var z := rng.randf_range(-11.0, 11.0)
		if absf(z - 0.18) < 1.1:
			continue
		var side := -1.0 if j % 2 else 1.0
		var point := Vector2(river_x(z) + side * (river_width(z) + 0.31), z)
		for i in 4:
			var start := ground(point) + Vector3(rng.randf_range(-0.085, 0.085), 0.0, rng.randf_range(-0.13, 0.13))
			var top := start + Vector3(side * rng.randf_range(0.036, 0.17), rng.randf_range(0.21, 0.48), rng.randf_range(-0.1, 0.1))
			beam(greenery, start, top, rng.randf_range(0.018, 0.037), ["#757d4a", "#7b8950", "#8a8151"][i % 3])
	for i in 99:
		var z := rng.randf_range(-9.65, 9.65)
		if absf(z - 0.25) < 0.82:
			continue
		var p := Vector2(river_x(z) + [-1, 1][i % 2] * (river_width(z) + rng.randf_range(-0.06, 0.63)), z)
		if i % 3 == 0:
			oval(greenery, ground(p) + Vector3.UP * 0.04, Vector3(0.36, 0.31, 0.29) * rng.randf_range(0.6, 1.5), ["#6f7a71", "#a59c84", "#878779"][i % 3])
		else:
			shrub(greenery, p, rng.randf_range(0.19, 0.41), i)
	for i in 96:
		var p := Vector2(rng.randf_range(-5.3, 12.4), rng.randf_range(-9.6, 9.6))
		if absf(p.y) < 1.3 or p.distance_to(Vector2(1.1, 0.5)) < 2.5:
			continue
		shrub(greenery, p, rng.randf_range(0.09, 0.33), i)
	for i in 48:
		var point := Vector2(rng.randf_range(-18.5, 18.5), rng.randf_range(-15.4, 15.4))
		if (absf(point.x) > 10.4 or absf(point.y) > 7.3) and river_distance(point) > river_width(point.y) + 0.45:
			tree(point, rng.randf_range(0.86, 1.55), i)
	add_bank_groundcover(greenery)
	fuse(greenery)
	fuse(trees_near)
	fuse(trees_far)
	if artistic_square:
		plant_square_margins()
	var leaves := StandardMaterial3D.new()
	leaves.albedo_texture = LEAF_CLUSTER
	leaves.vertex_color_use_as_albedo = true
	leaves.cull_mode = BaseMaterial3D.CULL_DISABLED
	leaves.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	leaves.alpha_scissor_threshold = 0.35 if artistic_square else 0.43
	leaves.alpha_antialiasing_mode = BaseMaterial3D.ALPHA_ANTIALIASING_ALPHA_TO_COVERAGE
	leaves.alpha_antialiasing_edge = 0.23
	leaves.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	leaves.roughness = 0.94
	mesh_instance(trees_near, leaf_surface.commit(), leaves)
	leaf_surface = null
	set_landscape_lod(false)

func plant_square_margins() -> void:
	var local := RandomNumberGenerator.new()
	local.seed = 19634
	var details := Node3D.new()
	add_child(details)
	var pockets := [
		[Vector2(-4.40, 2.38), Vector2(0.80, 1.30), 38],
		[Vector2(-3.10, 2.55), Vector2(0.85, 0.42), 33],
		[Vector2(-1.42, 2.80), Vector2(0.79, 0.41), 31],
		[Vector2(0.76, 2.77), Vector2(0.87, 0.38), 29],
		[Vector2(3.27, 2.10), Vector2(0.60, 0.45), 28],
		[Vector2(5.76, 2.25), Vector2(0.62, 1.22), 34],
		[Vector2(-4.56, -1.03), Vector2(0.35, 0.56), 22],
		[Vector2(-1.85, -2.27), Vector2(0.58, 0.46), 25],
		[Vector2(1.56, -2.36), Vector2(0.60, 0.48), 22],
		[Vector2(-4.75, 4.62), Vector2(0.68, 1.38), 30],
	]
	var meadow := SurfaceTool.new()
	meadow.begin(Mesh.PRIMITIVE_TRIANGLES)
	var palette := [Color("#899a68"), Color("#687d56"), Color("#9da473"), Color("#637353")]
	for pocket in pockets:
		for i in int(pocket[2]):
			var angle := local.randf_range(0.0, TAU)
			var spread := sqrt(local.randf())
			var at: Vector2 = pocket[0] + Vector2(cos(angle), sin(angle)) * pocket[1] * spread
			if river_distance(at) < river_width(at.y) + 0.12:
				continue
			var size := local.randf_range(0.12, 0.36) * (1.18 - spread * 0.40)
			var stem := ground(at)
			for layer in 3:
				add_leaf_card(stem + Vector3.UP * size * (0.16 + layer * 0.16),
					angle + layer * 2.4, 0.36 + layer * 0.40, size * (1.16 - layer * 0.18),
					palette[(i + 2 * layer) % palette.size()])
			if i % 3 == 0:
				for blade in 6:
					var heading := angle + blade * 2.39
					var side := Vector3(cos(heading), 0, sin(heading))
					var foot := stem + side * local.randf_range(0.012, 0.10)
					var tip := foot + side * local.randf_range(0.040, 0.18) + Vector3.UP * local.randf_range(0.10, 0.26)
					var tangent := side.cross(Vector3.UP) * 0.014
					meadow.set_normal(Vector3.UP)
					for vertex in [foot + tangent, foot - tangent, tip]:
						meadow.set_color(palette[(i + blade) % palette.size()] if vertex == tip else Color("#4b563b"))
						meadow.add_vertex(vertex)
			if i % 9 == 0:
				var rock := local.randf_range(0.095, 0.31)
				oval(details, stem + Vector3.UP * rock * 0.18, Vector3(1.38, 0.66, 0.88) * rock, ["#8f826a", "#776f5e", "#a1967a"][i % 3])
			if i % 12 == 0:
				for bloom in 3:
					var lean := Vector3(sin(angle + bloom) * 0.08, size * (0.47 + bloom * 0.13), cos(angle + bloom) * 0.08)
					var tip := stem + lean
					beam(details, stem, tip, 0.009, "#626c40")
					oval(details, tip, Vector3(0.054, 0.028, 0.059), ["#b68a90", "#d8bc80", "#d4c3a5"][(bloom + floori(i / 12.0)) % 3])
	fuse(details)
	var grass_material := StandardMaterial3D.new()
	grass_material.vertex_color_use_as_albedo = true
	grass_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	mesh_instance(trees_near, meadow.commit(), grass_material)

func add_bank_groundcover(parent: Node3D) -> void:
	for z: float in [-4.85, -3.31, -1.36, 1.48, 2.91, 4.07, 5.59, 6.38]:
		for side in [-1.0, 1.0]:
			for j in 5:
				var along := z + rng.randf_range(-0.27, 0.27)
				var inset := rng.randf_range(0.28, 0.67)
				var point := Vector2(river_x(along) + side * (river_width(along) + inset), along)
				var start := ground(point)
				var scale := rng.randf_range(0.044, 0.11)
				for blade in 4:
					var theta := blade * TAU / 4 + float(j) * 2.39
					var top := start + Vector3(cos(theta) * scale, scale * (2.1 + blade * 0.15), sin(theta) * scale)
					beam(parent, start, top, 0.018, ["#6a7948", "#4c6743", "#8a8352", "#647845"][blade])

func set_landscape_lod(distant: bool, medium: bool = false) -> void:
	trees_near.visible = not distant
	trees_far.visible = distant
	if timber_near:
		timber_near.visible = not distant
		timber_far.visible = distant
	if not blue_house_lods.is_empty() and is_instance_valid(blue_house_lods[0]):
		blue_house_lods[0].visible = not distant and not medium
		blue_house_lods[1].visible = medium and not distant
		blue_house_lods[2].visible = distant
		porch_trim.visible = not distant

func plant_hedge(parent: Node3D, center: Vector2, count: int) -> void:
	for index in count:
		var offset := Vector2(rng.randf_range(-0.58, 0.58), rng.randf_range(-0.45, 0.45))
		shrub(parent, center + offset, rng.randf_range(0.16, 0.32), index * 3)

func water_vertex(z: float, cross: float) -> Vector3:
	return Vector3(river_x(z) + cross * (river_width(z) + 0.19), -0.28, z)

func shrub(parent: Node3D, p: Vector2, scale: float, variant: int) -> void:
	var shades := ["#405c3f", "#5c7143", "#687e52", "#7c8251"]
	var anchor := ground(p) + Vector3.UP * (scale * 0.28)
	oval(parent, anchor, Vector3(1.5, 0.68, 1.15) * scale, shades[variant % shades.size()])
	if variant % 6 == 0:
		for i in 3:
			oval(parent, anchor + Vector3(i * scale * 0.36 - scale * 0.36, scale * 0.47, 0), Vector3.ONE * scale * 0.31, ["#d6ad65", "#ae7783"][variant % 2])

func tree(p: Vector2, scale: float, variant: int) -> void:
	var root := ground(p)
	var palette: Array = CANOPY_PALETTES[variant % CANOPY_PALETTES.size()]
	make_leafy_crown(root, scale, variant)
	cylinder(trees_far, root + Vector3.UP * 0.47 * scale, 0.105 * scale, 0.95 * scale, "#66503e", 5, 0.066 * scale)
	oval(trees_far, root + Vector3.UP * 1.35 * scale, Vector3(1.56, 1.27, 1.53) * scale, palette[1])
	oval(trees_far, root + Vector3(-0.22, 1.65, -0.12) * scale, Vector3(0.96, 0.96, 1.05) * scale, palette[2])

func make_leafy_crown(root: Vector3, scale: float, variant: int) -> void:
	var trunk := root + Vector3.UP * 0.85 * scale
	var tree_height := 1.48 + (variant % 4) * 0.13
	var crowns := [Color("#a4b49a"), Color("#c8c8a0"), Color("#8cb29e"), Color("#c7b28d")]
	var family: Color = crowns[variant % crowns.size()]
	if artistic_square and variant % 3 == 0:
		var original := trunk_mesh.get_aabb()
		var ratio := 1.30 * scale / original.size.y
		var specimen := mesh_instance(trees_near, trunk_mesh, trunk_material,
			root - Vector3.UP * original.position.y * ratio, variant * 2.399)
		specimen.scale = Vector3.ONE * ratio
	else:
		cylinder(trees_near, root + Vector3.UP * 0.52 * scale, 0.11 * scale, 1.05 * scale, "#66503e", 7, 0.069 * scale)
	for limb in 7:
		var angle := limb * TAU / 7.0 + variant * 2.39
		var spread := rng.randf_range(0.37, 0.70)
		var head := root + Vector3(cos(angle) * spread, tree_height + rng.randf_range(-0.43, 0.23), sin(angle) * spread) * scale
		beam(trees_near, trunk - Vector3.UP * (limb % 3) * 0.11 * scale, head, 0.073 * scale, "#66503e")
		for index in 8:
			var orbit := index * 2.39 + angle
			var offset := Vector3(cos(orbit) * 0.30, rng.randf_range(-0.18, 0.23), sin(orbit) * 0.28) * scale
			var size := rng.randf_range(0.48, 0.80) * scale
			var shade := rng.randf_range(0.75, 1.0)
			var tint := family.lerp(Color("#596b52"), (1.0 - shade) * 1.35)
			tint = tint.lerp(Color("#e5d1a6"), maxf(0.0, -cos(orbit)) * 0.17)
			add_leaf_card(head + offset, orbit, rng.randf_range(0.38, 1.09), size, tint)
	for index in 9:
		var orbit := index * 2.39 + variant
		var height := tree_height + 0.37 + rng.randf_range(-0.17, 0.22)
		var at := root + Vector3(cos(orbit) * 0.29, height, sin(orbit) * 0.29) * scale
		add_leaf_card(at, orbit, rng.randf_range(0.25, 1.14), rng.randf_range(0.65, 0.88) * scale, family.lerp(Color("#ece7c2"), 0.39))

func add_leaf_card(center: Vector3, angle: float, pitch: float, width: float, tint: Color) -> void:
	var axis := Vector3(cos(angle), 0, sin(angle)) * width * 0.5
	var vertical := Vector3(-sin(angle) * cos(pitch), sin(pitch), cos(angle) * cos(pitch)) * width * 0.42
	for corner: Vector2 in [Vector2(0,0), Vector2(1,0), Vector2(0,1), Vector2(1,0), Vector2(1,1), Vector2(0,1)]:
		leaf_surface.set_normal(Vector3(axis.normalized().x * 0.24, 1.0, axis.normalized().z * 0.24).normalized())
		leaf_surface.set_color(tint)
		leaf_surface.set_uv(corner)
		leaf_surface.add_vertex(center + axis * (corner.x * 2 - 1) + vertical * (1 - corner.y * 2))

func beam(parent: Node3D, a: Vector3, b: Vector3, width: float, color: String) -> void:
	var piece := box(parent, (a + b) * 0.5, Vector3(width, width, a.distance_to(b)), color)
	piece.look_at_from_position(parent.to_global((a + b) * 0.5), parent.to_global(b), Vector3.UP)

func artisan_house(index: int) -> Node3D:
	var names := ["casa-azul", "taverna-artesanal", "ervas-artesanal"]
	var prefix := "res://architecture/praca/"
	var scene_path: String = prefix + names[index] + ".glb"
	var root := Node3D.new()
	add_child(root)
	var fixture := (load(scene_path) as PackedScene).instantiate() as Node3D
	var visual: Node3D = fixture
	var first := fixture.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	if index == 0:
		first = fixture.find_child("Proximo", true, false)
		var distant := fixture.find_child("Distante", true, false) as MeshInstance3D
		var medium := fixture.find_child("Medio", true, false) as MeshInstance3D
		medium.hide()
		distant.hide()
		blue_house_lods.assign([first, medium, distant])
	var height: float = [3.16, 3.07, 2.59][index]
	var bounds := first.mesh.get_aabb()
	var factor := height / bounds.size.y
	root.add_child(visual)
	visual.rotation.y = -PI * 0.5
	visual.scale = Vector3.ONE * factor
	visual.position.y = -bounds.position.y * factor - 0.045
	var width := Vector2(bounds.size.z, bounds.size.x) * factor * 0.91
	add_house_collider(root, Vector3(width.x, height * 0.90, width.y))
	if index == 0:
		porch_trim = restore_blue_porch(fixture)
	return root

func restore_blue_porch(parent: Node3D) -> Node3D:
	var frame := Node3D.new()
	parent.add_child(frame)
	var left := Vector3(0.244, 0.293, -0.362)
	var right := Vector3(0.354, 0.296, -0.119)
	beam(frame, left, right, 0.018, "#785641")
	for edge: Vector3 in [left, right]:
		box(frame, Vector3(edge.x, (0.084 + edge.y) * 0.5, edge.z), Vector3(0.017, edge.y - 0.084, 0.017), "#69503d")
		var inner := edge.lerp((left + right) * 0.5, 0.48)
		beam(frame, edge - Vector3.UP * 0.059, inner, 0.011, "#7c563e")
	var rail_a := left - Vector3.UP * 0.116
	var rail_b := right - Vector3.UP * 0.116
	beam(frame, rail_a, rail_b, 0.012, "#785641")
	for index in range(1, 5):
		var join := rail_a.lerp(rail_b, index / 5.0)
		box(frame, Vector3(join.x, (0.104 + join.y) * 0.5, join.z), Vector3(0.009, join.y - 0.104, 0.009), "#69503d")
	fuse(frame)
	return frame

func house(index: int) -> Node3D:
	if index == 0:
		return imported_timber_house()
	if index == 1:
		var tavern := imported_house("Taverna", load(TAVERN_PATH), 2.91)
		tavern_entry(tavern)
		return tavern
	if index == 2:
		return imported_house("Forja", load(FORGE_PATH), 2.63)
	if index == 4:
		return imported_house("Cabana", load(COTTAGE_PATH), 1.96)
	var root := Node3D.new()
	root.name = "Casa%d" % (index + 1)
	add_child(root)
	var width: float = [1.76, 1.95, 1.63, 1.8, 1.65][index]
	var depth: float = [1.43, 1.4, 1.45, 1.45, 1.35][index]
	var wall: float = [1.53, 1.44, 1.26, 1.39, 1.17][index]
	var roof: float = [0.86, 0.75, 0.84, 1.0, 0.74][index]
	var plaster: String = ["#ddc39e", "#e6ceaa", "#d6bc93", "#eadbc7", "#e0cba5"][index]
	var tones: Array = [
		["#3d5c6e", "#4e7184", "#618191"], ["#884b3e", "#a75c46", "#bf7253"],
		["#4e654f", "#657959", "#7a8963"], ["#31594b", "#467c66", "#65937a"], ["#715368", "#896378", "#9e778b"]
	][index]
	var timber := "#583f31"
	var front := depth * 0.5 + 0.018
	box(root, Vector3(0, -0.09, 0), Vector3(width + 0.22, 0.48, depth + 0.24), "#8e8172")
	box(root, Vector3(0, 0.15 + wall * 0.5, 0), Vector3(width, wall, depth), plaster)
	var y := 0.15 + wall
	var w := width * 0.5 + 0.16
	var d := depth * 0.5 + 0.14
	var top := y + roof
	var roof_points: Array[Vector3] = [Vector3(-w,y,-d), Vector3(-w,y,d), Vector3(0,top,-d), Vector3(0,top,d), Vector3(w,y,-d), Vector3(w,y,d)]
	mesh_instance(root, flat_mesh(roof_points, [0,1,2,1,3,2,2,3,4,3,5,4]), material(tones[0]))
	for side in [-1.0, 1.0]:
		for row in 8:
			for col in 8:
				var u: float = (row + 0.49) / 8.0
				var z: float = -d + (col + 0.5) * 2.0 * d / 8.0 + (0.035 if row % 2 else 0.0)
				var tile := box(root, Vector3(side * w * u, top - roof * u + 0.024, z), Vector3(sqrt(w*w + roof*roof) / 7.85, 0.047, 2.0 * d / 8.24), tones[rng.randi_range(0, 2)])
				tile.rotation.z = -side * atan2(roof, w)
		beam(root, Vector3(side * w, y, -d), Vector3(side * w, y, d), 0.10, timber)
		beam(root, Vector3(side * w, y, d), Vector3(0, top, d), 0.075, timber)
		beam(root, Vector3(side * w, y, -d), Vector3(0, top, -d), 0.075, timber)
	beam(root, Vector3(0, top + 0.022, -d), Vector3(0, top + 0.022, d), 0.083, tones[2])
	for side in [-1.0, 1.0]:
		var z: float = side * depth * 0.502
		var gable: Array[Vector3] = [Vector3(-width / 2,y - 0.03,z), Vector3(width / 2,y - 0.03,z), Vector3(0,top - 0.08,z)]
		mesh_instance(root, flat_mesh(gable, [0,1,2]), material(plaster))
		for x in [-width * 0.46, width * 0.46]:
			box(root, Vector3(x, 0.16 + wall * 0.5, z), Vector3(0.1, wall, 0.09), timber)
		box(root, Vector3(0, y - 0.06, z), Vector3(width, 0.10, 0.11), timber)
		box(root, Vector3(0, y + roof * 0.27, z), Vector3(0.09, roof * 0.62, 0.085), timber)
		if side < 0:
			window(root, Vector3(0.32, 0.99, z - 0.04), 0.34, -1)
		box(root, Vector3(side * (width * 0.5 + 0.015), y - 0.08, 0), Vector3(0.085, 0.105, depth), timber)
		for side_z in [-1, 1]:
			var side_window := Node3D.new()
			side_window.position = Vector3(side * (width * 0.5 + 0.035), 0.94, side_z * depth * 0.25)
			side_window.rotation.y = side * PI / 2
			root.add_child(side_window)
			window(side_window, Vector3.ZERO, 0.27, 1)
			fuse(side_window)
	box(root, Vector3(0, 0.54, front), Vector3(0.53, 0.77, 0.13), timber)
	box(root, Vector3(0, 0.53, front + 0.071), Vector3(0.39, 0.65, 0.035), "#946448")
	for plank in [-0.125, 0.0, 0.125]:
		box(root, Vector3(plank, 0.52, front + 0.09), Vector3(0.013, 0.64, 0.012), "#714b36")
	oval(root, Vector3(0.14, 0.55, front + 0.108), Vector3.ONE * 0.047, "#d8a65a")
	for side in [-1, 1]:
		window(root, Vector3(side * width * 0.30, 0.96, front), 0.32, 1)
	window(root, Vector3(0.04, y + roof * 0.31, front), 0.26, 1)
	box(root, Vector3(0, 0.14, front + 0.18), Vector3(0.85, 0.17, 0.37), "#a59984")
	box(root, Vector3(0, 0.052, front + 0.38), Vector3(0.97, 0.15, 0.31), "#938773")
	box(root, Vector3(w * 0.52, top - 0.07, -0.34), Vector3(0.25, 0.73, 0.29), "#8f8070")
	box(root, Vector3(w * 0.52, top + 0.29, -0.34), Vector3(0.31, 0.09, 0.35), "#665b52")
	if index == 1:
		for stripe in 10:
			var awning := box(root, Vector3(-0.81 + stripe * 0.18, 1.19, front + 0.29), Vector3(0.171, 0.055, 0.61), ["#ac5344", "#e6cda9"][stripe % 2])
			awning.rotation.x = 0.29
		for x in [-0.76, 0.76]:
			box(root, Vector3(x, 0.57, front + 0.52), Vector3(0.06, 1.12, 0.06), timber)
	house_details(root, index, width, depth, front, y, roof, tones)
	fuse(root)
	add_house_collider(root, Vector3(width + 0.12, wall + roof * 0.74, depth + 0.12))
	return root

func imported_house(label: String, scene: PackedScene, height: float) -> Node3D:
	var root := Node3D.new()
	root.name = label
	add_child(root)
	var visual := scene.instantiate() as Node3D
	root.add_child(visual)
	var mesh := visual.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	var bounds := mesh.mesh.get_aabb()
	var factor := height / bounds.size.y
	visual.scale = Vector3.ONE * factor
	visual.position = -Vector3(bounds.get_center().x, bounds.position.y, bounds.get_center().z) * factor
	var size := bounds.size * factor
	box(root, Vector3(0, -0.14, 0), Vector3(size.x * 0.87, 0.28, size.z * 0.84), "#817867")
	add_house_collider(root, Vector3(size.x, height * 0.88, size.z))
	return root

func tavern_entry(root: Node3D) -> void:
	var details := Node3D.new()
	root.add_child(details)
	var awning_z := 1.16
	for stripe in 9:
		var color := "#a85040" if stripe % 2 == 0 else "#ead5af"
		var fabric := box(details, Vector3((stripe - 4) * 0.155, 1.19, awning_z), Vector3(0.154, 0.067, 0.51), color)
		fabric.rotation.x = 0.22
		box(details, Vector3((stripe - 4) * 0.155, 1.11, awning_z + 0.23), Vector3(0.15, 0.11, 0.035), color)
	for side in [-1.0, 1.0]:
		box(details, Vector3(side * 0.69, 0.56, awning_z + 0.21), Vector3(0.07, 1.13, 0.07), "#69503d")
		var barrel_x: float = side * 0.86
		cylinder(details, Vector3(barrel_x, 0.19, 1.01), 0.15, 0.37, "#785641", 12)
		for band in [0.08, 0.31]:
			cylinder(details, Vector3(barrel_x, band, 1.01), 0.157, 0.041, "#463528", 12)
	var placard := box(details, Vector3(-1.03, 1.38, 1.18), Vector3(0.39, 0.24, 0.066), "#74514b", -0.23)
	var emblem := cylinder(details, placard.position + Vector3(0, 0, 0.037), 0.080, 0.019, "#dab377", 7)
	emblem.rotation.x = PI * 0.5
	fuse(details)

func imported_timber_house() -> Node3D:
	var root := Node3D.new()
	root.name = "CasaEnxaimel"
	root.set_meta("placement_radius", 1.24)
	add_child(root)
	timber_near = (load(TIMBER_HOUSE_PATH) as PackedScene).instantiate() as Node3D
	timber_far = (load(TIMBER_HOUSE_FAR_PATH) as PackedScene).instantiate() as Node3D
	for visual in [timber_near, timber_far]:
		root.add_child(visual)
		visual.scale = Vector3.ONE * TIMBER_SCALE
		visual.position = Vector3(-0.005, 1.40, 0.0)
	timber_far.hide()

	var details := Node3D.new()
	root.add_child(details)
	var facade := timber_near.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	timber_material = facade.mesh.surface_get_material(0).duplicate() as StandardMaterial3D
	facade.material_override = timber_material
	var footing := box(details, Vector3(0, -0.17, 0.04), Vector3(1.77, 0.35, 1.73), "#817867")
	footing.rotation.y = 0.025
	timber_balcony(details)
	for side in [-1.0, 1.0]:
		var offset := Vector3(side * 0.79, 0.067, 1.04)
		box(details, offset, Vector3(0.28, 0.19, 0.28), "#958671", 0.13 * side)
		for i in 5:
			var stem := offset + Vector3(0.08 * cos(i * TAU / 5), 0.16 + i % 2 * 0.044, 0.09 * sin(i * TAU / 5))
			oval(details, stem, Vector3(0.18, 0.11, 0.16), "#54724a")
			oval(details, stem + Vector3.UP * 0.062, Vector3(0.056, 0.052, 0.049), "#b67e78")
	fuse(details)
	add_house_collider(root, Vector3(1.87, TIMBER_HEIGHT * 0.89, 1.99))
	return root

func timber_balcony(parent: Node3D) -> void:
	# Small timber viewing balcony below the front bay window.
	var deck := Vector3(0.02, 1.24, 0.95)
	for index in range(-3, 4):
		box(parent, deck + Vector3(index * 0.112, 0, 0), Vector3(0.107, 0.07, 0.42), "#69503d")
	for side in [-1.0, 1.0]:
		var x: float = deck.x + side * 0.36
		box(parent, Vector3(x, 1.43, 1.14), Vector3(0.055, 0.37, 0.055), "#785641")
		box(parent, Vector3(x, 1.60, 0.97), Vector3(0.048, 0.047, 0.37), "#463528")
		beam(parent, Vector3(x, 1.01, 0.78), Vector3(x, 1.19, 1.10), 0.055, "#69503d")
	box(parent, Vector3(deck.x, 1.60, 1.15), Vector3(0.78, 0.053, 0.07), "#463528")
	for index in range(-2, 3):
		box(parent, Vector3(deck.x + index * 0.119, 1.43, 1.14), Vector3(0.034, 0.30, 0.035), "#785641")

func add_house_collider(root: Node3D, dimensions: Vector3) -> void:
	var body := StaticBody3D.new()
	root.add_child(body)
	var collider := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = dimensions
	collider.shape = shape
	collider.position.y = shape.size.y / 2.0
	body.add_child(collider)

func house_details(root: Node3D, index: int, width: float, depth: float, front: float, eaves: float, rise: float, tones: Array) -> void:
	for side in [-1.0, 1.0]:
		var edge := Vector3(side * width * 0.43, 0, front + 0.047)
		beam(root, edge + Vector3(0, eaves - 0.16, 0), edge + Vector3(-side * width * 0.35, 1.21, 0), 0.069, "#69503d")
		for row in 2:
			box(root, Vector3(side * (width * 0.5 + 0.1), 0.015 + row * 0.14, -depth * 0.35),
				Vector3(0.19, 0.11, 0.29), "#958671")
		if index != 1:
			var planter := Vector3(side * width * 0.31, 0.65, front + 0.11)
			box(root, planter, Vector3(0.42, 0.11, 0.15), "#785641")
			for i in 4:
				var sprig := planter + Vector3(-0.13 + i * 0.085, 0.077, 0.029)
				oval(root, sprig, Vector3(0.125, 0.10, 0.108), "#63784d")
				oval(root, sprig + Vector3.UP * 0.063, Vector3.ONE * 0.056, ["#b67e78", "#d9b673", "#e2c29f"][index % 3])
	if index == 0:
		var projection := front + 0.33
		box(root, Vector3(0, 1.16, projection), Vector3(1.38, 0.13, 0.59), "#69503d")
		for i in 8:
			var x := (i - 3.5) * 0.18
			box(root, Vector3(x, 1.31, projection + 0.26), Vector3(0.041, 0.27, 0.048), "#785641")
		box(root, Vector3(0, 1.46, projection + 0.26), Vector3(1.40, 0.055, 0.055), "#463528")
		for x in [-0.57, 0.57]:
			beam(root, Vector3(x, 0.76, front + 0.03), Vector3(x, 1.11, projection + 0.18), 0.074, "#583f31")
	elif index == 1:
		box(root, Vector3(0, 1.42, front + 0.075), Vector3(0.70, 0.18, 0.065), "#785641")
		for x in [-0.18, 0.0, 0.18]:
			box(root, Vector3(x, 1.42, front + 0.113), Vector3(0.094, 0.027, 0.010), "#c3a373")
	else:
		var porch := front + 0.27
		var lean := box(root, Vector3(0, 0.96, porch), Vector3(0.86 if index == 2 else 0.62, 0.082, 0.49), tones[1])
		lean.rotation.x = 0.37
		for side in [-1.0, 1.0]:
			beam(root, Vector3(side * 0.23, 0.69, front + 0.04), Vector3(side * 0.23, 0.91, porch + 0.15), 0.056, "#69503d")
	if index == 3:
		for side in [-1.0, 1.0]:
			# Side shutters keep their color visible from the square and river.
			for offset_z in [-0.40, 0.40]:
				var shutter_x: float = side * (width * 0.5 + 0.061)
				for offset in [-0.185, 0.185]:
					box(root, Vector3(shutter_x, 0.96, offset_z + offset), Vector3(0.065, 0.39, 0.102), "#467c66")
		var crown := Vector3(-0.06, eaves + rise * 0.26, front + 0.085)
		var x := crown.x
		var y := crown.y + 0.24
		var z := crown.z
		var hood: Array[Vector3] = [Vector3(x-0.29,y-0.18,z+0.20), Vector3(x,y+0.06,z+0.20),
			Vector3(x+0.29,y-0.18,z+0.20), Vector3(x-0.26,y-0.18,z-0.08), Vector3(x,y+0.06,z-0.08), Vector3(x+0.26,y-0.18,z-0.08)]
		mesh_instance(root, flat_mesh(hood, [0,1,3,1,4,3,1,2,4,2,5,4]), material(tones[2]))

func window(parent: Node3D, at: Vector3, width: float, side: float) -> void:
	box(parent, at, Vector3(width + 0.075, 0.45, 0.075), "#5c4638")
	box(parent, at + Vector3(0, 0, 0.045 * side), Vector3(width, 0.36, 0.028), "#e5a758")
	box(parent, at + Vector3(0, 0, 0.065 * side), Vector3(0.045, 0.37, 0.024), "#7c563e")
	box(parent, at + Vector3(0, 0, 0.065 * side), Vector3(width, 0.043, 0.024), "#7c563e")
	box(parent, at + Vector3(0, -0.226, 0.057 * side), Vector3(width + 0.13, 0.07, 0.12), "#aca18c")

func path(points: PackedVector2Array, ghost := false) -> MeshInstance3D:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var vertices := PackedVector3Array()
	var lanes := [-1.0, -0.64, 0.64, 1.0]
	for i in points.size():
		var direction := (points[mini(i + 1, points.size() - 1)] - points[maxi(i - 1, 0)]).normalized()
		var normal := direction.orthogonal()
		for column in lanes.size():
			var side: float = lanes[column]
			var irregularity := 0.17 if artistic_square else 0.071
			var width := (0.68 if artistic_square else 0.53) + irregularity * terrain_noise.get_noise_2d(points[i].x * 3.1 + side, points[i].y * 3.1)
			var offset := (0.035 if ghost else 0.047) if absf(side) < 0.8 else (0.03 if ghost else 0.022)
			vertices.append(ground(points[i] + normal * side * width) + Vector3.UP * offset)
	for row in points.size() - 1:
		for strip in 3:
			var index := row * 4 + strip
			for j in [index, index + 1, index + 4, index + 1, index + 5, index + 4]:
				var point := vertices[j]
				var edge_weight := (0.0 if artistic_square else 0.12) if j % 4 in [0,3] else 1.0
				var tint := Color("#d5bb7c") if ghost else Color(0.98, 0.95, 0.91, edge_weight)
				tool.set_color(tint)
				tool.set_uv(Vector2(point.x, point.z))
				tool.add_vertex(point)
	tool.generate_normals()
	tool.generate_tangents()
	if road_material == null:
		road_material = paving_material(0.53 if artistic_square else 0.56)
		preview_material = StandardMaterial3D.new()
		preview_material.vertex_color_use_as_albedo = true
		preview_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	var path_piece := mesh_instance(self, tool.commit(), preview_material if ghost else road_material)
	path_piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return path_piece

func paving_material(texture_scale: float) -> ShaderMaterial:
	var surface := ShaderMaterial.new()
	surface.shader = PLAZA_PAVEMENT if artistic_square else PAVEMENT_SHADER
	surface.set_shader_parameter("cobbles", COBBLE)
	surface.set_shader_parameter("cobbles_normal", COBBLE_NORMAL)
	surface.set_shader_parameter("earth", EARTH)
	surface.set_shader_parameter("stone_scale", texture_scale)
	return surface

func plaza(point: Vector2) -> Node3D:
	var pavers := Node3D.new()
	add_child(pavers)
	pavers.position = ground(point)
	build_plaza_surface(pavers)
	register_piece(pavers, "Pátio de pedra", Vector2(4.7, 4.7), 0.14, "yard")
	return pavers

func build_plaza_surface(pavers: Node3D) -> void:
	var point := Vector2(pavers.position.x, pavers.position.z)
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for wedge in 48:
		for ring in 8:
			for corner: Vector2i in [Vector2i(0,0), Vector2i(1,0), Vector2i(0,1), Vector2i(1,0), Vector2i(1,1), Vector2i(0,1)]:
				var angle := (wedge + corner.x) * TAU / 48.0
				var fraction := (ring + corner.y) / 8.0
				var radius := fraction * (2.39 + 0.14 * sin(angle * 3) + 0.10 * sin(angle * 7))
				if artistic_square:
					radius = fraction * (2.52 + 0.17 * sin(angle * 3) + 0.14 * sin(angle * 7) + 0.07 * cos(angle * 13))
				var stretch: float = pavers.get_meta("paving_radius", 1.0)
				var offset := Vector2(cos(angle) * (1.09 if artistic_square else 1.0), sin(angle)) * radius * stretch
				var height := height_at(point + offset.rotated(-pavers.rotation.y)) - pavers.position.y
				tool.set_color(Color(1.0, 0.98, 0.94, 1.0 - smoothstep(0.73 if artistic_square else 0.79, 1.0, fraction) * (0.96 if artistic_square else 0.92)))
				tool.set_uv(offset)
				tool.add_vertex(Vector3(offset.x, height + lerpf(0.080, 0.026, smoothstep(0.84, 1.0, fraction)), offset.y))
	tool.index()
	tool.generate_normals()
	tool.generate_tangents()
	if cobble_material == null:
		cobble_material = paving_material(0.53)
	mesh_instance(pavers, tool.commit(), cobble_material).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func update_house_contact(house: Node3D) -> void:
	var patch := house.get_node_or_null("Contato") as MeshInstance3D
	if patch == null:
		if contact_material == null:
			contact_material = ShaderMaterial.new()
			contact_material.shader = CONTACT_SHADER
		patch = MeshInstance3D.new()
		patch.name = "Contato"
		patch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		patch.material_override = contact_material
		house.add_child(patch)
	var half: Vector2 = house.get_meta("footprint") * 0.69
	var contact := SurfaceTool.new()
	contact.begin(Mesh.PRIMITIVE_TRIANGLES)
	for row in 7:
		for column in 7:
			for corner: Vector2i in [Vector2i(0,0), Vector2i(1,0), Vector2i(0,1), Vector2i(1,0), Vector2i(1,1), Vector2i(0,1)]:
				var uv := Vector2(column + corner.x, row + corner.y) / 7.0
				var offset := (uv * 2.0 - Vector2.ONE) * half
				var world := house.to_global(Vector3(offset.x, 0, offset.y))
				var height := height_at(Vector2(world.x, world.z)) - house.global_position.y + 0.024
				contact.set_uv(uv)
				contact.add_vertex(Vector3(offset.x, height, offset.y))
	patch.mesh = contact.commit()
	if artistic_square:
		update_house_apron(house)

func update_house_apron(house: Node3D) -> void:
	var apron := house.get_node_or_null("Soleira") as MeshInstance3D
	if apron == null:
		if cobble_material == null:
			cobble_material = paving_material(0.53)
		apron = MeshInstance3D.new()
		apron.name = "Soleira"
		apron.material_override = cobble_material
		apron.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		house.add_child(apron)
	var half: Vector2 = house.get_meta("footprint") * 0.48
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side in 4:
		if side == 2:
			continue
		var outward := Vector2.DOWN.rotated(side * PI * 0.5)
		var along := outward.orthogonal()
		for segment in 8:
			for band in 3:
				for corner: Vector2i in [Vector2i(0,0), Vector2i(1,0), Vector2i(0,1), Vector2i(1,0), Vector2i(1,1), Vector2i(0,1)]:
					var fraction := (segment + corner.x) / 8.0
					var outward_fraction := (band + corner.y) / 3.0
					var silhouette := outward + along * lerpf(-1, 1, fraction)
					var extra := (0.43 if side == 0 else 0.12) + 0.09 * sin(fraction * 12 + side)
					var offset := silhouette * (half + Vector2.ONE * extra * outward_fraction)
					var world := house.to_global(Vector3(offset.x, 0, offset.y))
					var rise := lerpf(0.048, 0.022, outward_fraction)
					var y := height_at(Vector2(world.x, world.z)) - house.global_position.y + rise
					var fade := 1.0 if side == 0 else smoothstep(-0.18, 0.65, silhouette.y)
					tool.set_color(Color(0.98, 0.94, 0.87, (1.0 - outward_fraction) * fade))
					tool.set_uv(offset)
					tool.add_vertex(Vector3(offset.x, y, offset.y))
	tool.index()
	tool.generate_normals()
	tool.generate_tangents()
	apron.mesh = tool.commit()

func reshape_plaza(pavers: Node3D) -> void:
	for child in pavers.get_children():
		if child is MeshInstance3D:
			pavers.remove_child(child)
			child.queue_free()
	build_plaza_surface(pavers)

func make_fountain(point: Vector2) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	root.position = ground(point) + Vector3.UP * 0.04
	cylinder(root, Vector3(0, 0.084, 0), 0.86, 0.17, "#a4957d", 18)
	cylinder(root, Vector3(0, 0.19, 0), 0.72, 0.19, "#bdb39b", 18)
	cylinder(root, Vector3(0, 0.294, 0), 0.62, 0.022, "#468481", 24)
	var rim := TorusMesh.new()
	rim.inner_radius = 0.61
	rim.outer_radius = 0.747
	rim.rings = 24
	rim.ring_segments = 8
	mesh_instance(root, rim, material("#d0c4ab"), Vector3.UP * 0.296)
	cylinder(root, Vector3(0, 0.421, 0), 0.15, 0.38, "#b7a991", 12, 0.115)
	cylinder(root, Vector3(0, 0.64, 0), 0.28, 0.10, "#d1c7ae", 16, 0.32)
	cylinder(root, Vector3(0, 0.70, 0), 0.23, 0.015, "#5e9188", 16)
	cylinder(root, Vector3(0, 0.74, 0), 0.077, 0.123, "#a99e8b", 12, 0.047)
	for i in 5:
		var axis := Vector3(cos(i * TAU / 5), 0, sin(i * TAU / 5))
		for j in 4:
			var a := float(j) / 4
			var b := float(j+1) / 4
			beam(root, axis * (0.25 + a * 0.20) + Vector3.UP * (0.69 - a*a*0.39),
				axis * (0.25 + b * 0.20) + Vector3.UP * (0.69 - b*b*0.39), 0.019, "#86ada0")
	fuse(root)
	register_piece(root, "Fonte", Vector2(1.55, 1.55), 0.73, "prop")
	return root

func make_bridge(crossing := 0.18) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	var z := crossing
	root.position = Vector3(river_x(z), 0, z)
	z = 0
	var center := 0.0
	var half := river_width(crossing) + 0.79
	root.set_meta("bridge_span", half)
	const SECTIONS := 22
	for i in SECTIONS:
		var t := (float(i) + 0.5) / SECTIONS * 2 - 1
		var x := center + t * half
		var deck := 0.27 + 0.66 * (1 - t*t)
		var angle := atan(-1.32 * t / half)
		var stone: String = ["#958671", "#a89a82", "#b2a084"][(i * 7 + i / 4) % 3]
		for lane in 4:
			var slab_shade: String = ["#ac9d87", "#b0a08b", "#a99b86", "#b4a58e"][(i * 5 + lane * 3 + i / 7) % 4]
			var slab := box(root, Vector3(x, deck, z + (lane - 1.5) * 0.28), Vector3(2 * half / SECTIONS + 0.007, 0.125, 0.273), slab_shade)
			slab.rotation.z = angle
		for side in [-1, 1]:
			var arch_floor := -0.37 + 0.89 * sqrt(maxf(0, 1 - pow(t / 0.86, 2)))
			var wall_height := deck + 0.29 - arch_floor
			var courses := maxi(1, ceili(wall_height / 0.17))
			for row in courses:
				var height := wall_height / courses
				var shade: String = [stone, "#a39882", "#91836f"][(i + row) % 3]
				box(root, Vector3(x, arch_floor + (row + 0.5) * height, z + side * 0.65),
					Vector3(2 * half / SECTIONS + 0.01, height - 0.012, 0.24), shade)
			var cap := box(root, Vector3(x, deck + 0.31, z + side * 0.65), Vector3(2 * half / SECTIONS + 0.018, 0.10, 0.27), "#d0bea0")
			cap.rotation.z = angle
	for side in [-1, 1]:
		for lateral in [-1, 1]:
			var at := Vector3(center + side * half, 0.38, z + lateral * 0.65)
			box(root, at, Vector3(0.41, 0.77, 0.41), "#aa9b83")
			box(root, at + Vector3.UP * 0.39, Vector3(0.50, 0.12, 0.50), "#c7b797")
	fuse(root)
	register_piece(root, "Ponte de pedra", Vector2(half * 2, 1.55), 1.22, "bridge")
	return root

func register_piece(root: Node3D, label: String, footprint: Vector2, height: float, kind: String) -> void:
	root.set_meta("label", label)
	root.set_meta("footprint", footprint)
	root.set_meta("kind", kind)
	root.add_to_group("build_piece")
	if kind == "yard":
		var body := StaticBody3D.new()
		root.add_child(body)
		var pick_disc := CollisionShape3D.new()
		var cylinder_shape := CylinderShape3D.new()
		cylinder_shape.radius = footprint.x * 0.48
		cylinder_shape.height = height
		pick_disc.shape = cylinder_shape
		body.add_child(pick_disc)
	else:
		add_house_collider(root, Vector3(footprint.x, height, footprint.y))

func furnish_square() -> void:
	if artistic_square:
		make_wall(Vector2(-0.96, 2.57), 1.18, -0.16)
		make_wall(Vector2(-3.79, 2.18), 1.26, 0.38)
	make_wall(Vector2(-4.32, -1.90), 1.00, 0.02)
	make_wall(Vector2(-2.65, -1.94), 0.62, 0.08)
	make_wall(Vector2(4.78, 2.10), 1.60, -0.21)
	make_wall(Vector2(5.62, 3.00), 1.29, -1.35)
	make_stairs(Vector2(-3.42, -1.75))
	make_garden(Vector2(4.57, 3.10))
	make_fence(Vector2(3.77, 3.44), 1.38, PI * 0.5)
	make_border_garden(Vector2(-2.7, -0.98), 1.1, -0.41)
	make_border_garden(Vector2(-1.13, -2.90), 1.42, 0.22)
	make_border_garden(Vector2(3.58, 0.42), 1.34, -1.12)
	for at: Vector2 in [Vector2(-4.31, -2.21), Vector2(-2.61, -2.21), Vector2(1.45, 1.06), Vector2(-0.92, 1.35), Vector2(3.38, 1.27), Vector2(5.18, 3.77), Vector2(1.52, -1.41), Vector2(-0.75, -2.32), Vector2(-4.40, 0.80), Vector2(-2.63, 1.46)]:
		make_flower_pot(at)
	for at: Vector2 in [Vector2(-2.11, -0.86), Vector2(2.97, 0.71), Vector2(-4.51, 0.74)]:
		var lantern := piece_root(at)
		cylinder(lantern, Vector3.UP * 0.28, 0.041, 0.56, "#463528", 6)
		box(lantern, Vector3.UP * 0.60, Vector3(0.13, 0.16, 0.13), "#dfa65b")
		box(lantern, Vector3.UP * 0.69, Vector3(0.18, 0.04, 0.18), "#463528")
		fuse(lantern)
		register_piece(lantern, "Lanterna", Vector2(0.23, 0.23), 0.72, "prop")

func piece_root(point: Vector2, angle := 0.0) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	root.position = ground(point)
	root.rotation.y = angle
	return root

func make_wall(point: Vector2, length: float, angle: float) -> void:
	var wall := piece_root(point, angle)
	var count := maxi(2, ceili(length / 0.29))
	var block := length / count
	for row in 3:
		for column in count:
			var x := (column + 0.5) * block - length * 0.5
			var shade: String = ["#756e56", "#958671", "#817867"][(row + column) % 3]
			box(wall, Vector3(x, 0.046 + row * 0.117, rng.randf_range(-0.013, 0.013)),
				Vector3(block - 0.012, 0.119, 0.25 - row * 0.021), shade, rng.randf_range(-0.045, 0.045))
	fuse(wall)
	register_piece(wall, "Muro baixo", Vector2(length, 0.28), 0.33, "prop")

func make_stairs(point: Vector2) -> void:
	var stairs := piece_root(point)
	for index in 5:
		var rise := index * 0.061
		box(stairs, Vector3(0, rise * 0.5, 0.36 - index * 0.18), Vector3(0.89, 0.15 + rise, 0.184), "#a59984")
	fuse(stairs)
	register_piece(stairs, "Escada", Vector2(0.9, 0.91), 0.34, "steps")

func make_garden(point: Vector2) -> void:
	var garden := piece_root(point, -0.16)
	box(garden, Vector3(0, 0.0, 0), Vector3(1.85, 0.12, 1.46), "#685039")
	for lane in 4:
		var x := (lane - 1.5) * 0.40
		box(garden, Vector3(x, 0.09, 0), Vector3(0.30, 0.13, 1.33), "#624933", -0.05)
		for i in 6:
			var crop := Vector3(x + rng.randf_range(-0.065, 0.065), 0.19, (i - 2.5) * 0.206)
			oval(garden, crop, Vector3(0.25, 0.20, 0.23), ["#658651", "#736f4a", "#799650", "#697c48"][lane])
			if lane in [1, 3]:
				oval(garden, crop + Vector3.UP * 0.086, Vector3.ONE * 0.073, ["#c49660", "#a85858"][i % 2])
	fuse(garden)
	register_piece(garden, "Horta", Vector2(1.85, 1.46), 0.30, "prop")

func make_fence(point: Vector2, length: float, angle: float) -> void:
	var fence := piece_root(point, angle)
	for x in [-length * 0.47, 0.0, length * 0.47]:
		box(fence, Vector3(x, 0.24, 0.0), Vector3(0.09, 0.51, 0.105), "#785641")
	for y in [0.15, 0.32]:
		box(fence, Vector3(0, y, 0), Vector3(length, 0.07, 0.07), "#69503d")
	fuse(fence)
	register_piece(fence, "Cerca", Vector2(length, 0.19), 0.49, "prop")

func make_flower_pot(point: Vector2) -> void:
	var planter := piece_root(point)
	cylinder(planter, Vector3.UP * 0.10, 0.125, 0.23, "#985d45", 8, 0.18)
	cylinder(planter, Vector3.UP * 0.207, 0.19, 0.049, "#bd855f", 8)
	for i in 7:
		var angle := i * TAU / 7
		var position := Vector3(cos(angle) * 0.087, 0.251 + rng.randf_range(0.02, 0.14), sin(angle) * 0.087)
		oval(planter, position, Vector3(0.115, 0.085, 0.105), "#54724a")
		for petal in 3:
			var a := petal * TAU / 3
			var petal_at := position + Vector3(cos(a) * 0.035, 0.048, sin(a) * 0.035)
			oval(planter, petal_at, Vector3.ONE * 0.052, ["#d59486", "#d8b47e", "#c59aa2"][i % 3])
	fuse(planter)
	register_piece(planter, "Vaso de flores", Vector2(0.40, 0.40), 0.44, "prop")


func make_border_garden(point: Vector2, length: float, angle: float) -> void:
	var border := piece_root(point, angle)
	box(border, Vector3(0, 0.004, 0), Vector3(length, 0.08, 0.45), "#685039")
	for side in [-1.0, 1.0]:
		for slot in 5:
			var x := (slot - 2.0) * length * 0.2
			box(border, Vector3(x, 0.043, side * 0.23), Vector3(length * 0.19, 0.09, 0.088), "#958671", rng.randf_range(-0.11, 0.11))
	for i in 9:
		var at := Vector3(rng.randf_range(-0.45, 0.45) * length, rng.randf_range(0.07, 0.18), rng.randf_range(-0.15, 0.15))
		oval(border, at, Vector3(0.20, 0.19, 0.17), ["#61724a", "#768251"][i % 2])
		for bloom in 3:
			var flower := at + Vector3(rng.randf_range(-0.069, 0.069), rng.randf_range(0.084, 0.14), rng.randf_range(-0.068, 0.068))
			oval(border, flower, Vector3(0.083, 0.058, 0.076), ["#b37590", "#d29c9a", "#f0d9b4"][i % 3])
	fuse(border)
	register_piece(border, "Canteiro", Vector2(length, 0.53), 0.33, "prop")
