extends "res://cidade/cidade.gd"

const IMPERIAL_FINISHES := {
	"Castelo_4": preload("res://architecture/cidade/castelo-imperial-pbr.glb"),
	"Villa_4": preload("res://architecture/cidade/villa-imperial-pbr.glb"),
}

const IMPERIAL_VILLA_BAY := "res://architecture/cidade/residencia-imperial-corpo-avancado.glb"
const IMPERIAL_VILLA_TRIAL := preload("res://architecture/cidade/residencia-imperial-prova.glb")

const DISTRICT_SCRIPT := preload("res://cidade/bairro_imperial.gd")
const DISTRICT_ART := "res://architecture/cidade/bairro-imperial-oficios.glb"
const DISTRICT_ATLAS := "res://architecture/cidade/bairro-imperial-atlas.webp"
const DISTRICT_STYLE := {"Feira": "FeiraCais", "Oficina": "OficinaCais"}
const DISTRICT_FRAME := Vector3(-1.15, 1.85, 1.1)
const DISTRICT_ZOOM := 25.0

const ART := preload("res://architecture/cidade/luxo-autoral.glb")
const TIERS := ["Rústico", "Próspero", "Nobre", "Real", "Imperial"]
const STYLE := ["Villa", "Feira", "Oficina", "Castelo", "Celeiro", "Celeiro",
	"Villa", "Feira", "Oficina", "Celeiro", "Castelo", "Villa"]
# The shared campaign uses a 12.6875-lot radius. Here the renderer is calibrated at 1.35 units per lot.
const PLOT_CENTER := Vector2(3.0, -1.0)
const PLOT_RADIUS := (12.6875 - .16) * 1.35
const CATALOG := ["Casa do Vale", "Feira", "Oficina", "Celeiro", "Arbusto", "Flores", "Rochas", "Fonte"]
const FAMILY := [6, 7, 8, 9]
const DECOR := ["Arbusto_0", "Flores_0", "Rocha_0", "Fonte_0"]
const DECOR_SIZE := [Vector2(1.15,1.15), Vector2(.77,.72), Vector2(1.27,1.08), Vector2(2.72,2.72)]

var district_enabled := false
var studio_landscape := false
var integrated_landscape := false
var cached_region_anchor := Vector2.INF
var cached_region_zoom := -1.0
var cached_region_viewport := Vector2.ZERO
var scenic_landscape := false
var district_framing := false
var district_meshes := {}
var authored_meshes := {}
var tier_cache := {}
var tier := 0
var imperial_full_material := true
var imperial_finish_meshes := {}
var imperial_villa_trial: Mesh
var imperial_villa_generated: Mesh
var imperial_villa_bay: Mesh
var imperial_villa_bay_enabled := false
var imperial_villa_generated_enabled := false
var imperial_villa_trial_enabled := false
var palace_button: Button
var palace_region := Vector2i(10000,10000)
var tier_buttons: Array[Button] = []
var piece_luxury: OptionButton
var placement_appearance := {}
var catalog: OptionButton
var undo_button: Button
var placement_preview: MeshInstance3D
var placement := -1
var placement_family := -1
var placement_angle := 0.0
var placement_height := 2.7
var can_drop := false
var pending_drag: Node3D
var pending_transform := Transform3D.IDENTITY
var history: Array[Dictionary] = []
var editor_ready := false
var site_hint: Label
var reserved_edge: MeshInstance3D


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	integrated_landscape = "--cais-integrado" in args or "--cais-integrado-natureza" in args
	scenic_landscape = "--ambiente-cais-natureza" in args or "--cais-integrado-natureza" in args
	studio_landscape = "--ambiente-cais" in args or scenic_landscape or integrated_landscape
	district_enabled = "--bairro-imperial" in args or studio_landscape
	district_framing = district_enabled or "--bairro-imperial-antes" in args
	if district_enabled and not scenic_landscape:
		clearings.append(Rect2(-17.7,-8.5,27.0,22.0))
	if district_framing:
		tier = 4
	await super._ready()
	if "--luxo-smoke" in OS.get_cmdline_user_args():
		await get_tree().physics_frame
		verify_editor()

func realm_square() -> void:
	if district_framing:
		view_imperial_district()
		return
	focus = Vector3(2.8,1.45,-2.15)
	camera.size = 22.0
	update_view()


func view_imperial_district() -> void:
	focus = Vector3(-8.6,.66,2.4) if scenic_landscape else DISTRICT_FRAME
	camera.size = 19.0 if scenic_landscape else DISTRICT_ZOOM
	update_view()


