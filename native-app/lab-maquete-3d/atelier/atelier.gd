extends "res://maquete.gd"

const Workshop = preload("res://atelier/materiais.gd")
const MODELLED = preload("res://atelier/arte/casa-modelada.glb")
const AUTHOR_PATH := "res://atelier/arte/casa-azul-autoral.glb"
const GENERATED = preload("res://architecture/praca/casa-azul.glb")
const STUDIO_CENTER := Vector3(-0.55, 0.72, 0.10)
const STUDIO_ZOOM := 11.7
const HOUSE_AT := Vector2(-0.40, -1.42)
const MODEL_HEIGHT := 3.14

var subject: Node3D
var reconstructed: Node3D
var modelled: Node3D
var versions: Array[Node3D] = []
var version_buttons: Array[Button] = []
var third_version := false
var workshop: Workshop

func _ready() -> void:
	third_version = "--tres-casas" in OS.get_cmdline_user_args()
	model.free()
	workshop = Workshop.new()
	model = workshop
	add_child(model)
	edit_bounds = Rect2(-12, -8, 24, 16)
	workshop.make_workshop_ground()
	workshop.workshop_bridge(1.68)
	for route in [
		[Vector2(-10.6,2.61), Vector2(-8.8,2.49), Vector2(-7.44,1.68)],
		[Vector2(-3.36,1.68), Vector2(-2.25,1.63),Vector2(-0.2,1.62),Vector2(1.45,1.59),Vector2(2.9,0.11),Vector2(3.8,-1.6)],
		[Vector2(-0.8,0.0),Vector2(-0.8,0.8),Vector2(-0.28,1.7)],
	]:
		commit_path(PackedVector2Array(route))
	model.plaza(Vector2(0.90,1.64))
	workshop.workshop_fountain(Vector2(1.27, 1.64))
	model.make_wall(Vector2(2.16,3.7), 2.0, 0.27)
	model.make_wall(Vector2(-2.46,-1.57), 1.30, 1.10)
	model.make_border_garden(Vector2(2.9,0.80), 1.15, 0.26)
	workshop.workshop_grove()
	subject = Node3D.new()
	model.add_child(subject)
	subject.position = model.ground(HOUSE_AT)
	subject.rotation.y = deg_to_rad(-16.5)
	model.register_piece(subject, "Casa de ardósia", Vector2(2.23, 2.65), 2.96, "house")
	houses.append(subject)
	reconstructed = GENERATED.instantiate()
	modelled = MODELLED.instantiate()
	subject.add_child(reconstructed)
	subject.add_child(modelled)
	fit_reconstructed()
	fit_modelled()
	versions.assign([reconstructed,modelled])
	if third_version:
		var authored := (load(AUTHOR_PATH) as PackedScene).instantiate() as Node3D
		subject.add_child(authored)
		fit_authored(authored)
		versions.append(authored)
	model.update_house_contact(subject)
	make_view()
	center_camera()
	make_controls()
	set_house(versions.size()-1)
	if "--atelier-smoke" in OS.get_cmdline_user_args():
		await verify_comparison()

func fit_reconstructed() -> void:
	var near := reconstructed.find_child("Proximo",true,false) as MeshInstance3D
	for label in ["Medio","Distante"]:
		(reconstructed.find_child(label,true,false) as Node3D).hide()
	var box := near.mesh.get_aabb()
	var ratio := MODEL_HEIGHT / box.size.y
	reconstructed.scale = Vector3.ONE * ratio
	reconstructed.position.y = -box.position.y * ratio - 0.04
	reconstructed.rotation.y = -PI * 0.5

