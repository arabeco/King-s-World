extends "res://maquete.gd"

const Landscape = preload("res://cidade/vale.gd")
const TOWN_CENTER := Vector3(-1.8, 0.35, 1.0)
const TOWN_ZOOM := 46.0
const BRIDGE_VIEW := Vector3(-3.75, 0.48, 4.05)
const BRIDGE_ZOOM := 15.5
const CACHE_LIMIT := 36

const BLUE_HOUSE_GAME := "res://architecture/cidade/casa-azul-jogo.glb"

const RESIDENTIAL_BLUE := "res://architecture/cidade/casa-azul-residencial.glb"
const VALLEY_KIT := "res://architecture/cidade/vale-autoral.glb"
const KIT_FAMILIES := ["Villa", "Feira", "Oficina", "Celeiro", "Audiencia", "VillaNobre"]
const CITY_BLUE := "res://architecture/cidade/casa-azul-cidade.glb"
const CITY_INN := "res://architecture/cidade/estalagem-cidade.glb"
const AUTHORED_INN := "res://architecture/cidade/estalagem-autoral.glb"
const DISTRICT_VIEW := Vector3(25, 0.4, 27)

const FAMILY_FILES := [
	"res://architecture/praca/casa-azul.glb",
	"res://architecture/cidade/estalagem.glb",
	"res://architecture/cidade/ervas.glb",
	"res://architecture/cidade/salao-do-vale.glb",
	"",
	"res://architecture/cidade/cabana.glb",
]
const TITLES := ["Casa de ardósia", "Estalagem", "Casa de ervas", "Salão do Vale", "Moinho", "Casa de campo",
	"Casa do Vale", "Feira coberta", "Oficina do ferreiro", "Celeiro", "Casa de Audiências", "Casa do Vale · Nobre"]
const POSITIONS := [
	[3, 4.7, -5.0, 0, 7.0],
	[1, -1.1, -3.1, 13, 3.4], [0, -4.7, -4.4, 34, 3.05], [2, -2.6, 0.6, 69, 2.35],
	[0, 9.9, -2.2, -25, 3.2], [2, 10.1, 2.1, -32, 2.42], [1, 5.2, 5.8, 142, 3.3],
	[2, 0.6, 5.6, 169, 2.6], [0, -0.7, 13.6, 125, 3.05], [2, 1.8, 9.9, -157, 2.35],
	[0, -2.8, -9.5, 24, 3.15], [2, 1.1, -10.8, 26, 2.55], [1, 5.1, -11.1, 4, 3.55],
	[0, 9.3, -9.5, -16, 3.45], [2, -3.2, -14.7, 31, 2.5], [0, 1.4, -15.55, 7, 2.93],
	[2, 5.3, -16.2, -17, 2.45], [0, 9.9, -15.4, -21, 3.15],
	[1, 14.5, -4.7, -52, 3.7], [0, 18.7, -6.9, -33, 3.24], [2, 22.4, -7.0, -36, 2.3],
	[2, 14.4, -0.3, -98, 2.4], [0, 18.4, -1.7, -135, 3.4], [1, 22.5, -2.7, -118, 3.3],
	[0, 15.8, 6.4, 151, 3.45], [2, 19.3, 5.6, 139, 2.44], [0, 25.3, 2.2, -44, 3.1],
	[5, 11.7, 11.4, 71, 2.45], [5, 16.4, 13.0, 17, 2.7], [4, 25.3, 11.4, -28, 5.15],
	[5, 23.9, 17.2, 7, 2.56], [2, 15.6, 19.2, -2, 2.35], [5, 31.1, 13.5, -25, 2.65],
	[5, -19.8, 1.8, -32, 2.55], [0, -25.4, -1.0, -4, 3.2], [2, -29.8, -2.0, 17, 2.27],
	[1, -22.5, -5.7, -15, 3.25], [0, -26.8, -7.0, 7, 3.05], [5, -31.0, -7.5, 12, 2.4],
	[5, -24.6, 8.3, -101, 2.58], [2, -30.3, 6.0, -108, 2.3], [4, -33.8, 3.3, 28, 4.75],
]
const ROAD_LAYOUT := [
	[Vector2(-32, 1.1), Vector2(-25, 2.7), Vector2(-20, 4.4), Vector2(-14, 5.0)],
	[Vector2(-6.5, 5.0), Vector2(-3.8, 3.9), Vector2(0.5, 2.3), Vector2(4.3, 1.8), Vector2(9, 3.6), Vector2(14.2, 3.1), Vector2(19, 1.9), Vector2(25, 0.3)],
	[Vector2(-31.7, 0.2), Vector2(-31.5, -5.0), Vector2(-26.8, -4.1), Vector2(-21.9, -2.5), Vector2(-19.1, 2.7)],
	[Vector2(1.9, 1.4), Vector2(0.0, -3.7), Vector2(-0.4, -6.9), Vector2(0.3, -8.3), Vector2(5.0, -8.0), Vector2(10.8, -6.3), Vector2(14.4, -2.1)],
	[Vector2(-0.3, -7.7), Vector2(-4.6, -10.5), Vector2(-4.9, -13.2), Vector2(0.2, -13.2), Vector2(5.6, -13.6), Vector2(10.6, -12.6), Vector2(13.1, -8.8)],
	[Vector2(12, 3.5), Vector2(11, 8.1), Vector2(14, 10.8), Vector2(18.9, 10.5), Vector2(22.8, 9.8), Vector2(28.7, 10.7), Vector2(33.8, 14.6)],
	[Vector2(19, 2.0), Vector2(18.8, 6.2), Vector2(18.9, 10.5), Vector2(19.6, 14.9), Vector2(22.8, 17.2), Vector2(28.4, 18.4)],
	[Vector2(11.8, -4.1), Vector2(15.2, -8.0), Vector2(19.2, -9.2), Vector2(22.0, -10.0), Vector2(25.5, -10.3)],
	[Vector2(-30.5, 0.8), Vector2(-28.1, 4.1), Vector2(-24.9, 5.9), Vector2(-20.8, 10.9)],
	[Vector2(-6.4, -12.2), Vector2(-1.0, -12.7), Vector2(-0.2, -13.2)],
	[Vector2(-0.7, 7.3), Vector2(-2.2, 10.3), Vector2(-5.0, 12.5), Vector2(-6.5, 13.4)],
]

var valley: Landscape
var templates := {}
var tiles := {}
var tiles_visible := {}
var edited_tiles := {}
var render_queue: Array[Vector2i] = []
var clearings: Array[Rect2] = [
	Rect2(-35, -10, 18, 21), Rect2(-5.7, -18, 34, 29), Rect2(11, 9, 24, 12),
]
var frame_label: Label
var region_generation := 0
var profiling := false
var blue_house_trial := false
var authored_trial := false
var dense_district := false
var optimized_city := false
var realm_size := 0
var houses_by_region := {}
var landscape_by_region := {}
var realm_obstacles: Array[Node3D] = []
var kit := {}
var camera_controls := {}
var camera_wake: Timer
var opening_cover: ColorRect
var metrics_target: JavaScriptObject
var frame_probe: JavaScriptObject
var diagnostic_mode := "integral"
var diagnostic_flat: StandardMaterial3D
var diagnostic_materials := {}
var diagnostic_hidden := {}
var region_cpu_us := 0
var region_cpu_calls := 0
var diagnostic_layers_dirty := true
var setup_start := 0
var setup_ms := 0
var opening_ms := 0
var complete_ms := 0
var core_regions := {}
var scenery_queue: Array[Callable] = []