func update_regions() -> void:
	if integrated_landscape and is_instance_valid(camera):
		var anchor := Vector2(focus.x,focus.z)
		var viewport_size := get_viewport().get_visible_rect().size
		# The existing 9.5-unit prefetch band lets small pan updates reuse the same cache.
		if absf(camera.size-cached_region_zoom)<.001 and cached_region_viewport==viewport_size and anchor.distance_squared_to(cached_region_anchor)<.42:
			return
		cached_region_anchor = anchor
		cached_region_viewport = viewport_size
		cached_region_zoom = camera.size
	super.update_regions()


func make_view() -> void:
	super.make_view()
	if not district_enabled:
		return
	for child in get_children():
		if child is WorldEnvironment:
			child.environment.ambient_light_color = Color("#d0e2eb") if studio_landscape else Color("#d3e1d2")
			child.environment.ambient_light_energy = .44 if studio_landscape else .43
		elif child is DirectionalLight3D:
			child.rotation_degrees = Vector3(-43,-51,0) if studio_landscape else Vector3(-39, 29, 0)
			child.light_color = Color("#ffe8c8") if studio_landscape else Color("#fff0d3")
			child.light_energy = .95


func make_infrastructure() -> void:
	if scenic_landscape:
		valley.make_watercourse()
		scenery_queue.append(func(): DISTRICT_SCRIPT.new().build(valley,[],kit,true))
		return
	super.make_infrastructure()
	if not district_enabled:
		return
	for node: Node3D in get_tree().get_nodes_in_group("build_piece"):
		if kind_of(node) == "yard" and Vector2(node.position.x,node.position.z).distance_to(Vector2(3.35,.93)) < .2:
			node.hide()
	for road in paths:
		finish_paving(road)
	scenery_queue.append(func(): DISTRICT_SCRIPT.new().build(valley,houses,kit))


func populate_architecture(key: Vector2i, tile: Node3D, level: int) -> void:
	if scenic_landscape:
		tile.set_meta("tier",level)
		edited_tiles.erase(key)
	else:
		super.populate_architecture(key,tile,level)


func make_diagnostics() -> void:
	super.make_diagnostics()
	if scenic_landscape:
		frame_label.get_parent().hide()


func measure_scene() -> Dictionary:
	var result := super.measure_scene()
	if not tier_buttons.is_empty():
		var points: Array = []
		for item in tier_buttons:
			var center := item.get_global_rect().get_center()
			points.append([center.x,center.y])
		result["tier_buttons"] = points
		result["tier"] = tier
		result["plot_count"] = houses.size()
		result["undo_count"] = history.size()
	result["imperial_full_material"] = imperial_full_material
	result["imperial_villa_trial"] = imperial_villa_trial_enabled
	result["imperial_villa_generated"] = imperial_villa_trial_enabled and imperial_villa_generated_enabled
	result["imperial_villa_bay"] = imperial_villa_trial_enabled and imperial_villa_bay_enabled
	result["imperial_district"] = district_enabled
	result["studio_landscape"] = studio_landscape
	result["integrated_landscape"] = integrated_landscape
	if palace_button:
		var at := palace_button.get_global_rect().get_center()
		result["palace_button"] = [at.x,at.y]
	if piece_luxury:
		var at := piece_luxury.get_global_rect().get_center()
		result["piece_luxury_button"] = [at.x,at.y]
		result["selected_luxury"] = int(selected.get_meta("visual_luxury", -1)) if is_instance_valid(selected) else -2
		if is_instance_valid(selected):
			result["selected_footprint"] = str(selected.get_meta("footprint"))
	var mixed := 0
	for house in houses:
		if int(house.get_meta("visual_luxury",-1)) >= 0:
			mixed += 1
	result["individual_luxuries"] = mixed
	return result


