extends Node3D

const Terrain = preload("res://cidade/campanha_terreno.gd")
const ARCH = preload("res://architecture/cidade/luxo-autoral.glb")
const NATURE = preload("res://architecture/cidade/vale-autoral.glb")
const HOUSE = preload("res://architecture/cidade/residencia-imperial-corpo-avancado.glb")
const GROUND_SHADER = preload("res://shaders/campanha-solo.gdshader")
const WATER_SHADER = preload("res://shaders/campanha-rio.gdshader")
const MATERIALS := "res://architecture/cidade/residencia-imperial-atlas-gerado.webp"
const PROJECTION := Vector3(1.,.81649658,1.)
const EDITOR_PARENT := "kw-campanha-3d"
var camera: Camera3D
var valley: Terrain
var meshes := {}
var regions := {}
var pieces: Array = []
var landscape_key := ""
var landscape_seed := ""
var ground_key := ""
var ground_use: ImageTexture
var undergrowth: Node3D
var render_size := 66
var detail_level := 1
var browser: JavaScriptObject
var terrain_receive: JavaScriptObject
var camera_receive: JavaScriptObject
var pick_receive: JavaScriptObject
var atlas_receive: JavaScriptObject
var land_receive: JavaScriptObject
var project_receive: JavaScriptObject
var settle_timer: Timer
var ready_frame := false
var largo := false
var hybrid := false
var sprite_atlas: ImageTexture
var sprite_pixels: Image
var sun: DirectionalLight3D
var sky: WorldEnvironment

func _ready() -> void:
	if not OS.has_feature("web"):
		return
	browser = JavaScriptBridge.get_interface("window")
	if str(browser.location.search)=="?comparacao=1":
		get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	terrain_receive = JavaScriptBridge.create_callback(receive_scene)
	camera_receive = JavaScriptBridge.create_callback(receive_camera)
	pick_receive = JavaScriptBridge.create_callback(pick_piece)
	atlas_receive = JavaScriptBridge.create_callback(receive_atlas)
	land_receive = JavaScriptBridge.create_callback(pick_ground)
	project_receive = JavaScriptBridge.create_callback(project_ground)
	browser.kwCampaignScene = terrain_receive
	browser.kwCampaignCamera = camera_receive
	browser.kwCampaignPick = pick_receive
	browser.kwCampaignAtlas = atlas_receive
	browser.kwCampaignGround = land_receive
	browser.kwCampaignProject = project_receive
	sky = WorldEnvironment.new()
	sky.environment = Environment.new()
	sky.environment.background_mode = Environment.BG_COLOR
	sky.environment.background_color = Color("#647450")
	sky.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	sky.environment.ambient_light_color = Color("#c5d9e5")
	sky.environment.ambient_light_energy = .44
	add_child(sky)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-41,-47,0)
	sun.light_color = Color("#ffe1ac")
	sun.light_energy = 1.19
	add_child(sun)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 29
	add_child(camera)
	camera.position = PROJECTION*100.0
	camera.look_at(Vector3.ZERO)
	settle_timer = Timer.new()
	settle_timer.one_shot = true
	settle_timer.timeout.connect(func(): OS.low_processor_usage_mode = true)
	add_child(settle_timer)
	browser.parent.postMessage(EDITOR_PARENT+":ready",browser.location.origin)

func receive_scene(args: Array) -> void:
	if args.is_empty():
		return
	var data = JSON.parse_string(str(args[0]))
	if not data is Dictionary:
		return
	var world: Dictionary = data.world
	largo = bool(data.get("largo",false))
	hybrid = bool(data.get("hybrid",false)) and is_instance_valid(sprite_atlas)
	browser.kwCampaignHybrid = hybrid
	if largo:
		sun.rotation_degrees = Vector3(-34,-49,0)
		sun.light_energy = 1.34
		sun.light_color = Color("#ffd59a")
		sky.environment.ambient_light_color = Color("#b7d1e6")
		sky.environment.ambient_light_energy = .47
	var landscape_signature := str(world.seed)+JSON.stringify(data.towns)
	if landscape_key != landscape_signature or not is_instance_valid(valley):
		landscape_key = landscape_signature
		load_landscape(world,data.towns)
	pieces = data.pieces
	update_pieces()
	var signature := JSON.stringify([hybrid,pieces,data.roads])
	if ground_key != signature:
		ground_key = signature
		paint_ground(data.roads)
	wake()
	if not ready_frame:
		ready_frame = true
		RenderingServer.frame_post_draw.connect(func():
			browser.parent.postMessage(EDITOR_PARENT+":painted",browser.location.origin),CONNECT_ONE_SHOT)
	browser.kwCampaignPieces = pieces.size()