func _ready() -> void:
	setup_start = Time.get_ticks_msec()
	if OS.has_feature("web"):
		JavaScriptBridge.get_interface("performance").mark("remanso_scene_start")
	var args := OS.get_cmdline_user_args()
	profiling = "--cidade-medir" in args
	authored_trial = "--familias-autorais" in args
	for arg in args:
		if arg.begins_with("--reino="):
			realm_size = clampi(arg.get_slice("=", 1).to_int(), 100, 500)
	dense_district = authored_trial and ("--bairro-denso" in args or realm_size > 0)
	optimized_city = authored_trial and "--cidade-otimizada" in args
	if optimized_city and OS.has_feature("web"):
		camera_wake = Timer.new()
		camera_wake.one_shot = true
		camera_wake.timeout.connect(func(): OS.low_processor_usage_mode = true)
		add_child(camera_wake)
	blue_house_trial = authored_trial or "--casa-azul-jogo" in args
	if dense_district:
		clearings.append(Rect2(12, 20, 27, 19))
	model.free()
	valley = Landscape.new()
	model = valley
	edit_bounds = Landscape.NEW_MAP
	add_child(model)
	valley.setup()
	if realm_size > 0:
		load_valley_kit()
	valley.merge_forest_trunks = optimized_city
	focus = TOWN_CENTER
	load_templates()
	for item in POSITIONS:
		if authored_trial and item[0] == 1 and item[1] == -1.1:
			place_building([1, -2.24, -2.93, 13, 3.28])
		else:
			var spec: Array = item.duplicate()
			if realm_size > 0:
				match int(spec[0]):
					2: spec[0] = 8
					3: spec[0] = 10
					5: spec[0] = 9
			place_building(spec)
	make_infrastructure()
	settle_building_sites()
	if dense_district:
		build_dense_district()
	for house in houses:
		register_house_region(house)
	if realm_size > 0:
		build_realm_districts()
	if blue_house_trial:
		for house in houses:
			if realm_size == 0 and has_authored_grounding(house.get_meta("family")):
				model.update_house_contact(house)
				if optimized_city:
					house.get_node("Contato").hide()
					house.get_node("Soleira").hide()
	if realm_size > 0:
		scenery_queue.append(plant_authored_landscape)
	else:
		scenery_queue.append(plant_town)
		scenery_queue.append(polish_old_bridge)
	make_view()
	if OS.has_feature("web"):
		for child in get_children():
			if child is DirectionalLight3D:
				child.shadow_enabled = false
	camera.far = 155
	if realm_size > 0:
		realm_square()
	elif dense_district:
		district_camera()
	else:
		bridge_camera()
	make_controls()
	get_viewport().size_changed.connect(update_regions)
	cover_opening()
	setup_ms = Time.get_ticks_msec() - setup_start
	if profiling:
		make_diagnostics()
	if "--cidade-smoke" in args:
		await verify_town()

func has_authored_grounding(family: int) -> bool:
	return (blue_house_trial and family == 0) or (authored_trial and family == 1)

func district_camera() -> void:
	focus = DISTRICT_VIEW
	camera.size = 23.0
	update_view()

func build_dense_district() -> void:
	for row in 5:
		var z := 22.5 + row * 3.73
		for column in 7:
			var x := 13.7 + column * 3.56 + sin(row * 1.45 + column * 0.63) * 0.74
			var inn := (column + row * 2) % 7 == 2
			var heading := (5.0 if row % 2 == 0 else 174.0) + sin(column * 0.73 + row) * 16.0
			place_building([1 if inn else 0, x, z + cos(column * 0.61) * 0.58, heading, 3.0 if inn else 2.9])
			var piece: Node3D = houses.back()
			if not can_place(piece, Vector2(piece.position.x, piece.position.z), piece.rotation.y):
				houses.pop_back()
				piece.free()
	for row in [0, 2, 4]:
		var z := 20.78 + float(row) * 3.73
		commit_path(PackedVector2Array([Vector2(12.1,z+.4),Vector2(17.8,z+.5),Vector2(24.2,z-.25),Vector2(30.7,z-.22),Vector2(36.9,z+.43)]))
	commit_path(PackedVector2Array([Vector2(25.5,16.8),Vector2(20,19.4),Vector2(12.2,20.9),Vector2(12.2,36.1)]))

func place_building(data: Array) -> void:
	var family: int = data[0]
	var size: Vector3 = templates[family]["bounds"].size
	var scale_factor: float = data[4] / size.y
	var piece := Node3D.new()
	valley.add_child(piece)
	piece.rotation.y = deg_to_rad(data[3])
	piece.set_meta("family", family)
	piece.set_meta("scale_factor", scale_factor)
	var direct_orientation: bool = templates[family]["heading"] == 0.0
	var extent := Vector2(size.x, size.z) if direct_orientation else Vector2(size.z, size.x)
	var width := extent * scale_factor * 0.86
	valley.register_piece(piece, TITLES[family], width, data[4] * 0.91, "house")
	var at := Vector2(data[1], data[2])
	piece.position = model.ground(at)
	houses.append(piece)

func settle_building_sites() -> void:
	for house in houses:
		var origin := Vector2(house.position.x, house.position.z)
		if can_place(house, origin, house.rotation.y):
			continue
		for ring in range(1, 8):
			var found := false
			for spoke in 16:
				var angle := spoke * TAU / 16.0
				var candidate := origin + Vector2(cos(angle), sin(angle)) * float(ring) * 0.41
				if can_place(house, candidate, house.rotation.y):
					house.position = model.ground(candidate)
					found = true
					break
			if found:
				break

func load_valley_kit() -> void:
	var scene := (load(VALLEY_KIT) as PackedScene).instantiate()
	for node in scene.find_children("*", "MeshInstance3D", true, false):
		kit[node.name] = valley.prepare_building_mesh(node.mesh)
	scene.free()
	for family_index in KIT_FAMILIES.size():
		var name := KIT_FAMILIES[family_index] as String
		var meshes: Array[Mesh] = []
		for level in 3:
			meshes.append(kit["%s_%d" % [name, level]])
		templates[family_index + FAMILY_FILES.size()] = {
			"meshes": meshes, "bounds": meshes[0].get_aabb(), "heading": 0.0,
		}
	for tree in ["Carvalho", "Espinheiro"]:
		valley.authored_canopies.append([kit[tree + "_0"], kit[tree + "_1"]])

func register_house_region(house: Node3D) -> void:
	var key := house_region(house)
	if not houses_by_region.has(key):
		houses_by_region[key] = []
	houses_by_region[key].append(house)

func nearby_realm_site(piece: Node3D, at: Vector2) -> bool:
	var outline := footprint_polygon(piece, at, piece.rotation.y)
	var low := valley.height_at(at)
	var high := low
	for corner in outline:
		if not on_land(corner, 0.38):
			return false
		var height := valley.height_at(corner)
		low = minf(height, low)
		high = maxf(height, high)
	if high - low > .38:
		return false
	var key := region_key(at)
	for row in range(-1, 2):
		for column in range(-1, 2):
			var neighbors: Array = houses_by_region.get(key + Vector2i(column, row), [])
			for other: Node3D in neighbors:
				var center := Vector2(other.position.x, other.position.z)
				if center.distance_squared_to(at) > 65:
					continue
				if not Geometry2D.intersect_polygons(outline, footprint_polygon(other, center, other.rotation.y)).is_empty():
					return false
	for other in realm_obstacles:
		var center := Vector2(other.position.x, other.position.z)
		if center.distance_squared_to(at) < 36 and not Geometry2D.intersect_polygons(
			outline, footprint_polygon(other, center, other.rotation.y)).is_empty():
			return false
	return true

