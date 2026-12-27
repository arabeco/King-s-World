extends RefCounted

const Valley = preload("res://cidade/vale.gd")
const PAVEMENT := "res://materials/bairro-pavimento.webp"
const EARTH := "res://materials/bairro-margem.webp"
const LEAVES := "res://materials/bairro-folhas.webp"

var valley: Valley
var root: Node3D
var houses: Array
var rng := RandomNumberGenerator.new()


func build(scene: Valley, buildings: Array, kit: Dictionary, landscape_only := false) -> void:
	valley = scene
	houses = buildings
	rng.seed = 58031
	root = Node3D.new()
	root.name = "Paisagismo do Largo"
	valley.add_child(root)

	var stone := surface(PAVEMENT, Color("#e1d1bc"))
	if not valley.integrated_cais:
		var earth := surface(EARTH,Color("#abb68a"))
		earth.vertex_color_use_as_albedo = true
		earth.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		earth.render_priority = -1
		# The surface follows the contour. It sits under the modular buildings and street pieces.
		if not landscape_only:
			patch(Vector2(2.55, 1.0), Vector2(7.2, 4.45), stone, .047, .32)
			patch(Vector2(-2.75, 4.80), Vector2(3.60, 1.65), stone, .057, .32)
			patch(Vector2(7.45, 5.10), Vector2(3.30, 1.92), stone, .045, .33)
		patch(Vector2(1.40, 7.9), Vector2(3.21, 1.92), earth, .024, .52)
		patch(Vector2(-3.85, 7.4), Vector2(1.82, 2.14), earth, .029, .50)
		patch(Vector2(-4.2, .63), Vector2(1.45, 2.0), earth, .028, .50)
		patch(Vector2(-14.8, 7.95), Vector2(2.6, 2.0), earth, .027, .51)
		patch(Vector2(-15.5, 1.69), Vector2(2.9, 2.45), earth, .027, .45)
		patch(Vector2(-11.55, -1.15), Vector2(1.31, 1.76), earth, .022, .47)
	plant(kit, stone, landscape_only)


func surface(file: String, tint: Color) -> StandardMaterial3D:
	var result := StandardMaterial3D.new()
	result.albedo_texture = load(file)
	result.albedo_color = tint
	result.roughness = .95
	result.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	result.cull_mode = BaseMaterial3D.CULL_DISABLED
	return result


func patch(center: Vector2, radius: Vector2, material: StandardMaterial3D, lift: float, density: float) -> void:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	const SECTIONS := 40
	const RINGS := 9
	for segment in SECTIONS:
		for ring in RINGS:
			for corner in [Vector2i(0,0),Vector2i(1,0),Vector2i(0,1),Vector2i(1,0),Vector2i(1,1),Vector2i(0,1)]:
				var angle := (segment + float(corner.x))*TAU/SECTIONS
				var reach := (ring + float(corner.y))/RINGS
				var wave := 1.0 + sin(angle*3.0+.9)*.062 + sin(angle*7.0)*.024
				var p := center + Vector2(cos(angle),sin(angle))*radius*reach*wave
				tool.set_uv(p*density)
				var alpha := .72*(1.-smoothstep(.47,.96,reach))
				tool.set_color(Color(1,1,1,alpha))
				tool.add_vertex(valley.ground(p)+Vector3.UP*(lift - smoothstep(.86,1.,reach)*.095))
	tool.index()
	tool.generate_normals()
	# The outdoor surfaces use the same static directional lighting as the houses.
	var geometry := tool.commit()
	var draw := MeshInstance3D.new()
	draw.mesh = geometry
	draw.material_override = material
	draw.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(draw)


func is_open(point: Vector2, clearance: float) -> bool:
	if valley.river_distance(point) < valley.river_width(point.y) + .36:
		return false
	for house: Node3D in houses:
		var center := Vector2(house.position.x, house.position.z)
		var footprint: Vector2 = house.get_meta("footprint")
		# Transform into the actual house axes, retaining clear facade entrances.
		var local := (point-center).rotated(house.rotation.y)
		if absf(local.x) < footprint.x*.5+clearance and absf(local.y) < footprint.y*.5+clearance:
			return false
	return true


func pose(at: Vector3, size: Vector3, turn: float) -> Transform3D:
	return Transform3D(Basis(Vector3.UP,turn).scaled(size),at)