func receive_camera(args: Array) -> void:
	if args.size()!=4 or not is_instance_valid(camera):
		return
	var center := Vector3(float(args[0]),0.,float(args[1]))
	camera.position = center+PROJECTION*100.
	camera.look_at(center)
	var zoom := maxf(.01,float(args[2]))
	camera.size = float(args[3])/(zoom*36.*sqrt(2.))
	var next_level := 0 if zoom > (.74 if detail_level==0 else .80) else (1 if zoom > (.45 if detail_level<2 else .50) else 2)
	if next_level != detail_level:
		detail_level = next_level
		if is_instance_valid(valley):
			update_pieces()
	wake()

func wake() -> void:
	OS.low_processor_usage_mode = false
	settle_timer.start(.16)

func receive_atlas(args: Array) -> void:
	if args.size()!=1:
		return
	var pixels := Image.new()
	if pixels.load_webp_from_buffer(Marshalls.base64_to_raw(str(args[0])))!=OK:
		return
	sprite_pixels = pixels
	pixels.generate_mipmaps()
	sprite_atlas = ImageTexture.create_from_image(pixels)

func pick_ground(args: Array) -> void:
	browser.kwCampaignGroundHit = ""
	if args.size()!=2 or not is_instance_valid(valley):
		return
	var point := Vector2(float(args[0]),float(args[1]))*get_viewport().get_visible_rect().size
	var origin := camera.project_ray_origin(point)
	var direction := camera.project_ray_normal(point)
	var low := (-1.-origin.y)/direction.y
	var high := (3.-origin.y)/direction.y
	for step in 13:
		var at := origin+direction*((low+high)*.5)
		if at.y < valley.height_at(Vector2(at.x,at.z)):
			low = (low+high)*.5
		else:
			high = (low+high)*.5
	var hit := origin+direction*((low+high)*.5)
	browser.kwCampaignGroundHit = JSON.stringify([hit.x,hit.z])

func project_ground(args: Array) -> void:
	if args.size()!=2 or not is_instance_valid(valley):
		return
	var at := valley.ground(Vector2(float(args[0]),float(args[1])))
	var point := camera.unproject_position(at)/get_viewport().get_visible_rect().size
	browser.kwCampaignProjected = JSON.stringify([point.x,point.y])

func pick_piece(args: Array) -> void:
	browser.kwCampaignHit = ""
	if args.size()!=2:
		return
	var point := Vector2(float(args[0]),float(args[1]))*Vector2(get_viewport().get_visible_rect().size)
	var origin := camera.project_ray_origin(point)
	var direction := camera.project_ray_normal(point)
	var nearest := INF
	var piece: Array = []
	for region in regions.values():
		for item: Dictionary in region.root.get_meta("selection"):
			if item.has("sprite"):
				var frame: Sprite3D = item.sprite
				var pixel_scale := get_viewport().get_visible_rect().size.y*frame.pixel_size/camera.size
				var top_left := camera.unproject_position(frame.position)+Vector2(
					frame.offset.x-frame.region_rect.size.x*.5,-frame.offset.y-frame.region_rect.size.y*.5)*pixel_scale
				var image_point := (point-top_left)/pixel_scale
				if not Rect2(Vector2.ZERO,frame.region_rect.size).has_point(image_point):
					continue
				if frame.flip_h:
					image_point.x = frame.region_rect.size.x-1.-floorf(image_point.x)
				var texel := Vector2i(frame.region_rect.position+image_point)
				if sprite_pixels.get_pixelv(texel).a < .48:
					continue
				var depth := (frame.position-origin).dot(direction)
				if depth*depth<nearest:
					nearest = depth*depth
					piece = item.piece
				continue
			var inverse: Transform3D = item.inverse
			var bounds: AABB = item.bounds
			var hit = bounds.intersects_ray(inverse*origin,inverse.basis*direction)
			if hit==null:
				continue
			var distance := origin.distance_squared_to(item.transform*hit)
			if distance<nearest:
				nearest = distance
				piece = item.piece
	if not piece.is_empty():
		browser.kwCampaignHit = JSON.stringify([piece[0],piece[1],piece[7]])

