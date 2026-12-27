extends Node3D

const Models = preload("res://modelos.gd")
const SLOPE := Vector3(0.3846154, 1.0, 0.9230769)
const HOME_FOCUS := Vector3(-0.78, 0.40, -0.75)
const HOME_ZOOM := 12.6
const SQUARE := Vector2(0.05, -0.05)
const BOUNDS := Rect2(-13, -10, 26, 20)

var model := Models.new()
var edit_bounds := BOUNDS
var camera: Camera3D
var focus := HOME_FOCUS
var houses: Array[Node3D] = []
var paths: Array[Node3D] = []
var selected: Node3D
var selection_ring: MeshInstance3D
var tool := 0
var held := false
var first := Vector2.ZERO
var last := Vector2.ZERO
var grab_offset := Vector2.ZERO
var dragging_piece := false
var stroke := PackedVector2Array()
var preview: MeshInstance3D
var hint: Label
var remove_button: Button
var edit_button: Button
var path_button: Button
var pan_button: Button
var touches := {}
var multitouch := false

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	if "--cidade" in args:
		model.free()
		get_tree().change_scene_to_file.call_deferred("res://cidade/cidade.tscn")
		return
	var artistic := "--praca-artesanal" in args
	add_child(model)
	model.artistic_square = artistic
	model.make_landscape()
	model.make_bridge()
	model.make_fountain(SQUARE)
	var plots := [Vector2(-3.40, -3.08), Vector2(0.30, -3.55), Vector2(3.11, -1.70), Vector2(2.69, 2.87), Vector2(-2.37, 2.80)]
	var rotations := [16, -15, -50, -144, 148]
	var labels := ["Casa de enxaimel", "Taverna", "Forja", "Casa do Pomar", "Cabana"]
	if artistic:
		plots = [Vector2(-3.37, -3.07), Vector2(0.21, -3.46), Vector2(3.38, -0.68)]
		rotations = [20, -13, -38]
		labels = ["Casa Azul", "Estalagem da Ponte", "Casa de Ervas"]
	for i in plots.size():
		var house := model.artisan_house(i) if artistic else model.house(i)
		house.position = model.ground(plots[i])
		house.rotation.y = deg_to_rad(rotations[i])
		house.set_meta("label", labels[i])
		house.set_meta("kind", "house")
		var shape := house.find_children("*", "CollisionShape3D", true, false)[0] as CollisionShape3D
		var bounds := (shape.shape as BoxShape3D).size
		house.set_meta("footprint", Vector2(bounds.x, bounds.z))
		model.update_house_contact(house)
		house.add_to_group("build_piece")
		houses.append(house)
	for points in [
		[Vector2(-5.52, 0.14), Vector2(-3.44, 0.20), Vector2(-1.66, 0.27), Vector2(0.17, 0.14), Vector2(1.75, 0.43), Vector2(3.30, 0.79), Vector2(5.20, 1.56)],
		[Vector2(-0.35, -0.70), Vector2(0.00, -1.49), Vector2(0.30, -2.25)],
		[Vector2(-0.90, 0.45), Vector2(-1.55, 1.40), Vector2(-2.05, 1.92)],
		[Vector2(-3.21, 0.04), Vector2(-3.51, -0.81), Vector2(-3.33, -1.88)],
		[Vector2(1.11, 0.45), Vector2(1.96, 1.12), Vector2(2.42, 1.72)],
		[Vector2(1.38, 0.02), Vector2(2.05, -0.59), Vector2(2.47, -0.90)]
	]:
		commit_path(PackedVector2Array(points))
	model.plaza(SQUARE)
	model.furnish_square()
	make_view()
	make_controls()
	if "--smoke" in args:
		await smoke()
	for arg in args:
		if arg.begins_with("--capture="):
			await capture(arg.trim_prefix("--capture="))

func make_view() -> void:
	var ambience := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("#364752")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#ced9ed")
	environment.ambient_light_energy = 0.54
	ambience.environment = environment
	add_child(ambience)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-33, -34, 0)
	sun.light_color = Color("#ffd4a4")
	sun.light_energy = 1.00
	sun.shadow_enabled = true
	sun.shadow_blur = 4.75
	sun.shadow_opacity = 0.80
	sun.directional_shadow_blend_splits = true
	sun.directional_shadow_max_distance = 30.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	add_child(sun)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = HOME_ZOOM
	camera.far = 70
	add_child(camera)
	update_view()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.93
	ring.outer_radius = 1.01
	ring.rings = 32
	ring.ring_segments = 6
	selection_ring = MeshInstance3D.new()
	selection_ring.mesh = ring
	selection_ring.material_override = model.material("#f2c96d")
	selection_ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	selection_ring.visible = false
	add_child(selection_ring)