func fit_modelled() -> void:
	var top := -INF
	for node in modelled.find_children("*","MeshInstance3D",true,false):
		var mesh := node as MeshInstance3D
		var bounds: AABB = (modelled.global_transform.affine_inverse() * mesh.global_transform) * mesh.mesh.get_aabb()
		top = maxf(top, bounds.end.y)
	var ratio := MODEL_HEIGHT / top
	modelled.scale = Vector3.ONE * ratio
	var plinth := Node3D.new()
	modelled.add_child(plinth)
	for row in 2:
		for side in [-1,1]:
			for column in 6:
				var z := (column-2.5) * 1.0 + (0.08 if row else 0.0)
				model.box(plinth,Vector3(side*1.99,0.13+row*0.25,z),Vector3(0.22,0.245,0.97),["#b5a68c","#a59984","#938773"][(row+column)%3])
			for column in 4:
				var x := (column-1.5) + (0.06 if row else 0.0)
				model.box(plinth,Vector3(x,0.13+row*0.25,side*2.99),Vector3(0.98,0.245,0.21),["#a59984","#b5a68c","#a79479"][(row+column)%3])
	for stair in 3:
		model.box(plinth, Vector3(-1.0,0.08*(3-stair),3.16+0.21*stair),Vector3(1.36,0.16*(3-stair),0.26),"#b5a68c")
	var front := 3.14
	model.box(plinth, Vector3(0,4.82,front), Vector3(0.14,2.44,0.14), "#69503d")
	for side in [-1,1]:
		model.beam(plinth, Vector3(side*0.76,3.63,front), Vector3(0,4.78,front), 0.106, "#785641")
		model.box(plinth, Vector3(side*1.97,2.07,front), Vector3(0.13,3.16,0.13), "#69503d")
	for row in 7:
		var at := Vector3(-0.98,5.46+row*0.23,-1.67)
		model.box(plinth,at,Vector3(0.62,0.22,0.69),["#a59984","#938773","#b5a68c"][row%3])
	model.box(plinth,Vector3(-0.98,7.01,-1.67),Vector3(0.73,0.17,0.78),"#a79479")
	model.box(plinth,Vector3(-0.98,7.10,-1.67),Vector3(0.49,0.06,0.54),"#583f31")
	model.fuse(plinth)

func fit_authored(authored: Node3D) -> void:
	var bounds := AABB()
	var first := true
	for node in authored.find_children("*","MeshInstance3D",true,false):
		var piece := node as MeshInstance3D
		var local_box: AABB = authored.global_transform.affine_inverse() * piece.global_transform * piece.mesh.get_aabb()
		bounds = local_box if first else bounds.merge(local_box)
		first = false
	var ratio := MODEL_HEIGHT / bounds.size.y
	authored.scale = Vector3.ONE * ratio
	authored.position.y = -bounds.position.y * ratio - .025

func center_camera() -> void:
	focus = STUDIO_CENTER
	camera.size = STUDIO_ZOOM
	update_view()

func zoom(factor: float) -> void:
	camera.size = clampf(camera.size * factor, 4.6, 21.0)

func make_controls() -> void:
	super.make_controls()
	var layer := get_children().filter(func(node: Node) -> bool: return node is CanvasLayer)[0] as CanvasLayer
	(layer.get_child(0) as Label).text = "Ateliê do Remanso"
	var tabs := HBoxContainer.new()
	layer.add_child(tabs)
	tabs.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	tabs.offset_right = -24
	tabs.offset_top = 18
	tabs.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	var names := ["Reconstruída", "Modular" if third_version else "Modelada", "Blender"]
	for index in versions.size():
		version_buttons.append(button(tabs,names[index],set_house.bind(index),true))
	button(tabs,"Fachada",focus_house)
	button(tabs,"Conjunto",center_camera)

func focus_house() -> void:
	focus = subject.position + Vector3.UP * 1.32
	camera.size = 5.70
	update_view()

func set_house(index: int) -> void:
	for i in versions.size():
		versions[i].visible = i == index
		version_buttons[i].set_pressed_no_signal(i == index)
	if OS.has_feature("web"):
		JavaScriptBridge.get_interface("window").remansoAtelier = ["reconstruida", "modelada", "blender"][index]

func remove_selection() -> void:
	if selected != subject:
		super.remove_selection()

func verify_comparison() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	var failures := []
	focus_house()
	var before := camera.global_transform
	set_house(0)
	if modelled.visible or not reconstructed.visible or not camera.global_transform.is_equal_approx(before):
		failures.append("comparacao alinhada")
	set_house(versions.size()-1)
	if third_version and (versions.size() != 3 or not versions[2].visible or versions[0].visible or versions[1].visible):
		failures.append("terceiro modelo independente")
	var pixel := camera.unproject_position(subject.position + Vector3.UP)
	if pick(pixel) != subject:
		failures.append("selecionar casa")
	selected = subject
	var previous_angle := subject.rotation.y
	rotate_piece(13.0)
	if is_equal_approx(previous_angle, subject.rotation.y):
		failures.append("girar casa")
	if not move_piece(subject, Vector2(-0.20,-0.95)):
		failures.append("mover casa")
	var after := subject.transform
	set_house(0)
	if not subject.transform.is_equal_approx(after):
		failures.append("mesmo lote depois da troca")
	print("ATELIER: ", "PASS" if failures.is_empty() else failures)
	get_tree().quit(0 if failures.is_empty() else 1)

func mark_selection() -> void:
	super.mark_selection()
	if selected == subject:
		remove_button.disabled = true