func plant(kit: Dictionary, stone: StandardMaterial3D, landscape_only: bool) -> void:
	var crowns: Array = []
	var trunks: Array = []
	var individual: Array = [[],[],[]]
	var bushes: Array = []
	var flowers: Array = []
	var rocks: Array = []
	var curbs: Array = []
	var contacts: Array[Vector3] = []
	var reeds: Array[Vector3] = []
	var leaf := surface(LEAVES, Color("#a2b673"))
	var dark_leaf := surface(LEAVES, Color("#778853"))
	var crown := SphereMesh.new()
	crown.radial_segments = 9
	crown.rings = 5
	var tree_scale := 1.46/valley.trunk_mesh.get_aabb().size.y
	for spot: Vector2 in [Vector2(-4.25,1.80),Vector2(-5.15,6.65),Vector2(-3.6,8.95),
		Vector2(-2.6,7.2),Vector2(6.85,3.85),Vector2(6.6,8.25),Vector2(5.75,-8.45),
		Vector2(-3.0,-5.85),Vector2(-12.2,7.8),Vector2(-13.4,8.8),Vector2(-13.2,5.5),
		Vector2(-14.7,9.1),Vector2(-12.8,1.85),Vector2(-14.0,-.2),Vector2(-14.8,-1.9),
		Vector2(-15.8,7.5),Vector2(-14.6,4.1),Vector2(-15.6,2.5),Vector2(-13.4,-3.3),
		Vector2(-5.4,-.9),Vector2(-3.9,-3.6),Vector2(-6.2,9.7),Vector2(-2.55,9.9)]:
		if not is_open(spot,.44):
			continue
		var at := valley.ground(spot)
		var size := rng.randf_range(.82,1.46)
		trunks.append(pose(at,Vector3.ONE*size*tree_scale,rng.randf_range(0,TAU)))
		contacts.append(Vector3(spot.x-.27,.93*size,spot.y+.10))
		if valley.studio_landscape:
			var species: int = individual[0].size()%2
			if valley.integrated_cais:
				species = posmod(roundi(spot.x * 7.0 + spot.y * 3.0), 2)
			var index: int = 2 if valley.river_distance(spot) < valley.river_width(spot.y)+1.6 else species
			individual[index].append(pose(at,Vector3(size*1.15,size,size*1.15),rng.randf_range(0,TAU)))
		var lobes := 3 if valley.integrated_cais else (4 if valley.studio_landscape else 12)
		for leaf_index in lobes:
			var angle := leaf_index*2.399
			var ring := rng.randf_range(.32,.75) if leaf_index < 8 else rng.randf_range(.05,.34)
			var height := rng.randf_range(1.05,1.62) if leaf_index < 8 else rng.randf_range(1.72,2.05)
			var offset := Vector3(cos(angle)*ring,height,sin(angle)*ring)*size
			var volume := rng.randf_range(.66,.94)*size
			if valley.studio_landscape:
				offset.y += .20
			crowns.append(pose(at+offset,Vector3(volume,volume*.79,volume*.90),angle))
	var beds: Array[Vector2] = [Vector2(-3.4,2.1),Vector2(-3.8,6.4),Vector2(-2.,7.8),
		Vector2(1.6,3.7),Vector2(5.8,3.5),Vector2(7.6,4.55),Vector2(2.8,8.25)]
	if landscape_only:
		beds.append_array([Vector2(-14.2,4.6),Vector2(-13.7,7.9),Vector2(-11.8,10.6),
			Vector2(-13.8,-1.8),Vector2(-7.15,-4.7),Vector2(-5.5,-2.6),Vector2(-4.05,8.3)])
	for center in beds:
		for i in 19:
			var angle := rng.randf_range(0,TAU)
			var point := center+Vector2(cos(angle),sin(angle))*rng.randf_range(.10,.86)
			if not is_open(point,.23):
				continue
			var size := rng.randf_range(.15,.42)
			var base := valley.ground(point)
			if valley.integrated_cais and i % 2 == 0:
				reeds.append(Vector3(point.x,.14+size*.45,point.y))
			bushes.append(pose(base+Vector3.UP*size*.40,Vector3(size*1.36,size,size),angle))
			if i%3==0:
				flowers.append(pose(base,Vector3.ONE*rng.randf_range(.74,1.1),angle))
	# Fieldstone, reeds and planting beds follow the existing stream shape.
	for edge: float in [-1.0,1.0]:
		for i in 44:
			var z := -9.0 + i*.46 + rng.randf_range(-.13,.14)
			if absf(z-5.0)<1.30:
				continue
			if rng.randf() > .43 + .38 * sin(z*1.33 + edge)*sin(z*.58):
				continue
			var x := valley.river_x(z)+edge*(valley.river_width(z)+rng.randf_range(.18,1.11))
			var point := Vector2(x,z)
			var size := rng.randf_range(.12,.56)
			var base := valley.ground(point)
			if valley.integrated_cais:
				var flank := sin(z*.92 + edge*.5)
				if flank > .05:
					for j in 4:
						var bank := point+Vector2(edge*rng.randf_range(-.17,.44),rng.randf_range(-.39,.39))
						reeds.append(Vector3(bank.x,rng.randf_range(.20,.63),bank.y))
				for j in (3 if flank < -.36 else 1):
					var toe := point+Vector2(edge*.11 - j*edge*.18,rng.randf_range(-.23,.24))
					var pebble := size * rng.randf_range(.56,1.37)
					rocks.append(pose(valley.ground(toe)+Vector3.UP*pebble*.092,
						Vector3(1.45,.53,.96)*pebble,rng.randf_range(0,TAU)))
				continue
			rocks.append(pose(base+Vector3.UP*size*.21,Vector3(1.31,.52,.94)*size,rng.randf_range(0,TAU)))
			if i%2==0:
				bushes.append(pose(valley.ground(point+Vector2(edge*.26,.02))+Vector3.UP*.095,Vector3(.30,.32,.28),i*.80))
	for line in [[Vector2(-3.6,3.0),Vector2(-1.55,2.80)], [Vector2(-2.65,5.88),Vector2(-.81,5.57)],
		[Vector2(6.95,3.22),Vector2(8.55,3.71)], [Vector2(-3.56,7.85),Vector2(-1.95,8.65)]]:
		var start: Vector2 = line[0]
		var end: Vector2 = line[1]
		for step in 9:
			var at := start.lerp(end,float(step)/8.0)
			if is_open(at,.12):
				curbs.append(pose(valley.ground(at)+Vector3.UP*.078,Vector3.ONE,-(end-start).angle()))
	var curb := BoxMesh.new()
	curb.size = Vector3(.224,.18,.24)
	var boulder := SphereMesh.new()
	boulder.radial_segments = 7
	boulder.rings = 3
	valley.batch(root,valley.trunk_mesh,valley.trunk_material,trunks).set_meta("diagnostic_layer",4)
	if valley.studio_landscape:
		for species in 3:
			if not individual[species].is_empty():
				valley.batch(root,valley.studio_crowns[species],valley.studio_leaves,individual[species],true).set_meta("diagnostic_layer",4)
	valley.batch(root,crown,leaf,crowns,true).set_meta("diagnostic_layer",4)
	var shrub := SphereMesh.new()
	shrub.radial_segments = 7
	shrub.rings = 3
	valley.batch(root,shrub,dark_leaf,bushes,true).set_meta("diagnostic_layer",4)
	valley.batch(root,kit["Flores_1"],null,flowers)
	valley.batch(root,boulder,stone,rocks,true)
	if not landscape_only:
		valley.batch(root,curb,stone,curbs)
	if valley.integrated_cais:
		plant_reeds(reeds)
	valley.draw_contacts(root,Vector3.ZERO,contacts,.40 if valley.studio_landscape else .29)


