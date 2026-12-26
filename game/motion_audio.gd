extends Node

const ROOT = "res://generated/"
var cues = {}
var steps = []
var streams = {}
var pools = []
var previous = ["",""]
var ages = [-1.,-1.]
var footstep = [0,2]
var muted = false

func _ready():
	var data = JSON.parse_string(FileAccess.get_file_as_string(ROOT+"motion-audio.json"))
	cues = data.cues
	steps = data.steps
	for name in steps+data.impacts: streams[name] = load(ROOT+name+".wav")
	for rows in cues.values():
		for row in rows:
			if row[1]!="step" and not streams.has(row[1]):
				streams[row[1]] = load(ROOT+row[1]+".wav")
	for i in 2:
		var pool = []
		for j in 8:
			var player = AudioStreamPlayer.new()
			add_child(player)
			pool.append(player)
		pools.append(pool)

func reset():
	for pool in pools:
		for player in pool: player.stop()
	previous.fill("")
	ages.fill(-1.)

func update(sim):
	if not muted:
		for hit in sim.impacts:
			var target = hit.target
			if not hit.blocked and hit.has("special"):
				var cues_on_hit = {
					"ChainHook":[["chain-drop",.61,1.35],["punch-medium",.58,.91],["voice-kkk-gasp",.48,1.09]],
					"Uppercut":[["punch-heavy",.92,.91],["chain-link",.46,.86],["voice-kkk-hurt",.73,.95]],
					"IronCyclone":[["kick-heavy",.76,1.08],["chain-drop",.54,1.48],["voice-kkk-hurt",.62,1.09]],
					"GroundBreaker":[["kick-medium",.68,.88],["voice-kkk-gasp",.58,.94]]
				}
				if cues_on_hit.has(hit.special):
					for cue in cues_on_hit[hit.special]: play_cue(target,[0]+cue)
					continue
			var impact = ("kick-" if hit.kick else "punch-")+["light","medium","heavy"][hit.strength]
			if hit.blocked: impact = "block-low" if hit.crouched else "block-high"
			var take = "breath" if hit.blocked else ("gasp" if hit.strength==1 or (hit.kick and hit.strength==0) else "hurt")
			if not hit.blocked and (hit.crouched or hit.get("air_hit",false) or hit.get("anti_air",false)): take = "hurt"
			var vol = .88 if hit.get("anti_air",false) else .78
			play_cue(target,[0,impact,vol,1.])
			play_cue(target,[0,"voice-"+sim.fighters[target].id.to_lower()+"-"+take,.15 if hit.blocked else .38,1.])
	for i in 2:
		var f = sim.fighters[i]
		var key = f.id+"/"+f.action
		var before = ages[i]
		var follow_up = previous[i]=="KKK/SpectralMarch" and f.action=="PhantomKick"
		var changed = previous[i]!=key
		previous[i] = key
		ages[i] = f.age
		if muted or not cues.has(key): continue
		# Reversing a walk retains the gait phase. Don't replay earlier steps.
		if changed: before = -1. if f.age==0 else f.age-1.
		if before==f.age: continue
		var looped = before>f.age
		if looped and not sim.clip(f).loop: continue
		for row in cues[key]:
			var at = row[0]
			if f.action=="PhantomKick" and f.kick_queued:
				if row[1]=="voice-kkk-spectral-march": continue
				if follow_up and row[1]=="whoosh-kick-heavy" and at<=f.age:
					play_cue(i,row)
					continue
			var crossed = (at>before or at<=f.age) if looped else (at>before and at<=f.age)
			if crossed: play_cue(i,row)

func play_cue(i,row):
	var sound = row[1]
	if sound=="step":
		sound = steps[footstep[i]]
		footstep[i] = (footstep[i]+1)%steps.size()
	var pool = pools[i]
	var player = pool.pop_front()
	pool.append(player)
	player.stream = streams[sound]
	player.volume_linear = row[2]
	player.pitch_scale = row[3]
	player.play(row[4] if row.size()>4 else 0.)