func load_landscape(world: Dictionary,towns: Array) -> void:
	landscape_seed = str(world.seed)
	if is_instance_valid(valley):
		valley.free()
		regions.clear()
	ground_key = ""
	render_size = int(world.size)
	valley = Terrain.new()
	valley.banks = world.banks
	valley.lake = Vector4(world.lake.x,world.lake.y,world.lake.rx,world.lake.ry)
	for town: Array in towns:
		valley.terraces.append(Vector3(float(town[0]),float(town[1]),float(town[2])))
	add_child(valley)
	valley.setup()
	valley.enable_studio_landscape(true,true)
	var stone: Texture2D = load("res://materials/bairro-pavimento.webp")
	valley.studio_terrain.shader = GROUND_SHADER
	valley.studio_terrain.set_shader_parameter("soil",load("res://materials/cais-solo.webp"))
	valley.studio_terrain.set_shader_parameter("stone",stone)
	valley.studio_terrain.set_shader_parameter("map_size",float(render_size))
	valley.studio_terrain.set_shader_parameter("largo",largo)
	ground_use = ImageTexture.create_from_image(empty_land_use())
	valley.studio_terrain.set_shader_parameter("ground_use",ground_use)
	valley.studio_water.shader = WATER_SHADER
	valley.studio_water.set_shader_parameter("stone",load("res://materials/bairro-margem.webp") if largo else stone)
	if meshes.is_empty():
		load_meshes()
	for z in range(-1,ceili(render_size/16.)+1):
		for x in range(-1,ceili(render_size/16.)+1):
			valley.make_tile(Vector2i(x,z))
	# Match the bank mask and lake of the campaign at every zoom level.
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for step in range(-32,(render_size+17)*2):
		for strip in 6:
			for corner: Vector2i in [Vector2i(0,0),Vector2i(1,0),Vector2i(0,1),Vector2i(1,0),Vector2i(1,1),Vector2i(0,1)]:
				var z := (step+corner.y)*.5
				var across := float(strip+corner.x)/3.0-1.0
				var x := valley.river_x(z)+(valley.river_width(z)+.27)*across
				var shore := smoothstep(.37,.97,absf(across))
				tool.set_color(Color(shore,.53+.14*sin(z*.77+across),.52+.15*sin(z*1.31)))
				tool.add_vertex(Vector3(x,-.25,z))
	for wedge in 48:
		for offset in [-1,0,1]:
			var angle := (wedge+maxi(0,offset))*TAU/48.
			var reach := 0. if offset<0 else 1.07
			tool.set_color(Color(reach,.58,.3))
			tool.add_vertex(Vector3(valley.lake.x+cos(angle)*valley.lake.z*reach,-.25,
				valley.lake.y+sin(angle)*valley.lake.w*reach))
	tool.generate_normals()
	valley.mesh_instance(valley,tool.commit(),valley.studio_water)

func empty_land_use() -> Image:
	return Image.create_empty(render_size*6,render_size*6,false,Image.FORMAT_RGBA8)

func stamp(map: Image, center: Vector2, half_size: Vector2, feather: float, weight: Color) -> void:
	var reach := half_size + Vector2.ONE*feather
	var start := Vector2i(((center-reach)*6.).floor()).clamp(Vector2i.ZERO,map.get_size())
	var end := Vector2i(((center+reach)*6.).ceil()).clamp(Vector2i.ZERO,map.get_size())
	for y in range(start.y,end.y):
		for x in range(start.x,end.x):
			var delta := ((Vector2(x,y)+Vector2(.5,.5))/6.-center).abs()-half_size
			var saturation := 1.-smoothstep(0.,feather,delta.max(Vector2.ZERO).length())
			var old := map.get_pixel(x,y)
			map.set_pixel(x,y,Color(maxf(old.r,weight.r*saturation),maxf(old.g,weight.g*saturation),
				maxf(old.b,weight.b*saturation),maxf(old.a,weight.a*saturation)))

