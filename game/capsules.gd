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
	"Nazy":[91,91,91,92,95,99,107,113,122,128,134,137,141,143,143,144],
	"KKK":[98,104,109,119,125,125,130,140,145,148,149,158,162,165,169,176,176,176],
	"Slave":[87,88,90,93,101,107,114,118,124,128,134,137,143,145,146,146,146,146,146,146,146,145,145,145,144,144]
}

static func crouch_parts(m,f):
	var hood = m.character=="KKK"
	var tops = CROUCH_TOP[m.character]
	var top = tops[clampi(int(f.frame)-(8 if hood else 1),0,tops.size()-1)] if m.move=="Crouch" else tops.back()
	var t = float(top-tops.front())/(tops.back()-tops.front())
	var x = roundi(lerpf(277,302,t) if hood else lerpf(255,280,t))
	var hip = roundi(lerpf(284,301,t) if hood else lerpf(246,266,t))
	var radius = 33 if hood else 27
	return [
		{"id":"head","capsule":[x,top+radius,x+4,top+(54 if hood else 32),radius]},
		{"id":"body","capsule":[roundi(lerpf(255,265,t)),top+(98 if hood else 85),roundi(249-8*t),hip,54 if hood else 57]},
		{"id":"legs","capsule":[249,hip+28,252,365,47]}
	]

static func anchor(m):
	return int(m.frames[0].region[2]*256./m.frames[0].region[3])

# Nazy's active limbs and crop, in 512 px gameplay cells.
const NAZY_STRIKES = {
	"CrouchingHeavyKick":[351,350,472,383,23],
	"CrouchingLightKick":[342,347,458,375,22],
	"CrouchingLightPunch":[327,221,378,235,22],
	"CrouchingMediumKick":[338,348,475,377,24],
	"CrouchingMediumPunch":[395,241,477,184,19],
	"JumpingHeavyKick":[298,306,363,357,31],
	"JumpingHeavyPunch":[334,253,436,330,31],
	"JumpingLightKick":[292,232,333,275,29],
	"JumpingLightPunch":[329,181,407,229,22],
	"JumpingMediumKick":[337,252,425,305,24],
	"JumpingMediumPunch":[375,281,421,451,17],
	"StandingHeavyKick":[324,199,438,112,25],
	"StandingHeavyPunch":[360,190,477,183,28],
	"StandingLightKick":[327,281,446,301,23],
	"StandingLightPunch":[371,194,506,178,15],
	"StandingMediumKick":[328,281,404,247,24],
	"StandingMediumPunch":[386,165,506,154,16]
}

static func strike(m,f):
	if m.character=="Nazy" and NAZY_STRIKES.has(m.move):
		return [{"id":"hit_0","capsule":NAZY_STRIKES[m.move].duplicate()}]
	var slave = m.character=="Slave"
	var c
	match m.move:
		"JumpingLightPunch":
			c = [326,140,432,130,21] if slave else [336,162,398,166,19]
		"JumpingMediumPunch":
			c = [285,202,328,256,26] if slave else [332,272,385,338,21]
		"JumpingHeavyPunch":
			var t = clampf((f.frame-m.impact)/6.,0.,1.)
			c = [326-34*t,264+40*t,467,444+22*t,18] if slave else [326-24*t,244+30*t,392-46*t,278+52*t,28]
		"JumpingLightKick":
			c = [339,226,440,217,27] if slave else [302,222,347,304,29]
		"JumpingMediumKick":
			c = [329,209,445,204,30] if slave else [331,245,418,221,26]
		"JumpingHeavyKick":
			c = [322,278,384,373,32] if slave else [305,309,380,368,31]
		"CrouchingLightKick":
			c = [336,340,420,377,23] if slave else [321,340,380,377,19]
		"CrouchingMediumKick":
			c = [360,313,469,337,24] if slave else [288,349,408,367,22]
		"CrouchingHeavyKick":
			var t = smoothstep(m.impact,m.impact+(3 if slave else 6),f.frame)
			c = [292,326,453+31*t,348,26] if slave else [307,321,436+37*t,378,23]
		"CrouchingLightPunch":
			c = [334,201,450,187,20] if slave else [336,252,401,230,15]
		"CrouchingMediumPunch":
			c = [333,237,411,277,19] if slave else [348,296,447,373,18]
		"CrouchingHeavyPunch":
			if m.character=="Nazy":
				# Sweep from the crop tip on the last wind-up frame to the raised glove.
				if f.frame==m.impact:
					return [{"id":"hit_0","capsule":[345,192,405,188,23]},
						{"id":"hit_1","capsule":[405,188,226,23,23]}]
				c = [226,98,226,23,23]
			elif slave:
				c = [447,287,712,317 if f.frame==16 else 298,14]
			else:
				var lift = smoothstep(15.,21.,f.frame)
				c = [278,133-26*lift,309-12*lift,69-31*lift,24]
		"StandingLightKick":
			c = [348,257,452,284,25] if slave else [345,313,420,360,21]
			if slave and f.frame==7: c = [346,263,435,294,24]
		"StandingMediumKick":
			c = [297,231,411,204,26] if slave else [315,234,414,210,23]
		"StandingHeavyKick":
			var t = clampf((f.frame-m.impact)/float(4 if slave else 10),0.,1.)
			c = [335,166,463,111,27] if slave else [329,192,444,roundi(104+32*t),25]
		"StandingLightPunch":
			c = [315,176,399 if f.frame<9 else 417,151,19] if slave else [318,200,411,186,15]
		"StandingMediumPunch":
			c = [312,244,391,217,24] if slave else [334,232,451,255,18]
		"StandingHeavyPunch":
			if slave:
				c = [514,170,725,131+14*(int(f.frame)-19),14]
			else:
				c = [[348,116,398,146,20],[354,166,439,201,23],[359,205,426,262,23]][clampi(int(f.frame)-13,0,2)]
		_:
			c = [317,173,414,159,23]
	return [{"id":"hit_0","capsule":c}]