func build_realm_districts() -> void:
	for node: Node3D in get_tree().get_nodes_in_group("build_piece"):
		if kind_of(node) not in ["house", "bridge", "path", "yard"]:
			realm_obstacles.append(node)
	var candidates: Array[Vector2] = []
	for row in range(-17, 18):
		for column in range(-20, 21):
			var x := float(column) * 2.64 + sin(float(row) * .54) * 1.12
			var z := float(row) * 2.66 + sin(float(column) * .29) * .71
			var at := Vector2(x, z)
			if row % 5 == 0 or absf(x) > 53 or absf(z) > 45 or at.distance_to(Vector2(31.4,-3.3)) < 3.1:
				continue
			if (absf(x) < 11 and absf(z) < 7) or valley.river_distance(at) < valley.river_width(z) + 2.5:
				continue
			candidates.append(at)
	candidates.sort_custom(func(a: Vector2, b: Vector2) -> bool:
		return a.distance_squared_to(Vector2(17, 14)) < b.distance_squared_to(Vector2(17, 14)))
	var families := [6, 6, 0, 7, 6, 8, 6, 9, 11]
	for at in candidates:
		if houses.size() >= realm_size:
			break
		var family: int = families[houses.size() % families.size()]
		var heading := (174.0 if posmod(roundi(at.y / 2.66), 5) >= 3 else 0.0) + sin(at.x *.3 + at.y *.2) * 16
		place_building([family, at.x, at.y, heading, 2.22 + .22 * cos(at.x * .5 + at.y)])
		var house: Node3D = houses.back()
		if nearby_realm_site(house, at):
			register_house_region(house)
			var key := house_region(house)
			if not landscape_by_region.has(key):
				landscape_by_region[key] = []
			landscape_by_region[key].append(Rect2(at - Vector2(1.5, 1.33), Vector2(3, 2.66)))
		else:
			houses.pop_back()
			house.free()
	var routes := [[Vector2(-5, 16),Vector2(7, 15.5),Vector2(20, 15.2),Vector2(35, 15.0)],
		[Vector2(3,-13.5),Vector2(17,-13.25),Vector2(31,-13.5),Vector2(44,-13.2)],
		[Vector2(8,26.8),Vector2(21,26.7),Vector2(34,26.4),Vector2(46,26.7)],
		[Vector2(33, -15),Vector2(32.5,-3),Vector2(33, 14.8),Vector2(34, 30)]]
	for route in routes:
		commit_path(PackedVector2Array(route))

func realm_square() -> void:
	focus = Vector3(2.8, .5, -.7)
	camera.size = 18.5
	update_view()

func kit_prop(key: String, title: String, ground_at: Vector2, size: Vector2) -> Node3D:
	var root := Node3D.new()
	valley.add_child(root)
	root.position = valley.ground(ground_at)
	valley.mesh_instance(root, kit[key], null)
	valley.register_piece(root, title, size, .7, "prop")
	return root

func plant_authored_landscape() -> void:
	var details := Node3D.new()
	valley.add_child(details)
	var plantings := {"Arbusto_0": [], "Rocha_0": [], "Flores_0": [], "Carvalho_0": [], "Espinheiro_0": []}
	var seed := RandomNumberGenerator.new()
	seed.seed = 7614
	var beds := [Vector2(1.1,2.8),Vector2(6.1,2.4),Vector2(-3.3,4.3),Vector2(-5.9,7.3),
		Vector2(9.7,-.2),Vector2(-21.6,3.8),Vector2(12.8,13.9)]
	for bed: Vector2 in beds:
		var i := 0
		for plant in plantings:
			var tree: bool = plant in ["Carvalho_0", "Espinheiro_0"]
			var count := (1 if i == 3 and fposmod(bed.x, 3.0) > .8 else 0) if tree else 4
			for index in count:
				var point := bed + Vector2(seed.randf_range(-1.1,1.1),seed.randf_range(-.66,.66))
				if on_land(point, .16):
					var factor := seed.randf_range(.56,.95)
					plantings[plant].append(Transform3D(Basis(Vector3.UP,seed.randf_range(0,TAU)).scaled(Vector3.ONE*factor),valley.ground(point)))
			i += 1
	for plant in plantings:
		if not plantings[plant].is_empty():
			valley.batch(details, kit[plant], null, plantings[plant], true)
	# Small reed-and-stone clusters break up the river bank at ground level.
	for side in [-1, 1]:
		var stones: Array = []
		var blooms: Array = []
		for step in 22:
			var z := -37.0 + step * 3.7
			if absf(z-5.0) < 2.2 or absf(z+12.2) < 2.2:
				continue
			var point := Vector2(valley.river_x(z) + side * (valley.river_width(z) + .40 + seed.randf()*.6), z)
			var angle := seed.randf_range(0,TAU)
			stones.append(Transform3D(Basis(Vector3.UP,angle),valley.ground(point)))
			blooms.append(Transform3D(Basis(Vector3.UP,-angle),valley.ground(point + Vector2(side*.62,.22))))
		valley.batch(details,kit["Rocha_1"],null,stones,true)
		valley.batch(details,kit["Flores_1"],null,blooms,true)

func load_templates() -> void:
	for family in FAMILY_FILES.size():
		var asset: Node3D
		if family == 4:
			asset = mill_model()
		elif family == 3 and not ResourceLoader.exists(FAMILY_FILES[family]):
			asset = assembly_hall()
		else:
			var path := FAMILY_FILES[family] as String
			if blue_house_trial and family == 0:
				path = RESIDENTIAL_BLUE if authored_trial else BLUE_HOUSE_GAME
			elif authored_trial and family == 1:
				path = AUTHORED_INN
			if optimized_city and family in [0, 1]:
				path = CITY_BLUE if family == 0 else CITY_INN
			asset = (load(path) as PackedScene).instantiate()
		var close := asset.find_child("Proximo", true, false) as MeshInstance3D
		if close == null:
			close = asset.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
		var middle := asset.find_child("Medio", true, false) as MeshInstance3D
		var distant := asset.find_child("Distante", true, false) as MeshInstance3D
		templates[family] = {
			"meshes": [valley.prepare_building_mesh(close.mesh), valley.prepare_building_mesh(middle.mesh if middle else close.mesh), valley.prepare_building_mesh(distant.mesh if distant else close.mesh)],
			"bounds": close.mesh.get_aabb(),
			"heading": 0.0 if has_authored_grounding(family) else -PI / 2.0,
		}
		asset.free()

func assembly_hall() -> Node3D:
	var hall := Node3D.new()
	add_child(hall)
	valley.box(hall, Vector3(0, 1.13, 0), Vector3(3.3, 2.26, 5.2), "#ddc39e")
	valley.box(hall, Vector3(0, 3.14, 0), Vector3(1.79, 3, 1.77), "#b5a68c")
	var cap := valley.cylinder(hall, Vector3(0, 5.31, 0), 1.25, 1.35, "#467c66", 8, 0.16)
	cap.rotation.y = PI * 0.125
	for sign in [-1, 1]:
		for wing in [-1, 1]:
			var pitch := valley.box(hall, Vector3(sign * 0.97, 2.45, wing * 1.92), Vector3(1.93, 0.21, 2.36), "#31594b")
			pitch.rotation.z = sign * -0.44
		valley.box(hall, Vector3(0.14, 1.15, sign * 2.37), Vector3(3.65, 0.22, 0.25), "#946448")
	for z in [-1.64, -0.85, 0.0, 0.85, 1.64]:
		valley.box(hall, Vector3(1.77, 0.64, z), Vector3(0.07, 1.28, 0.42), "#583f31")
	valley.fuse(hall)
	remove_child(hall)
	return hall

