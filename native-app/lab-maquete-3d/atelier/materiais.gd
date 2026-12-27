extends "res://modelos.gd"

const CROWNS := [
	preload("res://atelier/arte/copa-1.glb"),
	preload("res://atelier/arte/copa-2.glb"),
	preload("res://atelier/arte/copa-3.glb"),
]

var foliage_material := StandardMaterial3D.new()
var foliage_geometries: Array[Mesh] = []

func river_x(z: float) -> float:
	return -5.70 + 0.41 * sin(z * 0.50) + 0.18 * sin(z * 0.93)

func river_width(z: float) -> float:
	return 1.23 + 0.16 * sin(z * 0.44 + 0.18)

func height_at(point: Vector2) -> float:
	var bank := river_distance(point) - river_width(point.y)
	var rise := 0.13 + 0.75 * exp(-point.distance_squared_to(Vector2(5.3,-5.0)) * 0.072)
	rise += terrain_noise.get_noise_2d(point.x, point.y) * 0.27
	return lerpf(-0.66, rise, smoothstep(-0.18, 0.89, bank))

func meadow_tint(point: Vector2) -> Color:
	var broad := terrain_noise.get_noise_2d(point.x * 1.01 + 14.0, point.y * 1.01)
	var grain := terrain_noise.get_noise_2d(point.x * 4.8, point.y * 4.8 + 18.0)
	var greens := Color("#496747").lerp(Color("#829369"), smoothstep(-0.56, 0.46, broad * 0.84 + grain * 0.25))
	var bare := exp(-point.distance_squared_to(Vector2(0.6, 1.8)) * 0.105)
	greens = greens.lerp(Color("#9b8c75"), bare * 0.62)
	var damp := river_distance(point) - river_width(point.y)
	return Color("#80725a").lerp(greens, smoothstep(0.02, 0.94, damp + grain * 0.30))

func make_workshop_ground() -> void:
	artistic_square = true
	var terrain := SurfaceTool.new()
	terrain.begin(Mesh.PRIMITIVE_TRIANGLES)
	for z in 70:
		for x in 96:
			var start := Vector2(x, z) * 0.30 - Vector2(14.4, 10.5)
			for corner: Vector2 in [Vector2.ZERO, Vector2.RIGHT, Vector2.DOWN, Vector2.RIGHT, Vector2.ONE, Vector2.DOWN]:
				var point := start + corner * 0.30
				terrain.set_color(meadow_tint(point))
				terrain.add_vertex(ground(point))
	terrain.index()
	terrain.generate_normals()
	var dirt := StandardMaterial3D.new()
	dirt.vertex_color_use_as_albedo = true
	dirt.roughness = 1
	texture_surface(dirt, EARTH, Vector3.ONE * 0.52)
	mesh_instance(self, terrain.commit(), dirt).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var water := SurfaceTool.new()
	water.begin(Mesh.PRIMITIVE_TRIANGLES)
	for row in 72:
		for strip in 7:
			for corner: Vector2 in [Vector2.ZERO, Vector2.RIGHT, Vector2.DOWN, Vector2.RIGHT, Vector2.ONE, Vector2.DOWN]:
				var z := (row + corner.y) * 0.30 - 10.8
				var across := (strip + corner.x) / 3.5 - 1.0
				var x := river_x(z) + across * (river_width(z) + 0.43)
				var shallow := smoothstep(0.45, 1, absf(across)) * 0.94
				water.set_color(Color("#286269").lerp(Color("#94ad8d"), shallow))
				water.add_vertex(Vector3(x, -0.27, z))
	water.index()
	water.generate_normals()
	var water_finish := dirt.duplicate() as StandardMaterial3D
	water_finish.roughness = 0.73
	texture_surface(water_finish, WATER, Vector3(0.16, 1.0, 0.20))
	mesh_instance(self, water.commit(), water_finish).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func workshop_grove() -> void:
	foliage_material.vertex_color_use_as_albedo = true
	foliage_material.roughness = 1
	for packed: PackedScene in CROWNS:
		var source: Node = packed.instantiate()
		var node := source.find_children("*","MeshInstance3D",true,false)[0] as MeshInstance3D
		foliage_geometries.append(node.mesh)
		source.free()
	var grove := Node3D.new()
	add_child(grove)
	for specification in [
		[-10, -4.5, 1.40, 0], [-8.5,-2.9, 1.08, 2], [-8.9,3.0, 1.38, 1], [-9.6,5.3, 1.30, 0],
		[-3.35,-4.67, 1.22, 0], [-2.6,-5.26,1.42, 2], [-0.6,-5.8,1.35, 1], [1.4,-5.3,1.48, 0],
		[3.5,-4.6,1.26, 2], [5.6,-3.2,1.40, 0], [5.76,-0.8,1.17, 1], [6.6,1.9,1.26, 2],
		[4.95,4.1,1.09, 1], [-3.88,4.1,0.97, 2], [-3.81,5.7,1.39, 0],
	]:
		var at := Vector2(specification[0], specification[1])
		volume_tree(grove, at, specification[2], specification[3])
	for shore_z: float in [-4.2,-2.9,-1.7,1.3,2.2,3.0,5.0,6.7]:
		var x := river_x(shore_z) + river_width(shore_z) + 0.37
		for rock in 4:
			var point := Vector2(x + rng.randf_range(-0.28,0.27), shore_z + rng.randf_range(-0.46,0.46))
			var size := rng.randf_range(0.18, 0.45)
			oval(grove, ground(point) + Vector3.UP * size * 0.13, Vector3(1.46,0.67,1.07) * size, "#958671")
		var plume := ground(Vector2(x+0.26,shore_z))
		for blade in 6:
			var root := plume + Vector3(rng.randf_range(-0.12,0.12),0,rng.randf_range(-0.22,0.22))
			var tip := root + Vector3(rng.randf_range(-0.21,0.21),rng.randf_range(0.17,0.47),0.12)
			beam(grove, root, tip, 0.017, "#6c7955")
	for clump in [Vector2(-2.69,1.75),Vector2(-1.6,3.38),Vector2(2.48,2.55),Vector2(3.05,0.31),Vector2(3.70,-1.25),Vector2(-2.3,-2.26)]:
		for fragment in 5:
			var at: Vector2 = clump + Vector2(rng.randf_range(-0.35,0.35),rng.randf_range(-0.27,0.27))
			mesh_instance(grove, foliage_geometries[fragment % 3], foliage_material, ground(at) - Vector3.UP * 0.065, float(fragment)*2.39).scale = Vector3.ONE * rng.randf_range(0.12,0.21)
	fuse(grove)