const NORMAL_POSES = {
	"Nazy/CrouchingHeavyKick":[351,196,346,214,309,247,297,309,197,378],
	"Nazy/CrouchingHeavyPunch":[282,112,289,136,278,193,271,276],
	"Nazy/CrouchingLightKick":[327,197,328,218,292,253,286,314,195,376],
	"Nazy/CrouchingLightPunch":[289,183,291,205,269,253,259,314],
	"Nazy/CrouchingMediumKick":[401,190,396,207,349,252,317,304],
	"Nazy/CrouchingMediumPunch":[331,178,334,207,301,252,283,311],
	"Nazy/JumpingHeavyKick":[299,130,301,150,253,182,273,268,343,333],
	"Nazy/JumpingHeavyPunch":[286,125,287,145,250,184,222,266,145,370],
	"Nazy/JumpingLightKick":[266,126,268,147,250,192,241,265,233,324],
	"Nazy/JumpingLightPunch":[267,123,271,150,251,193,250,264,238,335],
	"Nazy/JumpingMediumKick":[264,125,267,149,244,189,238,265,193,333],
	"Nazy/JumpingMediumPunch":[303,126,305,148,263,188,234,264,181,345],
	"Nazy/StandingHeavyKick":[231,128,234,150,234,199,261,274],
	"Nazy/StandingHeavyPunch":[286,174,289,194,268,236,255,301],
	"Nazy/StandingLightKick":[334,124,337,146,306,194,309,267,342,360],
	"Nazy/StandingLightPunch":[293,135,295,155,267,202,261,287],
	"Nazy/StandingMediumKick":[188,110,193,136,204,190,214,263,175,358],
	"Nazy/StandingMediumPunch":[285,128,290,145,264,185,257,280],
	"KKK/JumpingLightPunch":[284,145,288,167,251,197,225,279,180,397],
	"KKK/JumpingMediumPunch":[316,178,320,202,277,236,255,293,222,339],
	"KKK/JumpingHeavyPunch":[306,179,311,204,267,232,248,289,221,339],
	"KKK/JumpingLightKick":[284,141,288,162,251,195,245,261,265,341],
	"KKK/JumpingMediumKick":[282,145,284,165,258,198,254,270,209,325],
	"KKK/JumpingHeavyKick":[285,145,287,165,257,205,256,276,271,330],
	"Slave/JumpingLightPunch":[283,115,285,135,260,158,236,221,194,365],
	"Slave/JumpingMediumPunch":[276,115,280,135,244,165,242,224,208,321],
	"Slave/JumpingHeavyPunch":[273,115,277,135,241,165,241,224,211,301],
	"Slave/JumpingLightKick":[273,115,276,134,249,163,233,227,201,407],
	"Slave/JumpingMediumKick":[280,115,282,135,251,161,254,230,286,310],
	"Slave/JumpingHeavyKick":[285,115,289,135,260,162,256,231,309,290],
	"KKK/CrouchingLightKick":[313,209,321,230,275,262,267,301,309,366],
	"KKK/CrouchingMediumKick":[180,226,194,249,193,288,234,336,185,368],
	"KKK/CrouchingHeavyKick":[261,235,272,253,264,277,286,323,283,366],
	"Slave/CrouchingLightKick":[294,181,292,195,247,233,251,282,164,367],
	"Slave/CrouchingMediumKick":[361,199,350,213,303,249,293,291,326,369],
	"Slave/CrouchingHeavyKick":[346,250,321,256,281,265,251,318,235,366],
	"KKK/CrouchingLightPunch":[302,208,310,230,260,271,242,306],
	"KKK/CrouchingMediumPunch":[346,230,359,253,301,283,248,316],
	"KKK/CrouchingHeavyPunch":[279,117,284,148,258,198,246,280],
	"Slave/CrouchingLightPunch":[293,170,295,181,264,217,248,261],
	"Slave/CrouchingMediumPunch":[322,187,329,204,290,238,251,268],
	"Slave/CrouchingHeavyPunch":[415,176,419,189,397,231,369,268],
	"KKK/StandingLightKick":[321,150,333,178,293,213,289,275,309,370],
	"KKK/StandingMediumKick":[254,120,265,151,228,198,231,260,189,369],
	"KKK/StandingHeavyKick":[284,106,291,132,279,182,302,238,303,369],
	"Slave/StandingLightKick":[312,121,312,148,279,184,287,247,326,370],
	"Slave/StandingMediumKick":[213,121,220,147,193,184,202,245,166,369],
	"Slave/StandingHeavyKick":[267,116,272,140,270,175,309,230,314,369],
	"KKK/StandingLightPunch":[286,144,295,170,267,214,245,283],
	"KKK/StandingMediumPunch":[327,181,339,205,296,235,244,286],
	"KKK/StandingHeavyPunch":[333,153,346,180,302,214,248,283],
	"Slave/StandingLightPunch":[266,120,270,144,259,192,248,257],
	"Slave/StandingMediumPunch":[307,152,308,175,281,213,246,263],
	"Slave/StandingHeavyPunch":[403,121,406,146,388,190,377,260]
}

