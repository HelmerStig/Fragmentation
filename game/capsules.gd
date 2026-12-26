extends RefCounted

var directory
const FILES = ["manual-hurtboxes.json","manual-hitboxes.json"]
var data = [{},{}]
var invalid = false

func _init(path_root="res://data_overrides/"):
	directory=path_root
	for mode in 2:
		var path = directory+FILES[mode]
		if FileAccess.file_exists(path):
			var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
			if parsed is Dictionary:
				data[mode] = parsed
			else:
				invalid = true

func save():
	if invalid:
		return false
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(directory))
	for i in 2:
		var path = ProjectSettings.globalize_path(directory+FILES[i])
		var file = FileAccess.open(path+".tmp",FileAccess.WRITE)
		if not file:
			return false
		file.store_string(JSON.stringify(data[i],"\t")+"\n")
		file.flush()
		var ok = file.get_error()==OK
		file.close()
		if not ok or DirAccess.rename_absolute(path+".tmp",path)!=OK:
			return false
	return true

static func key(m, f):
	return "%s/%s/%d" % [m.character,m.move,f.frame]

func list(mode,m,f):
	var id = key(m,f)
	if data[mode].has(id):
		return data[mode][id].duplicate(true)
	if mode==1:
		if f.phase!="active":
			return []
		return [{"id":"hit_0","capsule":[317,173,414,159,23]}]
	return [{"id":"head","capsule":[267,131,272,155,33]},
		{"id":"body","capsule":[255,194,249,284,54]},
		{"id":"legs","capsule":[245,312,252,365,47]}]

static func pose(m, age):
	var result=m.frames[0]
	for f in m.frames:
		if f.at_tick>age: break
		result=f
	return result

static func endpoint(f,c,i):
	return Vector2((c[i]-256)*f.face,c[i+1]-412)*1.11+Vector2(f.x,-f.y)

func contact(attacker,move,victim,reaction):
	var strikes=list(1,move,pose(move,attacker.age))
	var targets=list(0,reaction,pose(reaction,victim.age))
	for hit in strikes:
		var a=hit.capsule
		for part in targets:
			var b=part.capsule
			var near=Geometry2D.get_closest_points_between_segments(
				endpoint(attacker,a,0),endpoint(attacker,a,2),
				endpoint(victim,b,0),endpoint(victim,b,2))
			if near[0].distance_to(near[1])<=(a[4]+b[4])*1.11:
				return true
	return false
