extends Node3D

const HOUSE_SOURCE := preload("res://arte/casa-azul-entrada.png")
const TREE_SOURCE := preload("res://arte/carvalho-entrada.png")
const FINISHED := "res://arte/casa-azul-acabada.glb"
const FILES := [
	"res://arte/reconstrucao-bruta.glb",
	"res://arte/casa-azul-lods.glb",
	"res://arte/casa-azul-quatro-vistas.glb",
	"res://arte/carvalho.glb",
]
const CAPTIONS := [
	"Atlas refinado · próximo",
	"Mesmo atlas · intermediário",
	"Mesmo atlas · distante",
	"TripoSR · malha bruta",
	"Atlas antes do acabamento",
	"Interseção de quatro silhuetas",
	"Carvalho · malha fechada",
]
const MULTIVIEW_SOURCE := preload("res://arte/casa-azul-vistas.png")
const STREET_AZIMUTH := PI * 0.5

var subjects: Array[Node3D] = []
var active := 0
var camera: Camera3D
var heading := STREET_AZIMUTH
var elevation := 0.44
var summary: Label
var views: Array[Button] = []
var reference: TextureRect
var drag := false

func _ready() -> void:
	read_levels(FINISHED, ["Proximo", "Medio", "Distante"])
	add_subject((load(FILES[0]) as PackedScene).instantiate())
	read_levels(FILES[1], ["Proximo"])
	var multiview := (load(FILES[2]) as PackedScene).instantiate() as Node3D
	multiview.rotation.y = PI * 0.5
	add_subject(multiview)
	add_subject((load(FILES[3]) as PackedScene).instantiate())

	var sky := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("#1d292e")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#e2ebff")
	environment.ambient_light_energy = 0.68
	sky.environment = environment
	add_child(sky)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-55, -52, 0)
	sun.light_color = Color("#ffe1c3")
	sun.light_energy = 0.88
	sun.shadow_enabled = true
	sun.shadow_blur = 4.0
	sun.shadow_opacity = 0.66
	add_child(sun)

	var base := MeshInstance3D.new()
	var surface := PlaneMesh.new()
	surface.size = Vector2(64, 64)
	base.mesh = surface
	var floor_material := StandardMaterial3D.new()
	floor_material.albedo_color = Color("#27373a")
	floor_material.roughness = 1.0
	base.material_override = floor_material
	base.position.y = -0.022
	add_child(base)

	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 4.4
	add_child(camera)

	build_controls()
	set_view(0)
	frame_subject()

func read_levels(path: String, labels: Array[String]) -> void:
	var combined := (load(path) as PackedScene).instantiate()
	for label in labels:
		var mesh := combined.find_child(label, true, false) as MeshInstance3D
		mesh.owner = null
		combined.remove_child(mesh)
		add_subject(mesh)
	combined.free()

func add_subject(subject: Node3D) -> void:
	add_child(subject)
	var mesh := mesh_of(subject)
	var bounds := mesh.mesh.get_aabb()
	subject.scale = Vector3.ONE * (2.70 / bounds.size.y)
	subject.position.y = -bounds.position.y * subject.scale.y
	subject.hide()
	subjects.append(subject)

func mesh_of(subject: Node3D) -> MeshInstance3D:
	if subject is MeshInstance3D:
		return subject
	return subject.find_children("*", "MeshInstance3D", true, false)[0]

func frame_subject() -> void:
	var direction := Vector3(sin(heading) * cos(elevation), sin(elevation), cos(heading) * cos(elevation))
	var center := Vector3(0, 1.36, 0)
	camera.position = center + direction * 10.0
	camera.look_at(center)
	camera.h_offset = -0.78

func set_view(index: int) -> void:
	subjects[active].hide()
	active = index
	subjects[active].show()
	reference.texture = TREE_SOURCE if active == 6 else HOUSE_SOURCE
	if active == 5:
		reference.texture = MULTIVIEW_SOURCE
	var mesh_node := mesh_of(subjects[active])
	var total := mesh_node.mesh.get_faces().size() / 3
	summary.text = "%s  ·  %s triângulos" % [CAPTIONS[active], total]
	for number in views.size():
		views[number].set_pressed_no_signal(number == active)

func build_controls() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)
	var header := Label.new()
	header.text = "Remanso · Prova de arte 3D"
	header.position = Vector2(32, 24)
	header.add_theme_font_size_override("font_size", 28)
	canvas.add_child(header)

	var source_heading := Label.new()
	source_heading.text = "Imagem de entrada"
	source_heading.position = Vector2(32, 122)
	source_heading.add_theme_font_size_override("font_size", 18)
	canvas.add_child(source_heading)
	reference = TextureRect.new()
	reference.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	reference.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	reference.mouse_filter = Control.MOUSE_FILTER_IGNORE
	canvas.add_child(reference)
	reference.position = Vector2(24, 155)
	reference.size = Vector2(304, 341)
	reference.texture = HOUSE_SOURCE

	summary = Label.new()
	canvas.add_child(summary)
	summary.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	summary.offset_top = -120
	summary.offset_bottom = -87
	summary.grow_horizontal = Control.GROW_DIRECTION_BOTH
	summary.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	summary.add_theme_color_override("font_color", Color("#efe0bf"))

	var controls := HBoxContainer.new()
	canvas.add_child(controls)
	controls.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	controls.offset_bottom = -29
	controls.grow_horizontal = Control.GROW_DIRECTION_BOTH
	controls.grow_vertical = Control.GROW_DIRECTION_BEGIN
	controls.add_theme_constant_override("separation", 7)
	for index in CAPTIONS.size():
		var label: String = ["10 mil", "5 mil", "3 mil", "Bruto", "Sem retoque", "4 vistas", "Carvalho"][index]
		views.append(make_button(controls, label, set_view.bind(index), true))
	make_button(controls, "Frente", show_front)
	make_button(controls, "Verso", show_back)

func show_front() -> void:
	heading = STREET_AZIMUTH
	elevation = 0.44
	frame_subject()

func show_back() -> void:
	heading = STREET_AZIMUTH + PI
	elevation = 0.44
	frame_subject()

func make_button(row: HBoxContainer, label: String, action: Callable, toggle := false) -> Button:
	var control := Button.new()
	control.text = label
	control.toggle_mode = toggle
	control.focus_mode = Control.FOCUS_NONE
	control.custom_minimum_size = Vector2(105, 45)
	for state in ["normal", "hover", "pressed"]:
		var style := StyleBoxFlat.new()
		style.bg_color = Color({"normal":"#29413e", "hover":"#3e5c52", "pressed":"#866742"}[state])
		style.set_corner_radius_all(8)
		control.add_theme_stylebox_override(state, style)
	control.pressed.connect(action)
	row.add_child(control)
	return control

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			drag = event.pressed
		elif event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			var factor := 0.9 if event.button_index == MOUSE_BUTTON_WHEEL_UP else 1.1
			camera.size = clampf(camera.size * factor, 2.8, 6.8)
	elif event is InputEventMouseMotion and drag:
		heading -= event.relative.x * 0.008
		elevation = clampf(elevation + event.relative.y * 0.006, 0.15, 1.18)
		frame_subject()