func volume_tree(parent: Node3D, point: Vector2, size: float, variant: int) -> void:
	var at := ground(point)
	var root := at + Vector3.UP * (0.69 * size)
	cylinder(parent, root, 0.115 * size, 1.37 * size, "#69503d", 7, 0.054 * size)
	for finger in 4:
		var orbit := finger * TAU / 4.0 + variant * 0.73
		var branch := at + Vector3(cos(orbit) * 0.54, 1.43 + float(finger % 2) * 0.23, sin(orbit) * 0.51) * size
		beam(parent, root + Vector3.UP * (0.27 * size), branch, 0.055*size, "#69503d")
	mesh_instance(parent, foliage_geometries[variant], foliage_material, at, float(variant) + rng.randf_range(-PI, PI)).scale = Vector3.ONE * size

func workshop_fountain(point: Vector2) -> void:
	var root := piece_root(point)
	cylinder(root, Vector3.UP * 0.08, 0.75, 0.16, "#938773", 12)
	cylinder(root, Vector3.UP * 0.18, 0.66, 0.10, "#b5a68c", 12)
	cylinder(root, Vector3.UP * 0.233, 0.57, 0.035, "#577f75", 12)
	for stone in 12:
		var angle := TAU * stone / 12.0
		var at := Vector3(cos(angle)*0.63, 0.27, sin(angle)*0.63)
		box(root, at, Vector3(0.33, 0.13, 0.16), ["#a59984","#b5a68c","#a79479"][stone%3],-angle - PI/2)
	cylinder(root, Vector3.UP * 0.38, 0.15, 0.32, "#958671", 8, 0.102)
	cylinder(root, Vector3.UP * 0.54, 0.16, 0.095, "#b5a68c", 10, 0.271)
	cylinder(root, Vector3.UP * 0.594, 0.24, 0.032, "#678f83", 10)
	cylinder(root, Vector3.UP * 0.65, 0.072, 0.115, "#878779", 8, 0.035)
	fuse(root)
	register_piece(root, "Fonte de cantaria", Vector2(1.5,1.5), 0.72, "prop")

func workshop_bridge(crossing: float) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	var span := river_width(crossing) + 0.79
	root.position = Vector3(river_x(crossing),0,crossing)
	root.set_meta("bridge_span", span)
	for block in 21:
		var u := (float(block) + 0.5) / 21.0 * 2 - 1
		var x := u * span
		var y := 0.22 + 0.42 * (1 - u*u)
		var angle := atan(-0.84 * u / span)
		for part in 3:
			var slab := box(root, Vector3(x,y,(part-1)*0.42), Vector3(span * 2 / 21 + 0.011,0.12,0.42), ["#b5a68c","#a59984","#b0a08b"][(part+block)%3])
			slab.rotation.z = angle
		for side in [-1.0, 1.0]:
			var arch := -0.49 + 0.82 * sqrt(maxf(0.0,1-pow(u/0.82,2)))
			var skirt := y - arch
			box(root,Vector3(x,arch+skirt*0.5,side*0.62),Vector3(span*2/21+0.004,skirt,0.26),"#a59984")
			var lining := box(root,Vector3(x,arch+0.058,side*0.75),Vector3(span*2/21+0.009,0.14,0.14),["#c1af91","#a79479","#b5a68c"][block%3])
			lining.rotation.z = clampf(-u * 1.3,-0.85,0.85) if absf(u) < 0.82 else 0.0
			var coping := box(root,Vector3(x,y+0.14,side*0.67),Vector3(span*2/21+0.012,0.30,0.21),"#a79479")
			coping.rotation.z = angle
			var cap := box(root,Vector3(x,y+0.31,side*0.67),Vector3(span*2/21+0.012,0.11,0.26),"#b5a68c")
			cap.rotation.z = angle
	for edge in [-1,1]:
		for side in [-1,1]:
			var at := Vector3(edge*span,0.23,side*0.67)
			box(root,at,Vector3(0.39,0.65,0.34),"#a59984")
			box(root,at+Vector3.UP*0.31,Vector3(0.44,0.10,0.42),"#c1af91")
	fuse(root)
	register_piece(root,"Ponte de cantaria",Vector2(span*2,1.55),1.05,"bridge")
	return root
