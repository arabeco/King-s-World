extends "res://cidade/vale.gd"

var banks: Array = []
var lake := Vector4.ZERO
var terraces: Array[Vector3] = []

func terrain_resolution(key: Vector2i) -> int:
	var west := float(key.x)*PATCH
	var east := west+PATCH
	var segment := float(key.y)*PATCH
	for row in 5:
		var z := segment+4.0*row
		var edge := bank_row(z)
		if edge.x-1.0 < east and edge.y+1.0 > west:
			return 48
	if lake.x-lake.z-1.<east and lake.x+lake.z+1.>west and absf(segment+8.0-lake.y)<9.0+lake.w:
		return 48
	return 24


func bank_row(z: float) -> Vector2:
	var index := clampf(z*2.0,0.,banks.size()-1)
	var before: Array = banks[floori(index)]
	var after: Array = banks[ceili(index)]
	return Vector2(float(before[0]),float(before[1])).lerp(Vector2(float(after[0]),float(after[1])),fposmod(index,1.))

func river_x(z: float) -> float:
	var row := bank_row(z)
	return (row.x+row.y)*.5

func river_width(z: float) -> float:
	var row := bank_row(z)
	return (row.y-row.x)*.5

func height_at(point: Vector2) -> float:
	var edges := bank_row(point.y)
	var distance := maxf(edges.x-point.x,point.x-edges.y)
	var lake_distance := ((point-Vector2(lake.x,lake.y))/Vector2(lake.z,lake.w)).length()
	var shoreline := (.13*sin(point.y*2.05)+.11*sin(point.y*.71+point.x))*(1.-smoothstep(.1,1.,absf(distance)))
	var shore := minf(distance+.36+shoreline,(lake_distance-1.)*2.2+.36)
	var town_edge := 999.
	for town in terraces:
		town_edge = minf(town_edge,point.distance_to(Vector2(town.x,town.y))-town.z)
	var hills := pow(.5+.5*sin(point.x*.22+point.y*.13),2.)*1.12
	hills += pow(.5+.5*cos(point.x*.31-point.y*.20),3.)*.65
	var land := hills*smoothstep(.4,7.7,town_edge)*smoothstep(.65,4.8,distance)
	return lerpf(-.65,land,smoothstep(-.33,.31,shore))