func mill_model() -> Node3D:
	var mill := Node3D.new()
	add_child(mill)
	valley.cylinder(mill, Vector3(0, 1.0, 0), 1.02, 2.0, "#b5a68c", 10, 0.77)
	valley.cylinder(mill, Vector3(0, 1.03, 0), 0.90, 0.12, "#958671", 10, 0.89)
	valley.cylinder(mill, Vector3(0, 2.37, 0), 0.99, 0.85, "#884b3e", 10, 0.11)
	valley.box(mill, Vector3(0.95, 0.41, 0), Vector3(0.14, 0.81, 0.43), "#583f31")
	var hub := Vector3(0.86, 1.82, 0)
	for index in 4:
		var angle := index * PI / 2.0 + 0.36
		var radial := Vector3(0, cos(angle), sin(angle))
		var spoke := valley.box(mill, hub + radial * 0.62, Vector3(0.06, 1.26, 0.057), "#785641")
		spoke.rotation.x = angle
		var panel := valley.box(mill, hub + radial * 0.83, Vector3(0.035, 0.59, 0.22), "#e0cba5")
		panel.rotation.x = angle
	valley.fuse(mill)
	remove_child(mill)
	return mill

func make_infrastructure() -> void:
	valley.make_watercourse()
	for crossing in [5.0, -12.2]:
		var bridge := valley.make_bridge(crossing)
		bridge.scale.z = 1.33
		if realm_size > 0:
			for child in bridge.get_children():
				if child is VisualInstance3D:
					child.hide()
			var featured := valley.mesh_instance(bridge, kit["Ponte_0"], null)
			featured.scale.x = float(bridge.get_meta("bridge_span")) / 4.8
			featured.position.y = -.10
		var span: float = bridge.get_meta("bridge_span")
		var west := valley.river_x(crossing) - span
		var east := valley.river_x(crossing) + span
		if crossing >= 0:
			commit_path(PackedVector2Array([Vector2(-20, 4.4), Vector2(west, crossing)]))
			commit_path(PackedVector2Array([Vector2(east, crossing), Vector2(-6.5, 5), Vector2(-3.8, 3.9)]))
		else:
			commit_path(PackedVector2Array([Vector2(-26.8,-7.0), Vector2(-21.0,-9.7), Vector2(west, crossing)]))
			commit_path(PackedVector2Array([Vector2(east, crossing), Vector2(-6.4, -12.2), Vector2(-1,-12.7)]))
	for route in ROAD_LAYOUT:
		commit_path(PackedVector2Array(route))
	valley.plaza_large(Vector2(3.35, 0.93), 1.67)
	if realm_size > 0:
		kit_prop("Fonte_0", "Fonte do Largo", Vector2(3.15, .5), Vector2(2.72,2.72))
	else:
		valley.make_fountain(Vector2(3.15, 0.5))
	valley.plaza_large(Vector2(17.5, 2.75), 1.03)
	valley.plaza_large(Vector2(-24.2, 3.35), 1.07)
	for point in [Vector2(23.2, 13.7), Vector2(21.3, 14.8), Vector2(25.0, 14.6), Vector2(27.2, 15.6), Vector2(15.1, 15.7), Vector2(-28.9, 8.8)]:
		valley.make_garden(point)
	for point in [Vector2(1.2, 2.4), Vector2(5.4, 3.1), Vector2(7.4, 1.1), Vector2(-24.2, 0.8), Vector2(16.4, 1.3)]:
		valley.make_border_garden(point, 1.6, 0.24)
	scenery_queue.append(make_orchard.bind(Vector2(27.8, 19.9)))
	scenery_queue.append(make_orchard.bind(Vector2(-25.9, 11.4)))
	for field in [Vector2(19.9, 18.9), Vector2(24.3, 20.2), Vector2(28.9, 8.2), Vector2(-24.5, 12.4)]:
		scenery_queue.append(make_field.bind(field))
	for lane in [
		[Vector2(-1.7, 0.1), Vector2(-1.2, 1.5), Vector2(1.5, 2.9)],
		[Vector2(7.0, 2.1), Vector2(8.4, 1.1), Vector2(9.5, 0.1)],
		[Vector2(8.0, 4.6), Vector2(6.8, 4.1), Vector2(5.7, 3.3)],
		[Vector2(-1.1, 4.6), Vector2(0.2, 3.9), Vector2(1.8, 3.6)],
		[Vector2(13.5, 2.9), Vector2(14.9, 1.9), Vector2(16.5, 1.5)],
	]:
		commit_path(PackedVector2Array(lane))

func plant_town() -> void:
	var landscape := Node3D.new()
	valley.add_child(landscape)
	var local := RandomNumberGenerator.new()
	local.seed = 6531
	var boughs: Array = []
	var trunks: Array = []
	var understory: Array = []
	var scale_trunk := 1.29 / valley.trunk_mesh.get_aabb().size.y
	for point in [Vector2(-5, -7.3), Vector2(13, -13.8), Vector2(14.3, -10.2), Vector2(19, -11.0),
		Vector2(3.1, -7.8), Vector2(11.7, -3.5), Vector2(-6, 7.9), Vector2(-4.8, 10.5),
		Vector2(1.4, 12.4), Vector2(8.6, 8.9), Vector2(20.6, 8.3), Vector2(25.8, 5.1),
		Vector2(-19, -7.8), Vector2(-23.7, 5.3), Vector2(-22.1, 9.5), Vector2(-31.0, 4.3)]:
		if valley.river_distance(point) < valley.river_width(point.y) + 1.17:
			continue
		var at := model.ground(point)
		var turn := local.randf_range(0, TAU)
		var pose := Basis(Vector3.UP, turn).scaled(Vector3.ONE * local.randf_range(0.83, 1.22))
		boughs.append(Transform3D(pose, at))
		trunks.append(Transform3D(pose.scaled(Vector3.ONE * scale_trunk), at))
	for patch in [Vector2(-4.8, 8.5), Vector2(-2.5, 5.9), Vector2(2.2, 4.6), Vector2(6.8, 4.9),
		Vector2(8.6, 0.1), Vector2(10.4, 4.7), Vector2(12.3, 7.1), Vector2(14.7, 9.8),
		Vector2(22.7, 7.8), Vector2(-23.8, 5.1), Vector2(-27.3, 2.0), Vector2(-21.4, 3.1)]:
		for i in 9:
			var angle := local.randf_range(0, TAU)
			var offset := Vector2(cos(angle), sin(angle)) * local.randf_range(0.1, 0.75)
			var size := local.randf_range(0.18, 0.44)
			var bush := Basis(Vector3.UP, angle).scaled(Vector3(size * 1.18, size * 0.61, size))
			understory.append(Transform3D(bush, model.ground(patch + offset) - Vector3.UP * size * 0.30))
	valley.batch(landscape, valley.crown_variants[0], valley.leaf_material, boughs, true)
	valley.batch(landscape, valley.trunk_mesh, valley.trunk_material, trunks)
	valley.batch(landscape, valley.distant_crowns[2], valley.leaf_material, understory, true)