func plant_reeds(tufts: Array[Vector3]) -> void:
	if tufts.is_empty():
		return
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in tufts.size():
		var tuft := tufts[i]
		var ground := valley.ground(Vector2(tuft.x,tuft.z))
		for j in 5:
			var angle := i*1.19+j*2.399
			var axis := Vector3(cos(angle),0,sin(angle))
			var side := axis.cross(Vector3.UP)
			var base := ground+axis*(.035+float(j)*.021)
			var middle := base+axis*.055+Vector3.UP*tuft.y*.53
			var tip := base+axis*(.075+float(j)*.020)+Vector3.UP*tuft.y*(.87+float(j)*.115)
			for vert: Vector3 in [base-side*.018,base+side*.018,middle-side*.011,
				base+side*.018,middle+side*.011,middle-side*.011,middle-side*.011,middle+side*.011,tip]:
				var tint := Color("#859957") if (i+j)%4 != 0 else Color("#b7aa68")
				tool.set_color(Color("#424b34").lerp(tint,smoothstep(.0,.52,vert.y-base.y+.07)))
				tool.add_vertex(vert)
	tool.generate_normals()
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.roughness = 1.
	var draw := valley.mesh_instance(root,tool.commit(),material)
	draw.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	draw.set_meta("diagnostic_layer",4)