func update_view() -> void:
	camera.position = focus + SLOPE * 28.0
	camera.look_at(focus)

func make_controls() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var title := Label.new()
	title.text = "Praça do Remanso" if model.artistic_square else "Vila do Remanso"
	title.position = Vector2(28, 18)
	title.add_theme_color_override("font_color", Color("#fff2ce"))
	title.add_theme_font_size_override("font_size", 28)
	layer.add_child(title)

	var footer := PanelContainer.new()
	layer.add_child(footer)
	footer.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	footer.offset_bottom = -22
	footer.grow_horizontal = Control.GROW_DIRECTION_BOTH
	footer.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#193834")
	style.set_corner_radius_all(13)
	style.content_margin_left = 10
	style.content_margin_right = 10
	style.content_margin_top = 8
	style.content_margin_bottom = 8
	footer.add_theme_stylebox_override("panel", style)
	var group := HBoxContainer.new()
	group.add_theme_constant_override("separation", 5)
	footer.add_child(group)
	edit_button = button(group, "Mover", func(): select_tool(0), true)
	path_button = button(group, "Caminho", func(): select_tool(1), true)
	pan_button = button(group, "Câmera", func(): select_tool(2), true)
	button(group, "Girar −", func(): rotate_piece(-5))
	button(group, "Girar +", func(): rotate_piece(5))
	remove_button = button(group, "Retirar", remove_selection)
	button(group, "−", func(): zoom(1.17))
	button(group, "+", func(): zoom(1.0 / 1.17))
	button(group, "Centralizar", center_camera)
	hint = Label.new()
	layer.add_child(hint)
	hint.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	hint.offset_top = -112
	hint.offset_bottom = -76
	hint.grow_horizontal = Control.GROW_DIRECTION_BOTH
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_color_override("font_color", Color("#fff2ce"))
	hint.add_theme_color_override("font_shadow_color", Color("#132421"))
	hint.add_theme_constant_override("shadow_offset_y", 2)
	select_tool(0)

func center_camera() -> void:
	focus = HOME_FOCUS
	camera.size = HOME_ZOOM
	zoom(1.0)
	update_view()

func button(group: HBoxContainer, caption: String, action: Callable, toggle := false) -> Button:
	var item := Button.new()
	item.text = caption
	item.toggle_mode = toggle
	item.focus_mode = Control.FOCUS_NONE
	item.custom_minimum_size = Vector2(54, 43)
	for state in ["normal", "hover", "pressed", "focus"]:
		var style := StyleBoxFlat.new()
		style.bg_color = Color({"normal":"#254941", "hover":"#365b48", "pressed":"#886a3e", "focus":"#365b48"}[state])
		style.set_corner_radius_all(8)
		style.content_margin_left = 12
		style.content_margin_right = 12
		item.add_theme_stylebox_override(state, style)
	item.pressed.connect(action)
	group.add_child(item)
	return item

func select_tool(index: int) -> void:
	stop_gesture()
	tool = index
	edit_button.set_pressed_no_signal(tool == 0)
	path_button.set_pressed_no_signal(tool == 1)
	pan_button.set_pressed_no_signal(tool == 2)
	hint.text = ["Arraste uma casa ou explore a vila", "Arraste no terreno para desenhar um caminho", "Arraste para explorar a vila"][tool]
	mark_selection()

func mark_selection() -> void:
	selection_ring.visible = selected != null and tool == 0
	remove_button.disabled = not selection_ring.visible
	if selection_ring.visible:
		var footprint: Vector2 = selected.get_meta("footprint")
		selection_ring.position = selected.position + Vector3.UP * (1.12 if kind_of(selected) == "bridge" else 0.19)
		selection_ring.rotation.y = selected.rotation.y
		selection_ring.scale = Vector3(maxf(0.28, footprint.x * 0.68), 1, maxf(0.28, footprint.y * 0.68))
		hint.text = "%s · arraste para mover" % selected.get_meta("label")
	elif tool == 0:
		hint.text = "Arraste uma peça ou explore a vila"

