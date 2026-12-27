extends RefCounted

var settings: Dictionary
var cache: Dictionary = {}
var order: Array[int] = []
var hits := 0
var builds := 0
var peak := 0
var count: int

func _init(amount: int, config: Dictionary) -> void:
	count = amount
	settings = config

func camera(frame: int) -> Vector3:
	var p := frame / float(settings.frames - 1)
	if count == 0:
		return Vector3(640 + 120 * sin(p * TAU), 450 + 70 * cos(p * TAU), 1.06 + 0.36 * sin(p * PI))
	var regions := ceili(count / float(settings.perRegion))
	return Vector3(340 + settings.regionWidth * (minf(settings.columns, regions) - 0.92) * p,
		220 + maxf(0, ceilf(regions / float(settings.columns)) - 1) * settings.regionHeight * p + 130 * sin(p * PI),
		0.53 + 0.83 * sin(p * PI))

func visible(center: Vector2, zoom: float, view: Vector2) -> Array:
	var region_width := int(settings.regionWidth)
	var region_height := int(settings.regionHeight)
	var columns := int(settings.columns)
	var per_region := int(settings.perRegion)
	var left := maxi(0, floori((center.x - view.x / (2 * zoom) - 130) / region_width))
	var right := mini(columns - 1, floori((center.x + view.x / (2 * zoom) + 130) / region_width))
	var top := maxi(0, floori((center.y - view.y / (2 * zoom) - 170) / region_height))
	var bottom := floori((center.y + view.y / (2 * zoom) + 170) / region_height)
	var out := []
	for row in range(top, bottom + 1):
		for col in range(left, right + 1):
			var id := row * columns + col
			if id * per_region >= count:
				continue
			if cache.has(id):
				hits += 1
				order.erase(id)
				order.push_back(id)
				out.push_back(cache[id])
				continue
			var x := col * region_width
			var y := row * region_height
			var pieces := []
			for i in range(mini(count - id * per_region, per_region)):
				pieces.push_back({"x": x + 42 + (i % 10) * 69 + (i * 11 + id * 13) % 22 - 11,
					"y": y + 31 + floori(i / 10.0) * 54 + (i * 7 + id * 3) % 14 - 7,
					"kind": settings.kinds[(i + id) % settings.kinds.size()], "scale": 0.64 + (i % 5) * 0.055})
			var region := {"x": x, "y": y, "pieces": pieces}
			builds += 1
			cache[id] = region
			order.push_back(id)
			while order.size() > int(settings.residentLimit):
				cache.erase(order.pop_front())
			peak = maxi(peak, order.size())
			out.push_back(region)
	return out