func verify_editor() -> void:
	var failure: Array[String] = []
	var origin_count := houses.size()
	var saved: Array[Transform3D] = []
	for house in houses:
		saved.append(house.transform)
	for rank in range(5):
		set_luxury(rank)
		if tier != rank or houses.size() != origin_count:
			failure.append("tier selection")
		for index in houses.size():
			if not houses[index].transform.is_equal_approx(saved[index]):
				failure.append("fixed layout")
	var individual: Node3D = houses[13]
	selected = individual
	var transform_before := individual.transform
	var area: Vector2 = individual.get_meta("footprint")
	var original_mesh := building_mesh(individual, 1)
	apply_piece_luxury(0)
	if int(individual.get_meta("visual_luxury")) != 0 or int(houses[12].get_meta("visual_luxury")) != -1:
		failure.append("independent luxury")
	if building_mesh(individual,1) == original_mesh or not individual.transform.is_equal_approx(transform_before) or individual.get_meta("footprint") != area or individual.get_meta("functional_level") != 1:
		failure.append("luxury changes only appearance")
	undo()
	if building_mesh(individual,1) != original_mesh:
		failure.append("undo luxury")
	start_placement(0)
	if confirm_placement(Vector2(28, 28)):
		failure.append("natural corridor")
	var points: Array[Vector2] = []
	for row in range(-12, 13):
		for col in range(-9,16):
			var point := Vector2(col,row)
			if update_placement(point):
				points.append(point)
	if points.is_empty() or not confirm_placement(points.front()):
		failure.append("house placement")
	else:
		var new_piece: Node3D = houses.back()
		select_tool(0)
		selected = new_piece
		var heading := new_piece.rotation.y
		rotate_piece(5.0)
		if is_equal_approx(new_piece.rotation.y, heading):
			failure.append("house rotation")
		else:
			undo()
			if not is_equal_approx(new_piece.rotation.y, heading):
				failure.append("undo rotation")
		duplicate_piece()
		var duplicated := false
		for at in points:
			if confirm_placement(at):
				duplicated = true
				break
		if not duplicated or houses.size() != origin_count+2:
			failure.append("duplicate")
		elif duplicated:
			undo()
		select_tool(0)
		selected = new_piece
		remove_selection()
		if houses.size() != origin_count:
			failure.append("remove")
		undo()
		if houses.size() != origin_count+1:
			failure.append("undo remove")
		undo()
	start_placement(5)
	var decorated := false
	for at in points:
		if confirm_placement(at):
			decorated = true
			break
	if not decorated:
		failure.append("decoration placement")
	else:
		undo()
	select_tool(1)
	var prior := paths.size()
	commit_path(PackedVector2Array([Vector2(2.7,2.4),Vector2(4,2.6),Vector2(5.2,2.8)]))
	if paths.size() != prior+1:
		failure.append("curved path")
	else:
		undo()
		if paths.size() != prior:
			failure.append("undo path")
	if houses.size() != origin_count:
		failure.append("undo restores starting count")
	print("LUXO EDIT: ", "PASS (%d construções)" % origin_count if failure.is_empty() else failure)
	get_tree().quit(0 if failure.is_empty() else 1)


func load_valley_kit() -> void:
	if studio_landscape:
		valley.enable_studio_landscape(integrated_landscape,scenic_landscape)
	valley.painted_water = true
	var landscape := (load(VALLEY_KIT) as PackedScene).instantiate()
	for node in landscape.find_children("*", "MeshInstance3D", true, false):
		var id := String(node.name)
		if not id.begins_with("Villa") and id.get_slice("_",0) not in KIT_FAMILIES:
			kit[id] = valley.prepare_building_mesh(node.mesh)
	landscape.free()
	for tree in ["Carvalho","Espinheiro"]:
		valley.authored_canopies.append([kit[tree+"_0"],kit[tree+"_1"]])


func plant_authored_landscape() -> void:
	if district_enabled:
		return
	super.plant_authored_landscape()
	var border := Node3D.new()
	valley.add_child(border)
	var flowers: Array = []
	var shrubs: Array = []
	var random := RandomNumberGenerator.new()
	random.seed = 9142
	for margin in [-1,1]:
		for index in 25:
			var z := -31.0 + index * 2.67 + random.randf_range(-.65,.65)
			if absf(z-5) < 2.4 or absf(z+12.2) < 2.4:
				continue
			var x := valley.river_x(z) + float(margin) * (valley.river_width(z) + .96 + random.randf_range(.03,.58))
			var point := Vector2(x,z)
			if not on_land(point,.54):
				continue
			var basis := Basis(Vector3.UP,random.randf_range(0,TAU))
			shrubs.append(Transform3D(basis.scaled(Vector3.ONE * random.randf_range(.39,.78)),valley.ground(point)))
			for offset in [-.43,.52]:
				var edge := point+Vector2(.29*float(margin),float(offset))
				flowers.append(Transform3D(basis.scaled(Vector3.ONE*.79),valley.ground(edge)))
	valley.batch(border,kit["Arbusto_1"],null,shrubs,true)
	valley.batch(border,kit["Flores_1"],null,flowers,true)