func rotate_piece(degrees: float) -> void:
	if not selected or tool != 0 or kind_of(selected) == "bridge":
		return
	var point := Vector2(selected.position.x, selected.position.z)
	var angle := selected.rotation.y + deg_to_rad(degrees)
	if kind_of(selected) == "path":
		transform_path(selected, point, angle)
	elif can_place(selected, point, angle):
		selected.rotation.y = angle
		if kind_of(selected) == "yard":
			model.reshape_plaza(selected)
		elif kind_of(selected) == "house":
			model.update_house_contact(selected)
	mark_selection()

func remove_selection() -> void:
	if not selected or tool != 0:
		return
	paths.erase(selected)
	houses.erase(selected)
	selected.remove_from_group("build_piece")
	selected.hide()
	selected.queue_free()
	selected = null
	mark_selection()

func zoom(factor: float) -> void:
	camera.size = clampf(camera.size * factor, 8, 29)
	model.set_landscape_lod(camera.size >= 27, camera.size >= 10.7)

func screen_ground(pixel: Vector2) -> Vector2:
	var origin := camera.project_ray_origin(pixel)
	var direction := camera.project_ray_normal(pixel)
	var low := 0.0
	var high := camera.far
	for iteration in 20:
		var middle := (low + high) * 0.5
		var point := origin + direction * middle
		if point.y > model.height_at(Vector2(point.x, point.z)):
			low = middle
		else:
			high = middle
	var hit := origin + direction * (low + high) * 0.5
	return Vector2(hit.x, hit.z)

func pick(pixel: Vector2) -> Node3D:
	var origin := camera.project_ray_origin(pixel)
	var query := PhysicsRayQueryParameters3D.create(origin, origin + camera.project_ray_normal(pixel) * camera.far)
	var impact := get_world_3d().direct_space_state.intersect_ray(query)
	if impact.is_empty():
		return null
	var collider := impact.collider as Node3D
	return collider.get_meta("piece", collider.get_parent())

func kind_of(piece: Node3D) -> String:
	return piece.get_meta("kind")

func move_piece(piece: Node3D, at: Vector2) -> bool:
	var kind := kind_of(piece)
	if kind == "bridge":
		if not edit_bounds.grow(-1.2).has_point(Vector2(model.river_x(at.y), at.y)):
			return false
		piece.position = Vector3(model.river_x(at.y), 0, at.y)
		piece.scale.x = (model.river_width(at.y) + 0.79) / float(piece.get_meta("bridge_span"))
	elif kind == "path":
		if not transform_path(piece, at, piece.rotation.y):
			return false
	else:
		if not can_place(piece, at, piece.rotation.y):
			return false
		piece.position = model.ground(at)
		if kind == "yard":
			model.reshape_plaza(piece)
		elif kind == "house":
			model.update_house_contact(piece)
	mark_selection()
	return true

func footprint_polygon(piece: Node3D, center: Vector2, angle: float) -> PackedVector2Array:
	var size: Vector2 = piece.get_meta("footprint") * 0.5
	var corners := PackedVector2Array()
	for corner: Vector2 in [Vector2(-1,-1), Vector2(1,-1), Vector2(1,1), Vector2(-1,1)]:
		corners.append(center + (corner * size).rotated(-angle))
	return corners

func can_place(piece: Node3D, center: Vector2, angle: float) -> bool:
	var points := footprint_polygon(piece, center, angle)
	var kind := kind_of(piece)
	var lowest := model.height_at(center)
	var highest := lowest
	for point in points:
		if not on_land(point, 0.21):
			return false
		var elevation := model.height_at(point)
		lowest = minf(lowest, elevation)
		highest = maxf(highest, elevation)
	if highest - lowest > (0.49 if kind == "steps" else 0.39):
		return false
	for other: Node3D in get_tree().get_nodes_in_group("build_piece"):
		var other_kind := kind_of(other)
		if other == piece or other_kind in ["bridge", "path", "yard"] or kind == "yard":
			continue
		var at := Vector2(other.position.x, other.position.z)
		var area := footprint_polygon(other, at, other.rotation.y)
		if not Geometry2D.intersect_polygons(points, area).is_empty():
			return false
	return true

func on_land(point: Vector2, clearance: float) -> bool:
	return edit_bounds.has_point(point) and model.river_distance(point) >= model.river_width(point.y) + clearance

func smooth_path(samples: PackedVector2Array) -> PackedVector2Array:
	var result := PackedVector2Array()
	if samples.size() < 2:
		return result
	for i in range(samples.size() - 1):
		var before := samples[maxi(0, i - 1)]
		var start := samples[i]
		var finish := samples[i + 1]
		var after := samples[mini(samples.size() - 1, i + 2)]
		var steps := maxi(2, ceili(start.distance_to(finish) / 0.15))
		for step in steps:
			result.append(start.cubic_interpolate(finish, before, after, float(step) / steps))
	result.append(samples[-1])
	return result