func paint_ground(routes: Array) -> void:
	var map := empty_land_use()
	for piece: Array in pieces:
		var span := Vector2(float(piece[2]),float(piece[3]))
		var center := Vector2(float(piece[0]),float(piece[1]))+span*.5
		var style: String = piece[4]
		var kind: String = piece[7]
		if style=="Solo":
			stamp(map,center,span*.40,.27,Color(1.,.34 if kind=="road" else 1.,0.,0.))
		elif style=="Terraco":
			stamp(map,center,span*.55,.54,Color(1.,.96,0.,0.))
		elif style in ["Ponte","Cultivo","Canteiro"]:
			stamp(map,center,span*.5,.25,Color(.65,0.,0.,0.))
		elif style in ["Carvalho","Espinheiro","Arbusto","Flores","Rocha"]:
			stamp(map,center+Vector2(.38,.28),Vector2.ZERO,.95 if style in ["Carvalho","Espinheiro"] else .51,Color(0.,0.,0.,.88))
		else:
			var civic := style in ["Castelo","Audiencia","Feira","Fonte"]
			var paving := (.86 if int(piece[5])>1 else .48) if civic else (.52 if int(piece[5])>1 else .21)
			stamp(map,center,span*(.66 if civic else .45),1.52 if civic else .93,Color(.88,paving,0.,0.))
			var reach := 2.10 if style=="Castelo" else (.94 if civic else .52)
			for step in range(1,5):
				var fraction := float(step)/4.
				var offset := Vector2(.79,.62)*reach*fraction
				stamp(map,center+offset,span*(.48-fraction*.15),.45+fraction*.38,Color(0.,0.,.48-fraction*.20,0.))
			stamp(map,center+Vector2(.52,.47),span*.44,.88 if civic else .55,Color(0.,0.,.80,0.))
	for road: Dictionary in routes:
		var pavement := .88 if road.material in ["stone","imperial"] else (.48 if road.material=="gravel" else .22)
		var half_width := Vector2.ONE*float(road.width)*.24
		var points: Array = road.points
		for index in range(1,points.size()):
			var start := Vector2(float(points[index-1][0]),float(points[index-1][1]))
			var end := Vector2(float(points[index][0]),float(points[index][1]))
			var marks := maxi(1,ceili(start.distance_to(end)*7.))
			for mark in range(marks+1):
				stamp(map,start.lerp(end,float(mark)/marks),half_width,.43,Color(1.,pavement,0.,0.))
	ground_use.update(map)
	plant_verges(map)

func plant_verges(map: Image) -> void:
	if is_instance_valid(undergrowth):
		undergrowth.free()
	undergrowth = Node3D.new()
	valley.add_child(undergrowth)
	var random := RandomNumberGenerator.new()
	random.seed = hash(landscape_seed)
	for region_y in range(ceili(render_size/16.)):
		for region_x in range(ceili(render_size/16.)):
			var beds := {"Arbusto_1":[],"Flores_1":[],"Rocha_1":[]}
			for sample in 94:
				var point := Vector2(region_x,region_y)*16.+Vector2(random.randf_range(0.,16.),random.randf_range(0.,16.))
				if point.x>=render_size or point.y>=render_size or valley.height_at(point)<-.06:
					continue
				var use := map.get_pixelv(Vector2i(point*6.))
				var damp := valley.studio_ground_color(point).r
				if use.r>.30 or use.g>.24 or use.a>.62:
					continue
				var meadow := valley.terrain_noise.get_noise_2d(point.x*.59,point.y*.59)
				var glade := meadow>.15 and (use.a>.09 or damp<.15)
				if damp<.15 and not glade:
					continue
				var model := "Rocha_1" if damp>.56 else ("Flores_1" if glade and random.randf()>.68 else "Arbusto_1")
				var scale := random.randf_range(.17,.39) if model!="Rocha_1" else random.randf_range(.19,.49)
				var mesh: Mesh = meshes[model]
				var bounds := mesh.get_aabb()
				var basis := Basis(Vector3.UP,random.randf()*TAU).scaled_local(Vector3(scale,scale*.73,scale))
				var position := valley.ground(point)-basis*Vector3(bounds.get_center().x,bounds.position.y,bounds.get_center().z)
				beds[model].append(Transform3D(basis,position))
			for model in beds:
				if hybrid and model!="Rocha_1":
					continue
				if not beds[model].is_empty():
					valley.batch(undergrowth,meshes[model],null,beds[model])