func load_templates() -> void:
	var source := ART.instantiate()
	for item in source.find_children("*", "MeshInstance3D", true, false):
		authored_meshes[item.name] = item.mesh
	source.free()
	for name in IMPERIAL_FINISHES:
		var source_finish: Node = IMPERIAL_FINISHES[name].instantiate()
		imperial_finish_meshes[name] = source_finish.find_child("%s_0" % name, true, false).mesh
		source_finish.free()
	if profiling or district_enabled:
		var trial := IMPERIAL_VILLA_TRIAL.instantiate()
		imperial_villa_trial = trial.find_child("Residencia_Imperial", true, false).mesh
		trial.free()
		# Both finishes use the imported mesh arrays and identical material settings.
		imperial_villa_generated = imperial_villa_trial.duplicate()
		var finish: StandardMaterial3D = imperial_villa_trial.surface_get_material(0).duplicate()
		finish.albedo_texture = load("res://architecture/cidade/residencia-imperial-atlas-gerado.webp")
		imperial_villa_generated.surface_set_material(0, finish)
	if district_enabled:
		load_district_models()
	for family in STYLE.size():
		var base: Mesh = authored_meshes["%s_0_0" % STYLE[family]]
		templates[family] = {"meshes": meshes_for(STYLE[family], 0),
			"bounds": base.get_aabb(), "heading": 0.0}


func load_district_models() -> void:
	var bay_source: PackedScene = load(IMPERIAL_VILLA_BAY)
	var bay := bay_source.instantiate()
	district_meshes["Villa"] = bay.find_child("Residencia_Imperial", true, false).mesh
	district_meshes["Villa"].surface_set_material(0, imperial_villa_generated.surface_get_material(0))
	bay.free()
	var art: PackedScene = load(DISTRICT_ART)
	var district := art.instantiate()
	var finish := StandardMaterial3D.new()
	finish.albedo_texture = load(DISTRICT_ATLAS)
	finish.vertex_color_use_as_albedo = true
	finish.roughness = .69
	for style in DISTRICT_STYLE:
		var item := district.find_child(DISTRICT_STYLE[style],true,false) as MeshInstance3D
		district_meshes[style] = item.mesh
		item.mesh.surface_set_material(0,finish)
	var bridge := district.find_child("PonteCais", true, false) as MeshInstance3D
	bridge.mesh.surface_set_material(0,finish)
	kit["Ponte_0"] = bridge.mesh
	district.free()


func meshes_for(style: String, rank: int, theme := "base") -> Array:
	var name := "%s_%d" % [style, rank]
	var key := "%s/%s" % [theme, name]
	if not tier_cache.has(key):
		var meshes: Array[Mesh] = []
		for level in 3:
			var mesh: Mesh = authored_meshes["%s_%d" % [name, level]]
			if level == 0 and theme == "base" and name == "Villa_4" and imperial_villa_trial_enabled:
				meshes.append(villa_trial_mesh())
			elif level == 0 and theme == "base" and imperial_finish_meshes.has(name):
				meshes.append(imperial_finish_meshes[name] if imperial_full_material else mesh)
			else:
				meshes.append(valley.prepare_building_mesh(mesh))
		tier_cache[key] = meshes
	return tier_cache[key]


func has_authored_grounding(family: int) -> bool:
	# Keep regional contact shadows. These buildings include their own foundations.
	return false


func place_building(data: Array) -> void:
	var fit := data
	if STYLE[int(data[0])] == "Castelo":
		fit = data.duplicate()
		fit[4] = float(data[4]) * .78
	super.place_building(fit)
	var item: Node3D = houses.back()
	var family := int(item.get_meta("family"))
	var labels := {"Villa":"Casa do Vale","Feira":"Feira coberta","Oficina":"Oficina do ferreiro",
		"Celeiro":"Celeiro","Castelo":"Castelo Real"}
	item.set_meta("label", labels[STYLE[family]])
	item.set_meta("visual_theme", "base")
	item.set_meta("visual_luxury", -1)
	item.set_meta("functional_level", 1)
	if district_enabled and Vector2(item.position.x,item.position.z).distance_to(Vector2(2.5,.5)) < 13.0:
		item.set_meta("bairro_cais", true)
		if family == 7 or family == 8 or family == 1:
			# Gallery doors point toward the square, within the original plot.
			var facing := Vector2(2.8,1.1)-Vector2(item.position.x,item.position.z)
			item.rotation.y = atan2(-facing.x,-facing.y)


func building_mesh(house: Node3D, level: int) -> Mesh:
	var rank := int(house.get_meta("visual_luxury", -1))
	var style: String = STYLE[int(house.get_meta("family"))]
	var theme := String(house.get_meta("visual_theme", "base"))
	var active_rank := tier if rank < 0 else rank
	if level < 2 and active_rank == 4 and theme == "base" and house.has_meta("bairro_cais"):
		if district_meshes.has(style):
			return district_meshes[style]
		if style == "Castelo":
			return imperial_finish_meshes["Castelo_4"]
	return meshes_for(style,active_rank,theme)[level]


func can_customize(piece: Node3D) -> bool:
	return is_instance_valid(piece) and piece.has_meta("family") and inside_capital(Vector2(piece.position.x,piece.position.z))