func commit_path(samples: PackedVector2Array) -> void:
	var points := smooth_path(samples)
	if points.size() < 2:
		return
	for point in points:
		if not on_land(point, -0.03):
			return
	var road := Node3D.new()
	model.add_child(road)
	road.position = model.ground(points[points.size() / 2])
	var center := Vector2(road.position.x, road.position.z)
	var offsets := PackedVector2Array()
	for point in points:
		offsets.append(point - center)
	road.set_meta("points", offsets)
	road.set_meta("kind", "path")
	road.set_meta("label", "Caminho")
	road.set_meta("footprint", Vector2(0.95, 0.95))
	road.add_to_group("build_piece")
	build_path_mesh(road, points)
	paths.append(road)

func transform_path(road: Node3D, center: Vector2, angle: float) -> bool:
	var points := PackedVector2Array()
	for offset: Vector2 in road.get_meta("points"):
		var point := center + offset.rotated(-angle)
		if not on_land(point, 0.05):
			return false
		points.append(point)
	for child in road.get_children():
		road.remove_child(child)
		child.queue_free()
	road.position = model.ground(center)
	road.rotation.y = angle
	build_path_mesh(road, points)
	return true

func build_path_mesh(road: Node3D, points: PackedVector2Array) -> void:
	var mesh := model.path(points)
	mesh.reparent(road, true)
	mesh.create_trimesh_collision()
	var body := mesh.get_child(0) as StaticBody3D
	body.set_meta("piece", road)

func stop_gesture() -> void:
	held = false
	dragging_piece = false
	stroke.clear()
	if is_instance_valid(preview):
		preview.queue_free()
		preview = null

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed:
			touches[event.index] = event.position
			if touches.size() >= 2:
				multitouch = true
				stop_gesture()
		else:
			touches.erase(event.index)
			if touches.is_empty() and multitouch:
				# Let the emulated mouse release pass while the drag remains blocked.
				set_deferred("multitouch", false)
	elif event is InputEventScreenDrag and touches.has(event.index):
		var previous: Vector2 = touches[event.index]
		touches[event.index] = event.position
		if multitouch and touches.size() == 2:
			var other_index: int = touches.keys()[0] if touches.keys()[1] == event.index else touches.keys()[1]
			var other: Vector2 = touches[other_index]
			var separation := previous.distance_to(other)
			var current: float = event.position.distance_to(other)
			if minf(separation, current) > 12:
				zoom(separation / current)
			pan((previous + other) * 0.5, (event.position + other) * 0.5)

func pan(from: Vector2, to: Vector2) -> void:
	var delta := screen_ground(from) - screen_ground(to)
	focus.x = clampf(focus.x + delta.x, -15, 15)
	focus.z = clampf(focus.z + delta.y, -12, 12)
	update_view()

func _unhandled_input(event: InputEvent) -> void:
	if multitouch:
		return
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			zoom(0.88)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			zoom(1.0 / 0.88)
		elif event.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT, MOUSE_BUTTON_MIDDLE]:
			if event.pressed:
				stop_gesture()
				held = true
				first = event.position
				last = first
				if event.button_index == MOUSE_BUTTON_LEFT and tool == 1:
					stroke.append(screen_ground(first))
				elif event.button_index == MOUSE_BUTTON_LEFT and tool == 0:
					selected = pick(first)
					dragging_piece = selected != null
					if dragging_piece:
						grab_offset = Vector2(selected.position.x, selected.position.z) - screen_ground(first)
					mark_selection()
			elif held:
				commit_path(stroke)
				stop_gesture()
	elif event is InputEventMouseMotion and held:
		if dragging_piece:
			if first.distance_to(event.position) > 5.0:
				move_piece(selected, screen_ground(event.position) + grab_offset)
		elif not stroke.is_empty():
			var point := screen_ground(event.position)
			if edit_bounds.has_point(point) and point.distance_to(stroke[-1]) > 0.3 and stroke.size() < 180:
				stroke.append(point)
				if is_instance_valid(preview):
					preview.queue_free()
				preview = model.path(smooth_path(stroke), true)
		else:
			pan(last, event.position)
		last = event.position
	elif event is InputEventKey and event.pressed:
		if event.keycode == KEY_Q:
			rotate_piece(-2)
		elif event.keycode == KEY_E:
			rotate_piece(2)
		elif event.keycode == KEY_DELETE and not event.echo:
			remove_selection()
		elif OS.is_debug_build() and not event.echo:
			if model.timber_material == null:
				return
			if event.keycode == KEY_N:
				model.timber_material.normal_enabled = not model.timber_material.normal_enabled
			elif event.keycode == KEY_O:
				model.timber_material.ao_enabled = not model.timber_material.ao_enabled