func load_meshes() -> void:
	for source in [ARCH,NATURE,HOUSE]:
		var scene: Node = source.instantiate()
		for item: MeshInstance3D in scene.find_children("*","MeshInstance3D",true,false):
			meshes[String(item.name)] = item.mesh
		scene.free()
	var imperial: Mesh = meshes["Residencia_Imperial"]
	var finish := StandardMaterial3D.new()
	finish.albedo_texture = load(MATERIALS)
	finish.roughness = .62
	imperial.surface_set_material(0,finish)
	meshes["Villa_4_0"] = imperial
	var crafts: PackedScene = load("res://architecture/cidade/bairro-imperial-oficios.glb")
	var district := crafts.instantiate()
	var civic_finish := StandardMaterial3D.new()
	civic_finish.albedo_texture = load("res://architecture/cidade/bairro-imperial-atlas.webp")
	civic_finish.vertex_color_use_as_albedo = true
	civic_finish.roughness = .69
	for binding in [["FeiraCais","Feira_4_0"],["OficinaCais","Oficina_4_0"],["PonteCais","Ponte_0"]]:
		var object := district.find_child(binding[0],true,false) as MeshInstance3D
		object.mesh.surface_set_material(0,civic_finish)
		meshes[binding[1]]=object.mesh
	district.free()
	meshes["Rocha_0"] = river_stone(9,5)
	meshes["Rocha_1"] = river_stone(7,4)
	if largo:
		import_largo_family("CasaAzul","res://architecture/cidade/casa-azul-cidade.glb")
		import_largo_family("Estalagem","res://architecture/cidade/estalagem-cidade.glb")
		meshes["Terraco_0"] = courtyard_mesh(false)
		meshes["Canteiro_0"] = courtyard_mesh(true)
	var slab := BoxMesh.new()
	slab.size = Vector3(1.,.038,1.)
	var soil := StandardMaterial3D.new()
	soil.albedo_color = Color("#a69855")
	soil.albedo_texture = load("res://materials/bairro-margem.webp")
	soil.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	soil.roughness = .96
	slab.material = soil
	meshes["Solo"] = slab

func import_largo_family(label: String,path: String) -> void:
	var scene := (load(path) as PackedScene).instantiate()
	for entry in [["Proximo",0],["Medio",1],["Distante",2]]:
		var node := scene.find_child(entry[0],true,false) as MeshInstance3D
		meshes["%s_%d" % [label,entry[1]]] = node.mesh
	scene.free()

func stone_block(tool: SurfaceTool,at: Vector3,dimensions: Vector3,tint: Color) -> void:
	var box := BoxMesh.new()
	box.size = dimensions
	var source := box.surface_get_arrays(0)
	for index: int in source[Mesh.ARRAY_INDEX]:
		var point: Vector3 = at+source[Mesh.ARRAY_VERTEX][index]
		var normal: Vector3 = source[Mesh.ARRAY_NORMAL][index]
		var axes := Vector2(point.x,point.z) if absf(normal.y)>.5 else Vector2(point.x+point.z,point.y)
		tool.set_normal(normal)
		tool.set_uv(axes*.48)
		tool.set_color(tint)
		tool.add_vertex(point)