func apply_piece_luxury(rank: int) -> void:
	if not can_customize(selected):
		return
	var before := int(selected.get_meta("visual_luxury"))
	if before == rank:
		return
	record({"op":"luxury", "piece":selected, "before":before})
	selected.set_meta("visual_luxury",rank)
	dirty_region(house_region(selected))
	break_tier_cache()
	mark_selection()
	wake_camera_renderer()


func mark_selection() -> void:
	super.mark_selection()
	if piece_luxury:
		piece_luxury.disabled = tool != 0 or not can_customize(selected)
		var selected_rank := int(selected.get_meta("visual_luxury", -1)) if is_instance_valid(selected) else -1
		piece_luxury.select(selected_rank + 1)




func set_luxury(rank: int) -> void:
	if rank == tier:
		if rank < tier_buttons.size():
			tier_buttons[rank].set_pressed_no_signal(true)
		return
	tier = rank
	for family in STYLE.size():
		templates[family]["meshes"] = meshes_for(STYLE[family], rank)
	for index in tier_buttons.size():
		tier_buttons[index].set_pressed_no_signal(index == tier)
	for key in houses_by_region:
		if tiles_visible.has(key):
			dirty_region(key)
		else:
			edited_tiles[key] = true
	# Existing streets stay connected. Finish follows the architecture without moving a path.
	for road in paths:
		finish_paving(road)
	break_tier_cache()
	wake_camera_renderer()


func finish_paving(road: Node3D) -> void:
	var tint: Vector3 = [Vector3(.69,.59,.45),Vector3(.88,.78,.62),Vector3(1.04,.96,.81),
		Vector3(1.19,1.10,.94),Vector3(1.37,1.28,1.07)][tier]
	for node in road.get_children():
		var visual := node as MeshInstance3D
		if visual and visual.material_override is ShaderMaterial:
			visual.material_override.set_shader_parameter("stone_tint",tint)


func break_tier_cache() -> void:
	var used := {}
	for house in houses:
		var rank := int(house.get_meta("visual_luxury", -1))
		var family := int(house.get_meta("family"))
		used["%s/%s_%d" % [house.get_meta("visual_theme", "base"), STYLE[family], tier if rank < 0 else rank]] = true
	for key in tier_cache.keys():
		if not used.has(key):
			tier_cache.erase(key)


func make_controls() -> void:
	super.make_controls()
	var layer := get_children().filter(func(child: Node) -> bool: return child is CanvasLayer)[0] as CanvasLayer
	(layer.get_child(0) as Label).text = "King’s World · Largo do Cais" if district_enabled else "King’s World · Capital do Remanso"
	(layer.get_child(layer.get_child_count() - 1) as Control).hide()
	var bar := HBoxContainer.new()
	layer.add_child(bar)
	bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	bar.offset_top = 18
	bar.offset_right = -24
	bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	bar.add_theme_constant_override("separation", 8)
	for index in TIERS.size():
		var stage := button(bar, TIERS[index], set_luxury.bind(index), true)
		stage.set_pressed_no_signal(index == tier)
		tier_buttons.append(stage)
	camera_controls["vale"] = button(bar, "Vale", center_camera)
	camera_controls["realm"] = button(bar, "Capital", realm_square)
	palace_button = button(bar, "Castelo", view_palace)
	var tools := HBoxContainer.new()
	layer.add_child(tools)
	tools.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	tools.offset_bottom = -89
	tools.grow_horizontal = Control.GROW_DIRECTION_BOTH
	tools.grow_vertical = Control.GROW_DIRECTION_BEGIN
	tools.add_theme_constant_override("separation", 6)
	catalog = choice(tools, CATALOG, "Catálogo de construção")
	button(tools, "Construir", func(): start_placement(catalog.selected))
	button(tools, "Duplicar", duplicate_piece)
	piece_luxury = choice(tools, ["Luxo do bairro"] + TIERS, "Luxo visual do edifício selecionado")
	piece_luxury.disabled = true
	piece_luxury.item_selected.connect(func(index: int): apply_piece_luxury(index - 1))
	undo_button = button(tools, "Desfazer", undo)
	undo_button.disabled = true
	site_hint = Label.new()
	layer.add_child(site_hint)
	site_hint.set_anchors_and_offsets_preset(Control.PRESET_TOP_LEFT)
	site_hint.position = Vector2(30, 68)
	site_hint.add_theme_color_override("font_color", Color("#fff2cf"))
	site_hint.add_theme_color_override("font_shadow_color", Color("#132421"))
	site_hint.text = "Edite a Capital · os corredores naturais ficam livres"
	hint.offset_top = -146
	hint.offset_bottom = -137
	editor_ready = true
	if scenic_landscape:
		layer.hide()
	else:
		make_reservation_edge()


