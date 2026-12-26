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

# Top of the hood/head in each trimmed Crouch cell, in 512 px atlas units.
const CROUCH_TOP = {
	"KKK":[98,104,109,119,125,125,130,140,145,148,149,158,162,165,169,176,176,176],
	"Slave":[87,88,90,93,101,107,114,118,124,128,134,137,143,145,146,146,146,146,146,146,146,145,145,145,144,144]
}

static func crouch_parts(m,f):
	var hood = m.character=="KKK"
	var tops = CROUCH_TOP[m.character]
	var top = tops[clampi(int(f.frame)-(8 if hood else 1),0,tops.size()-1)]
	var t = (top-98.)/78. if hood else (top-87.)/59.
	var x = roundi(lerpf(277,302,t) if hood else lerpf(255,280,t))
	var hip = roundi(lerpf(284,301,t) if hood else lerpf(246,266,t))
	var radius = 33 if hood else 27
	return [
		{"id":"head","capsule":[x,top+radius,x+4,top+(54 if hood else 32),radius]},
		{"id":"body","capsule":[roundi(lerpf(255,265,t)),top+(98 if hood else 85),roundi(249-8*t),hip,54 if hood else 57]},
		{"id":"legs","capsule":[249,hip+28,252,365,47]}
	]

func list(mode,m,f):
	var id = key(m,f)
	if data[mode].has(id):
		return data[mode][id].duplicate(true)
	if mode==1:
		if f.phase!="active":
			return []
		return [{"id":"hit_0","capsule":[317,173,414,159,23]}]
	if m.move=="Crouch" and CROUCH_TOP.has(m.character):
		return crouch_parts(m,f)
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