func smoke() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	var failures := []
	if houses.size() != (3 if model.artistic_square else 5):
		failures.append("house count")
	if absf(camera.global_basis.z.normalized().y - sin(deg_to_rad(45))) > 0.001:
		failures.append("camera elevation")
	zoom(3)
	if not model.trees_far.visible or model.trees_near.visible or (not model.artistic_square and not model.timber_far.visible):
		failures.append("tree LOD at distance")
	zoom(HOME_ZOOM / camera.size)
	if not model.trees_near.visible or model.trees_far.visible or (not model.artistic_square and not model.timber_near.visible):
		failures.append("tree LOD at village zoom")
	if model.artistic_square:
		zoom(8.0 / camera.size)
		if not model.blue_house_lods[0].visible or model.blue_house_lods[1].visible or model.blue_house_lods[2].visible:
			failures.append("house LOD at close zoom")
		zoom(22.0 / camera.size)
		if model.blue_house_lods[0].visible or not model.blue_house_lods[1].visible or model.blue_house_lods[2].visible:
			failures.append("house LOD at intermediate zoom")
		zoom(HOME_ZOOM / camera.size)
	var house := houses[0]
	var center := camera.unproject_position(house.position + Vector3.UP)
	if pick(center) != house:
		failures.append("house picking")
	var start := house.position
	var next := Vector2(-2.80, -6.55)
	if model.artistic_square:
		for x in range(-7, 4):
			for z in range(-8, 5):
				var candidate := Vector2(x + 0.17, z + 0.33)
				if can_place(house, candidate, house.rotation.y) and can_place(house, candidate, house.rotation.y + deg_to_rad(13.7)):
					next = candidate
					break
			if next != Vector2(-2.80, -6.55):
				break
	selected = house
	if not move_piece(house, next) or house.position.is_equal_approx(start):
		failures.append("continuous placement")
	if move_piece(house, Vector2(model.river_x(0), 0)):
		failures.append("river placement")
	var previous := house.rotation.y
	rotate_piece(13.7)
	if absf(house.rotation.y - previous - deg_to_rad(13.7)) > 0.001:
		failures.append("continuous rotation")
	var road_count := paths.size()
	commit_path(PackedVector2Array([Vector2(5.4, 5.1), Vector2(5.9, 5.7), Vector2(7.8, 5.25)]))
	if paths.size() != road_count + 1:
		failures.append("curve creation")
	commit_path(PackedVector2Array([Vector2(-10, 4), Vector2(-4, 4)]))
	if paths.size() != road_count + 1:
		failures.append("water crossing validation")
	var types := {}
	for piece: Node3D in get_tree().get_nodes_in_group("build_piece"):
		types[piece.get_meta("label")] = piece
	for label in ["Horta", "Muro baixo", "Escada", "Fonte", "Cerca", "Pátio de pedra", "Vaso de flores"]:
		if not types.has(label):
			failures.append("missing editable " + label)
			continue
		var piece: Node3D = types[label]
		if not move_piece(piece, Vector2(2.0, 6.90)) or move_piece(piece, Vector2(model.river_x(3.0), 3.0)):
			failures.append("terrain validation " + label)
		selected = piece
		remove_selection()
	var bridge: Node3D = types["Ponte de pedra"]
	if not move_piece(bridge, Vector2(0.0, -4.0)) or not is_equal_approx(bridge.position.x, model.river_x(-4.0)):
		failures.append("bridge centering")
	var road := paths.back() as Node3D
	if not move_piece(road, Vector2(2.5, 6.2)) or move_piece(road, Vector2(model.river_x(4.0), 4.0)):
		failures.append("curved path editing")
	if model.artistic_square:
		selected = house
		remove_selection()
		await get_tree().process_frame
		zoom(3)
	print("Remanso 3D smoke: ", "PASS" if failures.is_empty() else failures)
	get_tree().quit(0 if failures.is_empty() else 1)

func capture(destination: String) -> void:
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	var error := image.save_png(destination)
	print("capture ", destination, " ", image.get_size(), " status=", error)
	get_tree().quit(error)