func wanted_level(key: Vector2i, previous := -1) -> int:
	if key == palace_region and camera.size <= 14.8:
		var center := (Vector2(key)+Vector2.ONE*.5)*Landscape.PATCH
		if center.distance_to(Vector2(focus.x,focus.z)) < 19.0:
			return 0
	return super.wanted_level(key,previous)


func view_palace() -> void:
	for house in houses:
		if int(house.get_meta("family")) != 10:
			continue
		var mesh := building_mesh(house,0)
		var height := mesh.get_aabb().size.y * float(house.get_meta("scale_factor"))
		palace_region = house_region(house)
		focus = house.position + Vector3.UP * height * .52
		camera.size = 14.75
		update_view()
		return


func view_imperial_villa() -> void:
	var foreground: Node3D
	var depth := -INF
	for house in houses:
		if STYLE[int(house.get_meta("family"))] != "Villa" or house.position.distance_squared_to(Vector3(PLOT_CENTER.x, 0, PLOT_CENTER.y)) > 196.0:
			continue
		var toward_camera := house.position.dot(SLOPE)
		if toward_camera > depth:
			foreground = house
			depth = toward_camera
	if not foreground:
		return
	var height := building_mesh(foreground, 0).get_aabb().size.y * float(foreground.get_meta("scale_factor"))
	focus = foreground.position + Vector3.UP * height * .45
	camera.size = 7.6
	update_view()


func villa_trial_mesh() -> Mesh:
	if imperial_villa_bay_enabled:
		return imperial_villa_bay
	return imperial_villa_generated if imperial_villa_generated_enabled else imperial_villa_trial


func toggle_imperial_villa_bay() -> void:
	if not imperial_villa_bay:
		var source: PackedScene = load(IMPERIAL_VILLA_BAY)
		var draft := source.instantiate()
		imperial_villa_bay = draft.find_child("Residencia_Imperial", true, false).mesh
		imperial_villa_bay.surface_set_material(0, imperial_villa_generated.surface_get_material(0))
		draft.free()
	imperial_villa_generated_enabled = true
	imperial_villa_bay_enabled = not imperial_villa_bay_enabled
	refresh_imperial_villas()


func refresh_imperial_villas() -> void:
	tier_cache.erase("base/Villa_4")
	for house in houses:
		if STYLE[int(house.get_meta("family"))] == "Villa":
			dirty_region(house_region(house))
	wake_camera_renderer()


func compare_imperial_material() -> void:
	imperial_full_material = not imperial_full_material
	for name in imperial_finish_meshes:
		tier_cache.erase("base/%s" % name)
	for house in houses:
		var name := "%s_4" % STYLE[int(house.get_meta("family"))]
		if imperial_finish_meshes.has(name):
			dirty_region(house_region(house))
	wake_camera_renderer()


func make_reservation_edge() -> void:
	var wire := ImmediateMesh.new()
	var finish := StandardMaterial3D.new()
	finish.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	finish.albedo_color = Color("#a6b992")
	wire.surface_begin(Mesh.PRIMITIVE_LINES, finish)
	for i in range(0,108,3):
		for tick in [float(i), float(i)+1.3]:
			var angle: float = tick * TAU / 108
			var point := PLOT_CENTER + Vector2(cos(angle),sin(angle)) * PLOT_RADIUS
			wire.surface_add_vertex(valley.ground(point)+Vector3.UP*.16)
	wire.surface_end()
	reserved_edge = valley.mesh_instance(valley,wire,null)
	reserved_edge.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	reserved_edge.hide()


func choice(bar: HBoxContainer, labels: Array, title: String) -> OptionButton:
	var control := OptionButton.new()
	control.custom_minimum_size = Vector2(156,43)
	control.tooltip_text = title
	control.add_theme_font_size_override("font_size", 16)
	for label in labels:
		control.add_item(label)
	bar.add_child(control)
	return control


func select_tool(index: int) -> void:
	cancel_placement()
	finish_drag()
	super.select_tool(index)
	if reserved_edge:
		reserved_edge.visible = index == 1


func inside_capital(point: Vector2) -> bool:
	return point.distance_squared_to(PLOT_CENTER) <= PLOT_RADIUS * PLOT_RADIUS


func is_editable(piece: Node3D) -> bool:
	var kind := kind_of(piece)
	return kind not in ["bridge", "yard"] and int(piece.get_meta("family", -1)) not in [3,10] 		and inside_capital(Vector2(piece.position.x, piece.position.z))


func can_place(piece: Node3D, center: Vector2, angle: float) -> bool:
	if editor_ready:
		for corner in footprint_polygon(piece, center, angle):
			if not inside_capital(corner):
				return false
	return super.can_place(piece, center, angle)