func courtyard_mesh(garden: bool) -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hues: Array[Color] = [Color("#bcae98"),Color("#f2e7ce"),Color("#d0c2aa"),Color("#e5d5b9")]
	if garden:
		stone_block(tool,Vector3(0,.08,0),Vector3(.77,.16,.70),Color("#5b4b33"))
		for row in 2:
			for column in 5:
				var across := (column-2)*.166
				var y := row*.073+.045
				var tone := hues[(column+row*3)%4]
				for side in [-1.,1.]:
					stone_block(tool,Vector3(across,y,side*.40),Vector3(.157,.070,.105),tone)
					stone_block(tool,Vector3(side*.40,y,across),Vector3(.105,.070,.157),tone)
		for side in [-1.,1.]:
			stone_block(tool,Vector3(0,.166,side*.40),Vector3(.906,.055,.14),hues[1])
			stone_block(tool,Vector3(side*.40,.166,0),Vector3(.14,.055,.67),hues[2])
	else:
		stone_block(tool,Vector3(0,.075,-.18),Vector3(1.92,.15,1.50),hues[0])
		for row in 5:
			for column in 7:
				stone_block(tool,Vector3((column-3)*.271,.157,(row-2)*.29-.18),
					Vector3(.266,.035,.283),hues[(row*3+column*5)%4])
		for step in 3:
			stone_block(tool,Vector3(0,.026+step*.023,.87-step*.114),
				Vector3(1.88,.050+step*.046,.17),hues[step])
		for column in 9:
			var across := (column-4)*.205
			stone_block(tool,Vector3(across,.215,-.89),Vector3(.195,.17,.15),hues[column%4])
		stone_block(tool,Vector3(0,.33,-.89),Vector3(1.90,.067,.195),hues[1])
	var mesh := tool.commit()
	var finish := StandardMaterial3D.new()
	finish.vertex_color_use_as_albedo = true
	finish.albedo_texture = load("res://materials/bairro-pavimento.webp")
	finish.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	finish.roughness = .96
	mesh.surface_set_material(0,finish)
	return mesh

func river_stone(sides: int,rings: int) -> ArrayMesh:
	var rounded := SphereMesh.new()
	rounded.radial_segments = sides
	rounded.rings = rings
	var arrays := rounded.surface_get_arrays(0)
	var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var colors := PackedColorArray()
	for index in vertices.size():
		var point := vertices[index]
		var grain := sin(point.x*15.+point.z*10.)*cos(point.y*16.-point.z*9.)
		var moss := smoothstep(.04,.51,point.y+grain*.14)
		colors.append(Color("#7a7d76").lerp(Color("#8d9867"),moss).darkened(maxf(0.,grain*.14)))
		var rough := point*(1.+grain*.15)
		vertices[index] = Vector3(rough.x+rough.y*.22,maxf(-.28,rough.y*.72),rough.z*.79)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_COLOR] = colors
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.
	mesh.surface_set_material(0,material)
	return mesh

func update_pieces() -> void:
	var grouped := {}
	for piece: Array in pieces:
		var key := Vector2i(floori(float(piece[0])/16.),floori(float(piece[1])/16.))
		if not grouped.has(key):
			grouped[key] = []
		grouped[key].append(piece)
	for key in regions.keys():
		if not grouped.has(key):
			regions[key].root.free()
			regions.erase(key)
	for key in grouped:
		var signature := ("sprite" if hybrid else str(detail_level))+JSON.stringify(grouped[key])
		if regions.has(key) and regions[key].signature == signature:
			continue
		if regions.has(key):
			regions[key].root.free()
		regions[key] = {"root":build_region(grouped[key]),"signature":signature}