func polish_old_bridge() -> void:
	var details := Node3D.new()
	details.name = "Margens da Ponte Velha"
	valley.add_child(details)
	var local := RandomNumberGenerator.new()
	local.seed = 1709
	var leaves: Array = []
	var boulders: Array = []
	var stems: Array = []
	for z: float in [-1.5, -0.7, 0.1, 0.9, 1.9, 2.7, 7.0, 7.8, 8.8, 9.9, 10.8]:
		var side := (1.0 if z >= 0 else -1.0)
		var p := Vector2(valley.river_x(z) + valley.river_width(z) * side + local.randf_range(0.25, 0.68), z)
		for i in 7:
			var offset := Vector2(local.randf_range(-0.48, 0.71), local.randf_range(-0.44, 0.44))
			var at := model.ground(p + offset)
			var size := local.randf_range(0.18, 0.61)
			var turn := local.randf_range(0, TAU)
			var pose := Basis(Vector3.UP, turn)
			var dimensions := Vector3(1.21, 0.49, 0.92) * size
			boulders.append(Transform3D(pose.scaled(dimensions), at + Vector3.UP * size * 0.15))
			if i % 2 == 0:
				leaves.append(Transform3D(pose.scaled(Vector3(0.56, 0.28, 0.46) * size), at))
	for patch: Vector2 in [Vector2(-6.1, 7.4),Vector2(-4.3, 5.7),Vector2(-3.1, 2.6),Vector2(-1.9, 3.75),
		Vector2(-0.9, 4.9), Vector2(0.8, 5.5), Vector2(-3.7, 8.2), Vector2(2.0, 4.4)]:
		for i in 16:
			var turn := local.randf_range(0, TAU)
			var p := patch + Vector2(cos(turn), sin(turn)) * local.randf_range(0.04, 0.78)
			if valley.river_distance(p) < valley.river_width(p.y) + 0.4:
				continue
			var size := local.randf_range(0.18, 0.45)
			var at := model.ground(p)
			var pose := Basis(Vector3.UP, turn).scaled(Vector3(1.08, 0.62, 0.87) * size)
			leaves.append(Transform3D(pose, at - Vector3.UP * size * 0.14))
			if i % 6 == 0:
				stems.append(Transform3D(Basis.from_scale(Vector3(0.085, 0.052, 0.083)), at + Vector3.UP * size * 0.78))
	var stone := SphereMesh.new()
	stone.radial_segments = 7
	stone.rings = 3
	valley.batch(details, stone, valley.material("#878779"), boulders)
	valley.batch(details, valley.distant_crowns[2], valley.leaf_material, leaves, true)
	valley.batch(details, stone, valley.material("#d9bd82"), stems)
	var wall_material := valley.material("#a59c84")
	var curb_blocks: Array = []
	var curb := BoxMesh.new()
	curb.size = Vector3(0.245, 0.20, 0.20)
	for line in [[Vector2(-4.7, 4.57),Vector2(-3.5, 3.88),Vector2(-2.63, 3.52)],
		[Vector2(-3.55, 6.28),Vector2(-2.35, 5.63),Vector2(-1.15, 5.18)],
		[Vector2(-1.04, 4.59),Vector2(0.36, 3.89),Vector2(1.48, 3.81)]]:
		var curve := smooth_path(PackedVector2Array(line))
		for j in range(0, curve.size() - 1, 2):
			var at := model.ground(curve[j])
			var direction := curve[j + 1] - curve[j]
			var rotation := -direction.angle() + local.randf_range(-0.10, 0.10)
			if j % 9 != 6:
				curb_blocks.append(Transform3D(Basis(Vector3.UP, rotation), at + Vector3.UP * 0.08))
	valley.batch(details, curb, wall_material, curb_blocks)
	var bench := valley.piece_root(Vector2(-2.1, 4.58), 0.44)
	for horizontal in [-0.30, 0.30]:
		valley.box(bench, Vector3(horizontal, 0.12, 0), Vector3(0.18, 0.24, 0.35), "#a59c84")
	for plank in [-0.13, 0.0, 0.13]:
		valley.box(bench, Vector3(0, 0.27, plank), Vector3(0.97, 0.055, 0.117), "#785641")
	valley.fuse(bench)

func make_field(center: Vector2) -> void:
	var plot := Node3D.new()
	valley.add_child(plot)
	plot.position = model.ground(center)
	plot.rotation.y = -0.17
	for row in 7:
		var x := (row - 3) * 0.42
		var soil := valley.box(plot, Vector3(x, 0.026, 0), Vector3(0.37, 0.08, 2.75), "#69503d")
		soil.rotation.z = sin(row * 2.3) * 0.054
		for seedling in 13:
			var z := (seedling - 6) * 0.206
			var shade := ["#91854f", "#a59a57", "#7e8451"][(seedling + row * 2) % 3] as String
			valley.oval(plot, Vector3(x + sin(z * 4 + row) * 0.057, 0.12, z), Vector3(0.20, 0.19, 0.21), shade)
	valley.fuse(plot)
	valley.register_piece(plot, "Canteiro de cultivo", Vector2(3.0, 2.8), 0.19, "prop")

func make_orchard(center: Vector2) -> void:
	var root := Node3D.new()
	valley.add_child(root)
	var poses: Array = []
	var stems: Array = []
	var height := valley.trunk_mesh.get_aabb().size.y
	for z in 3:
		for x in 5:
			var point := center + Vector2(x * 1.30 + sin(z * x) * 0.12, z * 1.44)
			var at := model.ground(point)
			var basis := Basis(Vector3.UP, (z * 5 + x) * 1.17).scaled(Vector3(0.55, 0.65, 0.55))
			poses.append(Transform3D(basis, at))
			stems.append(Transform3D(basis.scaled(Vector3.ONE * (1.25 / height)), at))
	valley.batch(root, valley.crown_variants[2], valley.leaf_material, poses, true)
	valley.batch(root, valley.trunk_mesh, valley.trunk_material, stems)

func bridge_camera() -> void:
	focus = BRIDGE_VIEW
	camera.size = BRIDGE_ZOOM
	update_view()

func center_camera() -> void:
	focus = TOWN_CENTER
	camera.size = 74.0 if realm_size > 0 else TOWN_ZOOM
	update_view()

func wake_camera_renderer() -> void:
	if camera_wake:
		OS.low_processor_usage_mode = false
		camera_wake.start(0.15)

func update_view() -> void:
	wake_camera_renderer()
	camera.position = focus + SLOPE * 56.0
	camera.look_at(focus)
	if is_instance_valid(valley):
		update_regions()

func zoom(factor: float) -> void:
	wake_camera_renderer()
	camera.size = clampf(camera.size * factor, 7.3, 78.0)
	update_regions()

func pan(from: Vector2, to: Vector2) -> void:
	var delta := screen_ground(from) - screen_ground(to)
	focus.x = clampf(focus.x + delta.x, -46, 46)
	focus.z = clampf(focus.z + delta.y, -39, 39)
	update_view()

func house_region(piece: Node3D) -> Vector2i:
	return region_key(Vector2(piece.position.x, piece.position.z))

func region_key(point: Vector2) -> Vector2i:
	return Vector2i(floori(point.x / Landscape.PATCH), floori(point.y / Landscape.PATCH))