func start_placement(index: int, copied: Node3D = null) -> void:
	select_tool(0)
	placement = index
	if reserved_edge:
		reserved_edge.show()
	placement_family = FAMILY[index] if index < FAMILY.size() else -1
	placement_height = 2.7
	placement_appearance = {"visual_luxury": -1, "visual_theme": "base"}
	placement_angle = 0.0
	if copied:
		placement_angle = copied.rotation.y
		if copied.has_meta("family"):
			placement_family = int(copied.get_meta("family"))
			for field in placement_appearance:
				placement_appearance[field] = copied.get_meta(field, placement_appearance[field])
			var dimensions: Vector3 = templates[placement_family]["bounds"].size
			placement_height = float(copied.get_meta("scale_factor")) * dimensions.y
	var form: Mesh = kit[DECOR[index - FAMILY.size()]] if placement_family < 0 else meshes_for(STYLE[placement_family], tier if placement_appearance.visual_luxury < 0 else placement_appearance.visual_luxury, placement_appearance.visual_theme)[0]
	placement_preview = MeshInstance3D.new()
	placement_preview.mesh = form
	var factor: float = placement_height / templates[placement_family]["bounds"].size.y if placement_family >= 0 else 1.0
	placement_preview.scale = Vector3.ONE * factor
	var tint := StandardMaterial3D.new()
	tint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	tint.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	placement_preview.material_override = tint
	placement_preview.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	valley.add_child(placement_preview)
	placement_preview.hide()
	hint.text = "Escolha o local · use Girar para ajustar a orientação"


func cancel_placement() -> void:
	placement = -1
	if is_instance_valid(placement_preview):
		placement_preview.hide()
		placement_preview.queue_free()
	placement_preview = null


func duplicate_piece() -> void:
	if not is_instance_valid(selected) or not is_editable(selected):
		hint.text = "Selecione uma construção ou decoração da Capital"
		return
	if selected.has_meta("family"):
		start_placement(0, selected)
	elif selected.has_meta("catalog"):
		start_placement(int(selected.get_meta("catalog")), selected)
	else:
		hint.text = "Selecione uma família do catálogo para duplicar"


func update_placement(point: Vector2) -> bool:
	if not is_instance_valid(placement_preview):
		return false
	var footprint := Vector2.ZERO
	if placement_family >= 0:
		var dimensions: Vector3 = templates[placement_family]["bounds"].size
		footprint = Vector2(dimensions.x, dimensions.z) * placement_height / dimensions.y * .86
	else:
		footprint = DECOR_SIZE[placement - FAMILY.size()]
	placement_preview.set_meta("footprint", footprint)
	placement_preview.set_meta("kind", "prop")
	can_drop = can_place(placement_preview, point, placement_angle)
	placement_preview.position = valley.ground(point)
	placement_preview.rotation.y = placement_angle
	(placement_preview.material_override as StandardMaterial3D).albedo_color = Color("#78bba5a0") if can_drop else Color("#e78a7fa0")
	placement_preview.show()
	return can_drop


func confirm_placement(point: Vector2) -> bool:
	if not update_placement(point):
		hint.text = "Escolha terreno livre dentro da Capital"
		return false
	var piece: Node3D
	if placement_family >= 0:
		place_building([placement_family, point.x, point.y, rad_to_deg(placement_angle), placement_height])
		piece = houses.back()
		for field in placement_appearance:
			piece.set_meta(field,placement_appearance[field])
		register_house_region(piece)
		dirty_region(house_region(piece))
	else:
		var decor_index := placement - FAMILY.size()
		piece = kit_prop(DECOR[decor_index], CATALOG[placement], point, DECOR_SIZE[decor_index])
		piece.rotation.y = placement_angle
		piece.set_meta("catalog", placement)
	record({"op":"add", "piece":piece})
	hint.text = "%s · escolha outro local para repetir" % piece.get_meta("label")
	wake_camera_renderer()
	return true


func move_piece(piece: Node3D, at: Vector2) -> bool:
	if editor_ready and not is_editable(piece):
		return false
	if editor_ready and kind_of(piece) == "path":
		for offset: Vector2 in piece.get_meta("points"):
			if not inside_capital(at + offset.rotated(-piece.rotation.y)):
				return false
	return super.move_piece(piece, at)


func rotate_piece(degrees: float) -> void:
	if placement >= 0:
		placement_angle += deg_to_rad(degrees)
		if placement_preview.visible:
			update_placement(Vector2(placement_preview.position.x, placement_preview.position.z))
		return
	if not selected or not is_editable(selected):
		return
	var prior := selected.transform
	if kind_of(selected) == "path":
		var origin := Vector2(selected.position.x,selected.position.z)
		for offset: Vector2 in selected.get_meta("points"):
			if not inside_capital(origin + offset.rotated(-selected.rotation.y-deg_to_rad(degrees))):
				return
	super.rotate_piece(degrees)
	remember_transform(selected, prior)


