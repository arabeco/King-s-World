extends Node2D

var backdrop: Texture2D = preload("res://vale.webp")
var atlas: Texture2D = preload("res://pecas.webp")
var scene: Dictionary
var pieces: Array
var center := Vector2(650, 454)
var zoom := 1.0
var fingers: Dictionary = {}
var mouse_down := false
var frame := 0
var samples := PackedFloat64Array()
var last_presented := 0
var benchmarking := false
var scenario := preload("res://loads.gd")
var setup: Dictionary
var regional
var count := 0
var warm := false
var hits_at_start := 0
var builds_at_start := 0

func _ready() -> void:
	scene = JSON.parse_string(FileAccess.get_file_as_string("res://cena.json"))
	pieces = scene.objects
	pieces.sort_custom(func(a, b): return a.y < b.y)
	get_viewport().size_changed.connect(queue_redraw)
	benchmarking = "--benchmark" in OS.get_cmdline_user_args()
	setup = JSON.parse_string(FileAccess.get_file_as_string("res://cargas.json"))
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--carga="):
			count = int(arg.substr(8))
	regional = scenario.new(count, setup)
	OS.low_processor_usage_mode = not benchmarking
	set_process(benchmarking)
	queue_redraw()
	if "--smoke" in OS.get_cmdline_user_args():
		print("Vila carregada: ", pieces.size(), " pecas")
		get_tree().quit()

func _draw() -> void:
	var view := get_viewport_rect()
	var origin := view.size / 2 - center * zoom
	var objects := pieces
	if benchmarking and count > 0:
		objects = []
		for cell in regional.visible(center, zoom, view.size):
			var target := Rect2(origin + Vector2(cell.x, cell.y) * zoom, Vector2(setup.regionWidth, setup.regionHeight) * zoom)
			if target.intersects(view):
				draw_texture_rect(backdrop, target, false)
			objects.append_array(cell.pieces)
		objects.sort_custom(func(a, b): return a.y < b.y)
	else:
		draw_texture_rect(backdrop, Rect2(origin, backdrop.get_size() * zoom), false)
	var shadow: Array = scene.regions.shadow
	var source := Rect2(shadow[0], shadow[1], shadow[2], shadow[3])
	for data in objects:
		var width := float(scene.regions[data.kind][4]) * float(data.scale)
		var position_at := origin + Vector2(data.x - width * 0.34, data.y - width * 0.15) * zoom
		var target := Rect2(position_at, Vector2(width * 0.92, width * 0.39) * zoom)
		if target.intersects(view):
			draw_texture_rect_region(atlas, target, source, Color(1, 1, 1, 0.92))
	for data in objects:
		var region: Array = scene.regions[data.kind]
		var width := float(region[4]) * float(data.scale)
		var height := width * float(region[3]) / float(region[2])
		var at := origin + Vector2(data.x - width / 2, data.y - height * 0.86) * zoom
		var target := Rect2(at, Vector2(width, height) * zoom)
		if target.intersects(view):
			draw_texture_rect_region(atlas, target, Rect2(region[0], region[1], region[2], region[3]))

func _process(_delta: float) -> void:
	var now := Time.get_ticks_usec()
	if last_presented > 0:
		samples.push_back((now - last_presented) / 1000.0)
	last_presented = now
	if frame >= int(setup.frames):
		print(JSON.stringify({"engine":"Godot 2D Compatibility","gpu":RenderingServer.get_video_adapter_name(),
			"size":count,"warm":warm,"raster":[get_viewport_rect().size.x,get_viewport_rect().size.y],
			"regionBuilds":regional.builds-builds_at_start,"regionHits":regional.hits-hits_at_start,"peakRegions":regional.peak,
			"godotStaticBytes":Performance.get_monitor(Performance.MEMORY_STATIC),"intervalMs":samples}))
		if warm:
			get_tree().quit()
			return
		warm = true
		hits_at_start = regional.hits
		builds_at_start = regional.builds
		frame = 0
		samples.clear()
		last_presented = 0
	var next: Vector3 = regional.camera(frame)
	center = Vector2(next.x, next.y)
	zoom = next.z
	frame += 1
	queue_redraw()

func zoom_at(before: Vector2, after: Vector2, factor: float) -> void:
	var half := get_viewport_rect().size / 2
	var focal := center + (before - half) / zoom
	zoom = clampf(zoom * factor, 0.56, 2.6)
	center = focal - (after - half) / zoom

func _input(event: InputEvent) -> void:
	if benchmarking:
		return
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			mouse_down = event.pressed
		elif event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			zoom_at(event.position, event.position, 1.16 if event.button_index == MOUSE_BUTTON_WHEEL_UP else 1 / 1.16)
			queue_redraw()
	elif event is InputEventMouseMotion and mouse_down:
		center -= event.relative / zoom
		queue_redraw()
	elif event is InputEventScreenTouch:
		if event.pressed:
			fingers[event.index] = event.position
		else:
			fingers.erase(event.index)
	elif event is InputEventScreenDrag and fingers.has(event.index):
		var prior: Vector2 = fingers[event.index]
		var position_now: Vector2 = event.position
		fingers[event.index] = position_now
		var others := fingers.keys()
		others.erase(event.index)
		if others.is_empty():
			center -= (position_now - prior) / zoom
		else:
			var other: Vector2 = fingers[others[0]]
			zoom_at(prior.lerp(other, 0.5), position_now.lerp(other, 0.5), position_now.distance_to(other) / maxf(1, prior.distance_to(other)))
		queue_redraw()