func hide_batched_grounding(piece: Node3D) -> void:
	if optimized_city:
		for name in ["Soleira", "Contato"]:
			var detail := piece.get_node_or_null(name) as Node3D
			if detail:
				detail.hide()

func town_move_refresh(piece: Node3D, old: Vector2i) -> void:
	hide_batched_grounding(piece)
	var next := house_region(piece)
	if next != old:
		houses_by_region[old].erase(piece)
		register_house_region(piece)
		dirty_region(next)
	dirty_region(old)

func move_piece(piece: Node3D, at: Vector2) -> bool:
	var old := house_region(piece)
	if not super.move_piece(piece, at):
		return false
	if piece.has_meta("family"):
		town_move_refresh(piece, old)
	return true

func rotate_piece(degrees: float) -> void:
	var piece := selected
	super.rotate_piece(degrees)
	if is_instance_valid(piece) and piece.has_meta("family"):
		hide_batched_grounding(piece)
		dirty_region(house_region(piece))

func remove_selection() -> void:
	var piece := selected
	super.remove_selection()
	if is_instance_valid(piece) and selected == null and piece.has_meta("family"):
		var key := house_region(piece)
		houses_by_region[key].erase(piece)
		dirty_region(key)

func dirty_region(key: Vector2i) -> void:
	if tiles_visible.has(key) and tiles.has(key):
		populate_architecture(key, tiles[key], wanted_level(key))
	else:
		edited_tiles[key] = true

func wanted_level(key: Vector2i, previous := -1) -> int:
	var center := (Vector2(key) + Vector2.ONE * 0.5) * Landscape.PATCH
	var distance := Vector2(focus.x, focus.z).distance_to(center)
	var near_slack := 1.1 if realm_size > 0 and previous == 0 else 0.0
	var mid_slack := 1.6 if realm_size > 0 and previous in [0, 1] else 0.0
	if camera.size < (12.0 if optimized_city else 14.0) + near_slack and distance < 19 + near_slack:
		return 0
	if camera.size < (28.0 if optimized_city else 33.0) + mid_slack and distance < 25 + mid_slack:
		return 1
	return 2

func update_regions() -> void:
	if diagnostic_mode in ["sem_regioes", "piso_motor", "piso_continuo"]:
		return
	var start := Time.get_ticks_usec() if profiling else 0
	refresh_regions()
	if profiling:
		region_cpu_us += Time.get_ticks_usec() - start
		region_cpu_calls += 1

func refresh_regions() -> void:
	if not is_inside_tree() or not is_instance_valid(camera):
		return
	var rect := get_viewport().get_visible_rect()
	if rect.size.x <= 0 or rect.size.y <= 0:
		return
	var footprint := Rect2(screen_ground(Vector2.ZERO), Vector2.ZERO)
	for screen in [Vector2(rect.size.x, 0), rect.size, Vector2(0, rect.size.y)]:
		footprint = footprint.expand(screen_ground(screen))
	var core := footprint.intersection(edit_bounds)
	var inner_min := region_key(core.position)
	var inner_max := region_key(core.end - Vector2.ONE * 0.01)
	core_regions.clear()
	for z in range(inner_min.y, inner_max.y + 1):
		for x in range(inner_min.x, inner_max.x + 1):
			core_regions[Vector2i(x, z)] = true
	footprint = footprint.grow(9.5).intersection(edit_bounds)
	var low := region_key(footprint.position)
	var high := region_key(footprint.end - Vector2.ONE * 0.01)
	var wanted := {}
	var missing: Array[Vector2i] = []
	for z in range(low.y, high.y + 1):
		for x in range(low.x, high.x + 1):
			var key := Vector2i(x, z)
			wanted[key] = true
			if not tiles.has(key):
				missing.append(key)
	for key in tiles:
		var tile: Node3D = tiles[key]
		tile.visible = wanted.has(key)
		if tile.visible:
			var level := int(tile.get_meta("tier", 1)) if diagnostic_mode == "lod_fixo" else wanted_level(key, int(tile.get_meta("tier", -1)))
			if tile.get_meta("tier", -1) != level or edited_tiles.has(key):
				populate_architecture(key, tile, level)
			if tile.get_meta("detailed_forest", false) != (level == 0):
				valley.build_woods(tile, level == 0)
				diagnostic_layers_dirty = true
	tiles_visible = wanted
	missing.sort_custom(func(a: Vector2i, b: Vector2i) -> bool:
		if core_regions.has(a) != core_regions.has(b):
			return core_regions.has(a)
		var at := Vector2(focus.x, focus.z) / Landscape.PATCH - Vector2.ONE * 0.5
		return Vector2(a).distance_squared_to(at) < Vector2(b).distance_squared_to(at))
	render_queue = missing
	if tiles.size() > CACHE_LIMIT:
		var stale: Array = tiles.keys()
		for key in stale:
			if not wanted.has(key):
				tiles[key].queue_free()
				tiles.erase(key)
				edited_tiles.erase(key)
				if tiles.size() <= CACHE_LIMIT:
					break
	set_process(not render_queue.is_empty() or not scenery_queue.is_empty() or profiling)

func _process(_delta: float) -> void:
	var opening := is_instance_valid(opening_cover)
	var deadline := Time.get_ticks_usec() + (68000 if opening else 10500)
	while not render_queue.is_empty():
		var key: Vector2i = render_queue.pop_front()
		var tile := valley.make_tile(key)
		tiles[key] = tile
		var clearing_rects: Array[Rect2] = clearings.duplicate()
		clearing_rects.append_array(landscape_by_region.get(key, []))
		var trees := valley.scatter_woods(tile, key, clearing_rects)
		tile.set_meta("trees", trees)
		var level := wanted_level(key)
		valley.build_woods(tile, level == 0)
		valley.forest_contact(tile)
		populate_architecture(key, tile, level)
		region_generation += 1
		if Time.get_ticks_usec() >= deadline:
			break
	if opening and core_regions.keys().all(func(key: Vector2i) -> bool: return tiles.has(key)):
		opening_ms = Time.get_ticks_msec() - setup_start
		RenderingServer.frame_post_draw.connect(first_frame_presented, CONNECT_ONE_SHOT)
		valley.show()
		opening_cover.queue_free()
		if OS.has_feature("web"):
			JavaScriptBridge.get_interface("window").remansoScenePlayable = true
			JavaScriptBridge.get_interface("performance").mark("remanso_playable")
		record_diagnostics()
	# Background work yields to camera and selection input once the first view is ready.
	if opening_ms > 0 and not scenery_queue.is_empty() and Time.get_ticks_usec() < deadline:
		var next: Callable = scenery_queue.pop_front()
		next.call()
		diagnostic_layers_dirty = true
	if render_queue.is_empty() and scenery_queue.is_empty() and not opening:
		if complete_ms == 0:
			complete_ms = Time.get_ticks_msec() - setup_start
			if OS.has_feature("web"):
				JavaScriptBridge.get_interface("performance").mark("remanso_complete")
			record_diagnostics()
		if not profiling:
			set_process(false)
	if profiling and Engine.get_process_frames() % 15 == 0:
		record_diagnostics()

func first_frame_presented() -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.get_interface("performance").mark("remanso_first_draw")

func record_diagnostics() -> void:
	if not profiling:
		return
	update_diagnostic_mode()
	var sample := measure_scene()
	if metrics_target:
		metrics_target.remansoCityMetrics = JSON.stringify(sample)
	frame_label.text = "%d regiões em memória · %d visíveis · %d peças · %d chamadas" % [
		sample.regions, sample.visible, houses.size(), sample.draw_calls,
	]