func build_region(items: Array) -> Node3D:
	var group := Node3D.new()
	valley.add_child(group)
	var batches := {}
	var groves: Array = [[],[],[]]
	var low_leaves: Array = []
	var selection: Array = []
	for piece: Array in items:
		var style: String = piece[4]
		var rank: int = piece[5]
		var turn := int(piece[6])
		var facing := turn % 2 != 0
		var finish: String = piece[7]
		if style=="Solo":
			continue
		if hybrid and piece.size()>9 and piece[9] is Array:
			add_billboard(group,piece,selection)
			continue
		if style in ["Carvalho","Espinheiro"] and finish!="orchard":
			var x := float(piece[0])
			var z := float(piece[1])
			var variation := int(hash(Vector2(x,z)))
			var species := posmod(variation,3)
			var scale := (0.70+float(posmod(variation,31))*.019) if piece[8] else .72
			var location := valley.ground(Vector2(x+float(piece[2])*.5,z+float(piece[3])*.5))
			var rotation := float(posmod(variation,307))*.02
			groves[species].append(Transform3D(Basis(Vector3.UP,rotation).scaled_local(Vector3(scale,scale,scale)),location))
			continue
		var name := "%s_%d_%d" % [style,rank,detail_level]
		if rank==4 and detail_level<2 and style=="Villa":
			name = "Villa_4_0"
		if not meshes.has(name):
			name = "%s_%d" % [style,mini(detail_level,1)]
		if style in ["CasaAzul","Estalagem"]:
			name = "%s_%d" % [style,detail_level]
		if not meshes.has(name):
			name = "%s_0" % style
		if style=="Cultivo":
			name = "Solo"
		if style=="Ponte":
			name = "Ponte_0"
		if not meshes.has(name):
			continue
		if not batches.has(name):
			batches[name] = []
		var mesh: Mesh = meshes[name]
		var bounds := mesh.get_aabb()
		var w := float(piece[3] if facing else piece[2])
		var d := float(piece[2] if facing else piece[3])
		var height := minf(w/maxf(bounds.size.x,.01),d/maxf(bounds.size.z,.01))*(.94 if largo else .82)
		var extent := Vector3(w/maxf(bounds.size.x,.01),height,d/maxf(bounds.size.z,.01))
		if name=="Solo":
			extent = Vector3(w,1.,d)
		var center := Vector2(float(piece[0])+float(piece[2])*.5,float(piece[1])+float(piece[3])*.5)
		var at := valley.ground(center)
		if style=="Ponte":
			at.y = 0.
		elif name=="Solo":
			at.y += .035
		var basis := Basis(Vector3.UP,PI*.5*turn).scaled_local(extent)
		at -= basis * Vector3(bounds.get_center().x,bounds.position.y,bounds.get_center().z)
		var pose := Transform3D(basis,at)
		batches[name].append(pose)
		if style=="Canteiro":
			for i in 5:
				var angle := i*2.399
				var rooted := at+Vector3(cos(angle)*.27,.15,sin(angle)*.27)
				if i%2==0:
					if not batches.has("Flores_1"):
						batches["Flores_1"] = []
					var floral := Basis(Vector3.UP,angle).scaled_local(Vector3.ONE*.34)
					batches["Flores_1"].append(Transform3D(floral,rooted))
				else:
					var shrub := Basis(Vector3.UP,angle).scaled_local(Vector3(.25,.21,.25))
					low_leaves.append(Transform3D(shrub,rooted-Vector3.UP*.17))
		if not piece[8] and name!="Solo":
			selection.append({"bounds":bounds,"transform":pose,"inverse":pose.affine_inverse(),"piece":piece})
	for name in batches:
		valley.batch(group,meshes[name],null,batches[name])
	for species in 3:
		if groves[species].is_empty():
			continue
		var crowns := valley.studio_crowns if detail_level<2 else valley.studio_distant
		valley.batch(group,valley.trunk_mesh,valley.trunk_material,groves[species])
		valley.batch(group,crowns[species],valley.studio_leaves,groves[species])
	if not low_leaves.is_empty():
		valley.batch(group,valley.studio_crowns[0],valley.studio_leaves,low_leaves)
	group.set_meta("selection",selection)
	return group

func add_billboard(group: Node3D,piece: Array,selection: Array) -> void:
	var art: Array = piece[9]
	var source := Rect2(float(art[0]),float(art[1]),float(art[2]),float(art[3]))
	var center := Vector2(float(piece[0])+float(piece[2])*.5,float(piece[1])+float(piece[3])*.5)
	var figure := Sprite3D.new()
	figure.texture = sprite_atlas
	figure.region_enabled = true
	figure.region_rect = source
	figure.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	figure.pixel_size = float(art[4]) / (36.*sqrt(2.)*source.size.x)
	figure.offset = Vector2(0.,source.size.y*(float(art[5])-.5))
	figure.flip_h = bool(art[6])
	figure.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	figure.alpha_scissor_threshold = .47
	figure.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	figure.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var depth := maxf(.79,(float(piece[2])+float(piece[3]))*.40)
	# Move only along the orthographic ray, keeping the screen-space pivot fixed.
	figure.position = valley.ground(center)+PROJECTION.normalized()*depth
	if String(piece[4]) in ["Carvalho","Espinheiro","Arbusto"]:
		figure.modulate = Color("#eadfbd")
	group.add_child(figure)
	selection.append({"sprite":figure,"piece":piece})