func list(mode,m,f):
	var id = key(m,f)
	if data[mode].has(id):
		return data[mode][id].duplicate(true)
	if mode==1:
		if f.phase!="active":
			return []
		return strike(m,f)
	if m.move in ["SweepKnockdown","Grounded","WakeUp"]: return []
	if m.move in ["Crouch","CrouchBlock","HurtCrouched"] and CROUCH_TOP.has(m.character):
		return crouch_parts(m,f)
	var x = anchor(m)-256
	var pose_key = m.character+"/"+m.move
	if NORMAL_POSES.has(pose_key):
		var target = NORMAL_POSES[pose_key]
		var coords = [267+x,131,272+x,155,255+x,194,249+x,284]
		if m.move.begins_with("Crouching"):
			var low = crouch_parts(m,f)
			coords = low[0].capsule.slice(0,4)+low[1].capsule.slice(0,4)
			for j in range(0,8,2): coords[j] += x
		var blend = smoothstep(m.start,m.impact,f.frame) if f.frame<m.impact else 1.-smoothstep(m.impact,m.end,f.frame)
		if f.phase=="active": blend = 1.
		for i in coords.size(): coords[i] = roundi(lerpf(coords[i],target[i],blend))
		var foot = Vector2(252+x,365)
		if target.size()==10: foot = foot.lerp(Vector2(target[8],target[9]),blend)
		return [{"id":"head","capsule":coords.slice(0,4)+[33]},
			{"id":"body","capsule":coords.slice(4,8)+[54]},
			{"id":"legs","capsule":[coords[6],coords[7]+28,roundi(foot.x),roundi(foot.y),47]}]
	return [{"id":"head","capsule":[267+x,131,272+x,155,33]},
		{"id":"body","capsule":[255+x,194,249+x,284,54]},
		{"id":"legs","capsule":[245+x,312,252+x,365,47]}]

static func pose(m, age):
	var result=m.frames[0]
	for f in m.frames:
		if f.at_tick>age: break
		result=f
	return result

static func endpoint(f,c,i,origin=256):
	return Vector2((c[i]-origin)*f.face,c[i+1]-412)*1.11+Vector2(f.x,-f.y)

func contact(attacker,move,victim,reaction):
	return contact_point(attacker,move,victim,reaction)!=null

func contact_point(attacker,move,victim,reaction):
	var strikes=list(1,move,pose(move,attacker.age))
	var targets=list(0,reaction,pose(reaction,victim.age))
	for hit in strikes:
		var a=hit.capsule
		for part in targets:
			var b=part.capsule
			var near=Geometry2D.get_closest_points_between_segments(
				endpoint(attacker,a,0,anchor(move)),endpoint(attacker,a,2,anchor(move)),
				endpoint(victim,b,0,anchor(reaction)),endpoint(victim,b,2,anchor(reaction)))
			if near[0].distance_to(near[1])<=(a[4]+b[4])*1.11:
				return near[0].lerp(near[1],a[4]/float(a[4]+b[4]))
	return null