func building_mesh(house: Node3D, level: int) -> Mesh:
	return templates[house.get_meta("family")]["meshes"][level]

func populate_architecture(key: Vector2i, tile: Node3D, level: int) -> void:
	diagnostic_layers_dirty = true
	var renderer := tile.get_node("Arquitetura")
	for old in renderer.get_children():
		renderer.remove_child(old)
		old.queue_free()
	var by_mesh := {}
	var contacts: Array[Vector3] = []
	var aprons := {}
	for house: Node3D in houses_by_region.get(key, []):
		var family: int = house.get_meta("family")
		var footprint: Vector2 = house.get_meta("footprint")
		if not has_authored_grounding(family) or optimized_city:
			contacts.append(Vector3(house.position.x, maxf(footprint.x, footprint.y) * 0.57, house.position.z))
		if optimized_city and level < 2 and has_authored_grounding(family):
			if realm_size > 0 and level == 0 and not house.has_node("Soleira"):
				model.update_house_contact(house)
				hide_batched_grounding(house)
			var apron := house.get_node_or_null("Soleira") as MeshInstance3D
			if apron and apron.mesh:
				var finish := apron.material_override
				if not aprons.has(finish):
					var tool := SurfaceTool.new()
					tool.begin(Mesh.PRIMITIVE_TRIANGLES)
					aprons[finish] = tool
				var pose := apron.global_transform
				pose.origin -= tile.global_position
				aprons[finish].append_from(apron.mesh, 0, pose)
		var scale_factor: float = house.get_meta("scale_factor")
		var heading: float = templates[family]["heading"]
		var rotation := Basis(Vector3.UP, house.rotation.y + heading)
		var offset := house.position - tile.position - Vector3.UP * 0.035
		var source: AABB = templates[family]["bounds"]
		offset.y -= source.position.y * scale_factor
		var mesh := building_mesh(house, level)
		if not by_mesh.has(mesh):
			by_mesh[mesh] = []
		by_mesh[mesh].append(Transform3D(rotation.scaled(Vector3.ONE * scale_factor), offset))
	for mesh in by_mesh:
		valley.batch(renderer, mesh, null, by_mesh[mesh], true)
	for finish in aprons:
		var paving := valley.mesh_instance(renderer, aprons[finish].commit(), finish)
		paving.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		paving.set_meta("diagnostic_layer", 8)
	if not optimized_city or level < 2:
		valley.draw_contacts(renderer, tile.position, contacts, 0.34)
	tile.set_meta("tier", level)
	edited_tiles.erase(key)

func cover_opening() -> void:
	valley.hide()
	var layer := CanvasLayer.new()
	layer.layer = 4
	add_child(layer)
	opening_cover = ColorRect.new()
	opening_cover.color = Color("#233831")
	layer.add_child(opening_cover)
	opening_cover.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var contents := VBoxContainer.new()
	opening_cover.add_child(contents)
	contents.set_anchors_and_offsets_preset(Control.PRESET_CENTER, Control.PRESET_MODE_MINSIZE)
	contents.grow_horizontal = Control.GROW_DIRECTION_BOTH
	contents.grow_vertical = Control.GROW_DIRECTION_BOTH
	contents.add_theme_constant_override("separation", 12)
	for caption in ["Cidade do Remanso", "Abrindo o Vale…"]:
		var label := Label.new()
		label.text = caption
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.add_theme_color_override("font_color", Color("#ffefcf"))
		label.add_theme_font_size_override("font_size", 38 if contents.get_child_count() == 0 else 18)
		contents.add_child(label)

func measure_scene() -> Dictionary:
	var bearings := {}
	for name in camera_controls:
		var center: Vector2 = camera_controls[name].get_global_rect().get_center()
		bearings[name] = [center.x, center.y]
	var visible_buildings := 0
	for region in tiles_visible:
		if tiles.has(region):
			visible_buildings += houses_by_region.get(region, []).size()
	var blue_levels := [0, 0, 0]
	var inn_levels := [0, 0, 0]
	if blue_house_trial:
		for house in houses:
			var key := house_region(house)
			if not tiles_visible.has(key) or not tiles.has(key):
				continue
			var level := int(tiles[key].get_meta("tier"))
			var family := int(house.get_meta("family"))
			if family == 0:
				blue_levels[level] += 1
			elif family == 1 and authored_trial:
				inn_levels[level] += 1
	return {
		"regions": tiles.size(), "visible": tiles_visible.size(), "pending": render_queue.size(),
		"generated": region_generation, "zoom": snappedf(camera.size, 0.01),
		"draw_calls": RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME),
		"primitives": RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME),
		"fps": Engine.get_frames_per_second(),
		"setup_ms": setup_ms, "scene_ready_ms": opening_ms, "complete_ms": complete_ms,
		"scenery_pending": scenery_queue.size(), "blue_houses_by_lod": blue_levels,
		"modo": diagnostic_mode, "optimized": optimized_city, "region_cpu_us": region_cpu_us, "region_cpu_calls": region_cpu_calls,
		"camera_buttons": bearings, "buildings_in_visible_regions": visible_buildings, "realm_target": realm_size, "cached_regions": tiles.size(), "inns_by_lod": inn_levels, "total_buildings": houses.size(), "region_camera_x": focus.x,
	}

func capture_rendered_frame() -> void:
	frame_probe.drawn()

# Layer 1 keeps misc scenery. Other layers isolate the submitted work without changing the layout.
func tag_diagnostic_geometry(root: Node, category := 1) -> void:
	match String(root.name):
		"Arquitetura": category = 2
		"Bosque": category = 4
		"Contato": category = 16
		"Soleira": category = 8
	if root is VisualInstance3D:
		if root.has_meta("diagnostic_layer"):
			category = int(root.get_meta("diagnostic_layer"))
		if (camera.cull_mask & category) == 0 and root.visible:
			diagnostic_hidden[root.get_instance_id()] = true
			root.hide()
		if root is GeometryInstance3D and diagnostic_mode == "material_plano":
			if not diagnostic_materials.has(root.get_instance_id()):
				diagnostic_materials[root.get_instance_id()] = root.material_override
			root.material_override = diagnostic_flat
	for child in root.get_children():
		tag_diagnostic_geometry(child, category)

func update_diagnostic_mode() -> void:
	if not frame_probe or not frame_probe.isolate or is_instance_valid(opening_cover):
		return
	var mode := str(frame_probe.mode)
	if diagnostic_mode != mode:
		for id in diagnostic_materials:
			var piece := instance_from_id(id) as GeometryInstance3D
			if is_instance_valid(piece):
				piece.material_override = diagnostic_materials[id]
		diagnostic_materials.clear()
		for id in diagnostic_hidden:
			var piece := instance_from_id(id) as VisualInstance3D
			if is_instance_valid(piece):
				piece.show()
		diagnostic_hidden.clear()
		diagnostic_layers_dirty = true
		diagnostic_mode = mode
		region_cpu_us = 0
		region_cpu_calls = 0
		var off := {"sem_casas": 2, "sem_floresta": 4, "sem_chao": 8,
			"sem_contato": 16, "sem_agua": 32, "piso_motor": 63, "piso_continuo": 63}
		camera.cull_mask = 63 & ~int(off.get(mode, 0))
		valley.visible = mode not in ["piso_motor", "piso_continuo"]
		OS.low_processor_usage_mode = mode not in ["continuo", "piso_continuo"]
		for node in get_children():
			if node is CanvasLayer and not is_instance_valid(opening_cover):
				node.visible = mode not in ["sem_interface", "piso_motor", "piso_continuo"]
		if mode not in ["sem_regioes", "piso_motor", "piso_continuo"]:
			refresh_regions()
	if diagnostic_layers_dirty and mode != "integral":
		tag_diagnostic_geometry(valley)
		diagnostic_layers_dirty = false