func commit_path(samples: PackedVector2Array) -> void:
	if scenic_landscape:
		return
	if editor_ready:
		for point in smooth_path(samples):
			if not inside_capital(point):
				hint.text = "O caminho deve ficar dentro da Capital"
				return
	var count := paths.size()
	super.commit_path(samples)
	if paths.size() > count:
		finish_paving(paths.back())
	if editor_ready and paths.size() > count:
		record({"op":"add","piece":paths.back()})


func remove_selection() -> void:
	if not selected or tool != 0 or not is_editable(selected):
		return
	var piece := selected
	detach_piece(piece)
	record({"op":"remove","piece":piece})


func detach_piece(piece: Node3D) -> void:
	var key := house_region(piece)
	var building := piece.has_meta("family")
	if building:
		houses_by_region[key].erase(piece)
		houses.erase(piece)
	paths.erase(piece)
	piece.remove_from_group("build_piece")
	valley.remove_child(piece)
	if selected == piece:
		selected = null
	if building:
		dirty_region(key)
	mark_selection()


func restore_piece(piece: Node3D) -> void:
	valley.add_child(piece)
	piece.add_to_group("build_piece")
	if piece.has_meta("family"):
		houses.append(piece)
		register_house_region(piece)
		dirty_region(house_region(piece))
	elif kind_of(piece) == "path":
		paths.append(piece)


func remember_transform(piece: Node3D, previous: Transform3D) -> void:
	if is_instance_valid(piece) and not piece.transform.is_equal_approx(previous):
		record({"op":"pose","piece":piece,"before":previous})


func record(entry: Dictionary) -> void:
	history.append(entry)
	if history.size() > 24:
		var expired: Dictionary = history.pop_front()
		var old_piece := expired.piece as Node3D
		if expired.op == "remove" and is_instance_valid(old_piece) and not old_piece.is_inside_tree():
			old_piece.free()
	undo_button.disabled = false


func undo() -> void:
	finish_drag()
	if history.is_empty():
		return
	var action: Dictionary = history.pop_back()
	var piece := action.piece as Node3D
	match action.op:
		"add":
			detach_piece(piece)
			piece.queue_free()
		"remove":
			restore_piece(piece)
		"luxury":
			piece.set_meta("visual_luxury", action.before)
			dirty_region(house_region(piece))
			break_tier_cache()
			mark_selection()
		"pose":
			var previous: Transform3D = action.before
			var key := house_region(piece)
			piece.transform = previous
			if kind_of(piece) == "path":
				transform_path(piece,Vector2(piece.position.x,piece.position.z),piece.rotation.y)
			if piece.has_meta("family"):
				town_move_refresh(piece,key)
			mark_selection()
	undo_button.disabled = history.is_empty()
	wake_camera_renderer()


func finish_drag() -> void:
	if is_instance_valid(pending_drag):
		remember_transform(pending_drag, pending_transform)
	pending_drag = null


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and multitouch:
		finish_drag()
	if event is InputEventKey and event.pressed and not event.echo:
		if profiling and event.keycode == KEY_M:
			compare_imperial_material()
			return
		if profiling and event.keycode == KEY_N and imperial_villa_trial:
			imperial_villa_trial_enabled = not imperial_villa_trial_enabled
			refresh_imperial_villas()
			return
		if profiling and event.keycode == KEY_T and imperial_villa_trial_enabled:
			imperial_villa_bay_enabled = false
			imperial_villa_generated_enabled = not imperial_villa_generated_enabled
			refresh_imperial_villas()
			return
		if profiling and event.keycode == KEY_B and imperial_villa_trial_enabled:
			toggle_imperial_villa_bay()
			return
		if profiling and event.keycode == KEY_V:
			view_imperial_villa()
			return
		if (event.ctrl_pressed and event.keycode == KEY_Z):
			undo()
			return
		if event.keycode == KEY_ESCAPE and placement >= 0:
			select_tool(0)
			return
	if placement >= 0 and not multitouch:
		if event is InputEventMouseMotion and not held:
			update_placement(screen_ground(event.position))
		if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				confirm_placement(screen_ground(event.position))
			return
	super._unhandled_input(event)
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed and dragging_piece and is_instance_valid(selected):
			pending_drag = selected
			pending_transform = selected.transform
		elif not event.pressed:
			finish_drag()


func _exit_tree() -> void:
	for item in history:
		var piece := item.piece as Node3D
		if is_instance_valid(piece) and not piece.is_inside_tree():
			piece.free()