func make_diagnostics() -> void:
	if OS.has_feature("web"):
		metrics_target = JavaScriptBridge.get_interface("window")
		frame_probe = metrics_target.remansoFrameProbe
		diagnostic_flat = StandardMaterial3D.new()
		diagnostic_flat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		if frame_probe:
			RenderingServer.frame_post_draw.connect(capture_rendered_frame)
	var layer := CanvasLayer.new()
	add_child(layer)
	frame_label = Label.new()
	frame_label.position = Vector2(28, 55)
	frame_label.add_theme_color_override("font_color", Color("#fff2ce"))
	frame_label.add_theme_font_size_override("font_size", 16)
	layer.add_child(frame_label)

func make_controls() -> void:
	super.make_controls()
	var layer := get_children().filter(func(child: Node) -> bool: return child is CanvasLayer)[0] as CanvasLayer
	var title := layer.get_child(0) as Label
	title.text = "Cidade do Remanso"
	var actions := HBoxContainer.new()
	layer.add_child(actions)
	actions.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	actions.offset_top = 20
	actions.offset_right = -24
	actions.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	button(actions, "Ponte Velha", bridge_camera)
	camera_controls["vale"] = button(actions, "Vale", center_camera)
	button(actions, "Largo", func(): focus = Vector3(3.9, 0.4, 0); camera.size = 17; update_view())
	button(actions, "Fachadas", func(): focus = Vector3(3.1, 0.7, -2.5); camera.size = 9.4; update_view())
	if blue_house_trial:
		button(actions, "Casa Azul", func(): view_authored_family(0, Vector3(9.9,0.35,-2.2)))
	if authored_trial:
		button(actions, "Estalagem", func(): view_authored_family(1, Vector3(-2.24,0.35,-2.93)))
	if authored_trial:
		button(actions, "Bairro", district_camera)
	if realm_size > 0:
		camera_controls["realm"] = button(actions, "Largo autoral", realm_square)
	hint.text = "Toque numa construção para mover ou girar"

func view_authored_family(family: int, target: Vector3) -> void:
	var nearest: Node3D
	var best := INF
	for house in houses:
		if house.get_meta("family") != family:
			continue
		var distance := house.position.distance_squared_to(target)
		if distance < best:
			nearest = house
			best = distance
	if nearest:
		focus = nearest.position + Vector3.UP * 0.65
		camera.size = 9.4
		update_view()

func verify_town() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	var failures: Array[String] = []
	if realm_size > 0 and houses.size() != realm_size:
		failures.append("requested realm size: %d / %d" % [houses.size(), realm_size])
	if dense_district and houses.size() < 65:
		failures.append("at least 65 constructions in the dense district")
	elif not dense_district and houses.size() != 42:
		failures.append("42 constructions")
	if paths.size() < 12:
		failures.append("road connections")
	if templates.size() != (12 if realm_size > 0 else 6):
		failures.append("six silhouettes")
	var marker: Node3D = houses[13]
	focus = marker.position
	camera.size = 11.5
	update_view()
	await get_tree().physics_frame
	var pixel := camera.unproject_position(marker.position + Vector3.UP * 1.2)
	if pick(pixel) != marker:
		failures.append("independent picking")
	selected = marker
	var origin := marker.position
	var moved := false
	for shift in [Vector2(0.3, 0), Vector2(-0.3, 0), Vector2(0, 0.3), Vector2(0, -0.3), Vector2(0.5, 0.5)]:
		if move_piece(marker, Vector2(origin.x, origin.z) + shift):
			moved = true
			break
	if not moved or marker.position.is_equal_approx(origin):
		failures.append("independent movement")
	var overlapped: Array = []
	for house in houses:
		if not can_place(house, Vector2(house.position.x, house.position.z), house.rotation.y):
			overlapped.append(TITLES[house.get_meta("family")] + str(Vector2(house.position.x, house.position.z)))
	if not overlapped.is_empty():
		failures.append("invalid initial placements: " + str(overlapped))
	var initial_rotation := marker.rotation.y
	rotate_piece(5.0)
	if is_equal_approx(marker.rotation.y, initial_rotation):
		failures.append("independent rotation")
	if move_piece(marker, Vector2(valley.river_x(3.0), 3.0)):
		failures.append("water restriction")
	if wanted_level(house_region(marker)) != 0:
		failures.append("close LOD")
	if blue_house_trial:
		camera.size = 17.0
		update_regions()
		if wanted_level(house_region(marker)) != 1:
			failures.append("mid-distance LOD")
		var levels: Array = templates[0]["meshes"]
		if levels[0] == levels[1] or levels[1] == levels[2]:
			failures.append("independent authored LOD meshes")
		if authored_trial:
			var inn_levels: Array = templates[1]["meshes"]
			if inn_levels[0] == inn_levels[1] or inn_levels[1] == inn_levels[2]:
				failures.append("independent inn LOD meshes")
		if optimized_city:
			for family in [0, 1]:
				for mesh: ArrayMesh in templates[family]["meshes"]:
					if mesh.get_surface_count() != 1:
						failures.append("one surface per authored city LOD")
				var far_mesh: ArrayMesh = templates[family]["meshes"][2]
				if far_mesh.surface_get_array_index_len(0) / 3 > 800:
					failures.append("lightweight Vale mass")
			if marker.get_node("Soleira").visible or marker.get_node("Contato").visible:
				failures.append("grounding must render only in regional batches")
		if marker.get_node_or_null("Soleira") == null or marker.get_node_or_null("Contato") == null:
			failures.append("terrain-following threshold and contact shadow")
	center_camera()
	if wanted_level(house_region(marker)) != 2:
		failures.append("overview LOD")
	while not render_queue.is_empty():
		await get_tree().process_frame
	var original_region_total := region_generation
	var trees := 0
	var groups := 0
	for key in tiles_visible:
		trees += int(tiles[key].get_meta("trees"))
		groups += tiles[key].get_node("Arquitetura").get_child_count()
	print("CITY overview houses=%d roads=%d trees=%d regions=%d building_batches=%d" % [houses.size(), paths.size(), trees, tiles_visible.size(), groups])
	for i in 3:
		update_regions()
		await get_tree().process_frame
	if not render_queue.is_empty() or original_region_total != region_generation:
		failures.append("warm regional cache")
	if not move_piece(marker, Vector2(31.4, -3.3)) or house_region(marker) == region_key(Vector2(origin.x, origin.z)):
		failures.append("movement across region boundary")
	else:
		var rendered := 0
		for key in tiles_visible:
			for group in tiles[key].get_node("Arquitetura").get_children():
				if group is MultiMeshInstance3D:
					rendered += group.multimesh.instance_count
		if rendered != houses.size():
			failures.append("duplicate or missing instance after crossing")
	print("CITY EDIT: ", "PASS" if failures.is_empty() else failures)
	get_tree().quit(0 if failures.is_empty() else 1)
