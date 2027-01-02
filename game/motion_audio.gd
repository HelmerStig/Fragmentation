extends Node

const ROOT = "res://generated/"
const GROUND_GAIN = [.55,.76,1.]
var cues = {}
var steps = []
var streams = {}
var contact_bank = {}
var enhanced = true
var variation = RandomNumberGenerator.new()
var pools = []
var dialogue = []
var previous = ["",""]
var ages = [-1.,-1.]
var footstep = [0,2]
var muted = false
var announcer = AudioStreamPlayer.new()
var announced_round = 0
var fight_called = false

func announce(key):
	var path = "res://announcer/"+key+".wav"
	if muted or not ResourceLoader.exists(path): return
	announcer.stream = load(path)
	announcer.play()

func _ready():
	add_child(announcer)
	enhanced = get_window().get_meta("impact_v2",true)
	variation.randomize()
	var data = JSON.parse_string(FileAccess.get_file_as_string(ROOT+"motion-audio.json"))
	cues = data.cues
	for move in preload("res://combos/nazy.gd").SPECIALS:
		var key = "Nazy/"+move
		if cues.has(key): continue
		var voice = "final-warning" if move.begins_with("FinalWarning") else "toxic-curtain" if move.begins_with("ToxicCurtain") else "hells-breath"
		cues[key] = [[0,"voice-nazy-"+voice,.75,1.,0.,"dialogue"]]
	steps = data.steps
	for name in steps+data.impacts: streams[name] = load(ROOT+name+".wav")
	for name in ["voice-nazy-gasp","voice-nazy-hurt","voice-nazy-breath"]:
		streams[name] = load(ROOT+name+".wav")
	if ResourceLoader.exists(ROOT+"dizzy-birds.wav"):
		streams["dizzy-birds"] = load(ROOT+"dizzy-birds.wav")
	for name in data.impacts+["counter"]:
		if not name.begins_with("voice-"):
			contact_bank[name] = load(ROOT+"impact-v2/"+name+".wav")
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
		var voice = AudioStreamPlayer.new()
		add_child(voice)
		dialogue.append(voice)

func reset():
	announcer.stop()
	announced_round = 0
	for voice in dialogue: voice.stop()
	for pool in pools:
		for player in pool: player.stop()
	previous.fill("")
	ages.fill(-1.)

func update(sim):
	if sim.match_rules:
		if sim.round_over=="":
			if announced_round!=sim.round_number:
				announced_round=sim.round_number
				fight_called=false
				announce("final-round" if sim.wins.min()==sim.WINS_TO_MATCH-1 else "round-"+str(sim.round_number))
			elif not fight_called and sim.round_ticks<=sim.ROUND_SECONDS*60-51:
				fight_called=true
				announce("fight")
		elif sim.round_over_ticks==0:
			if sim.round_over=="TIME OVER":
				announce("time-over")
			else:
				if not muted:
					play_cue(0,[0,"fall-heavy",.94,.62])
					play_cue(1,[0,"whoosh-punch-heavy",.64,.52])
				announce("double-ko" if sim.round_winner<0 else ("perfect-ko" if sim.round_perfect else "ko"))
		elif sim.round_over_ticks==60:
			announce("draw" if sim.round_winner<0 else sim.fighters[sim.round_winner].id.to_lower()+"-wins")
	if sim.charge>0:
		if sim.charge==sim.CHARGE and not muted:
			var actor = sim.fighters[sim.charging]
			for row in cues[actor.id+"/"+actor.action]:
				if row[0]>=0: break
				play_cue(sim.charging,row)
		return
	if not muted:
		if "wall-crush" in sim.events:
			var side = sim.wall_burst.slot
			play_cue(side,[0,"ground-impact",.88,.75 if sim.wall_burst.boost else .92])
			play_cue(side,[0,"fall-heavy",.74,.81])
			if sim.wall_burst.boost: play_cue(side,[0,"chain-drop",.56,.74])
		for i in 2:
			if "drive-"+sim.fighters[i].id in sim.events:
				var cue = {"KKK":"fire-ignite","Slave":"chain-tension"}.get(sim.fighters[i].id,"vortex-wind")
				play_cue(i,[0,cue,.72,.76])
				play_cue(i,[0,"whoosh-punch-heavy",.63,.65])
			if "rush-"+sim.fighters[i].id in sim.events:
				play_cue(i,[0,"vortex-wind",.43,1.65])
				play_cue(i,[0,"whoosh-punch-heavy",.76,1.3])
			if "overload-"+sim.fighters[i].id in sim.events:
				play_cue(i,[0,"chain-drop",.68,.64])
				play_cue(i,[0,"vortex-wind",.47,.72])
			if "restored-"+sim.fighters[i].id in sim.events:
				play_cue(i,[0,"chain-link",.38,1.48])
		if "throw-break" in sim.events:
			play_cue(0,[0,"block-low",.72,1.12])
		if "throw-grip" in sim.events:
			play_cue(sim.throws.owner,[0,"chain-tension" if sim.throws.swing() else "block-low",.64,.92])
		if "throw-lift" in sim.events:
			var source = sim.throws.owner
			var sound = "chain-whip" if sim.throws.swing() else "whoosh-punch-heavy"
			if sim.throws.collar():
				source = 1-source
				if sim.fighters[source].id=="Slave": play_cue(source,[0,"chain-link",.38,.88])
				sound = "voice-"+sim.fighters[source].id.to_lower()+"-gasp"
			play_cue(source,[0,sound,.76,.95])
		if "throw-release" in sim.events:
			play_cue(sim.throws.owner,[0,"whoosh-punch-heavy",.82,.83])
			if not sim.throws.nazy: play_cue(sim.throws.owner,[0,"fire-ignite",.32,1.26])
		for hit in sim.impacts:
			var target = hit.target
			if hit.get("parried",false):
				play_cue(target,[0,"block-low",.77,.68 if hit.perfect else .95])
				play_cue(target,[0,"chain-link",.85 if hit.perfect else .42,.62 if hit.perfect else .88])
				if hit.perfect: play_cue(target,[0,"ground-impact",.6,.79])
				continue
			if hit.get("armored",false):
				play_cue(target,[0,"block-low",.8,.76])
				continue
			if hit.get("special","")=="DriveImpact":
				play_cue(target,[0,"punch-heavy",.96,.79,0.,enhanced])
				play_cue(target,[0,"ground-impact",.62,1.08])
				continue
			if hit.get("headbutt",false):
				play_cue(target,[0,"punch-heavy",.96,.81,0.,enhanced])
				play_cue(target,[0,"voice-"+sim.fighters[target].id.to_lower()+"-hurt",.67,.96])
				play_cue(1-target,[0,"chain-link",.38,1.08])
				continue
			if hit.get("special","")=="Throw":
				play_cue(target,[0,"fall-heavy",.85,.88])
				if sim.fighters[1-target].id=="Slave": play_cue(target,[0,"chain-drop",.55,.91])
			if not hit.blocked and hit.has("special"):
				var cues_on_hit = {
					"ChainHook":[["chain-drop",.61,1.35],["punch-medium",.58,.91],["voice-kkk-gasp",.48,1.09]],
					"Uppercut":[["punch-heavy",.92,.91],["chain-link",.46,.86],["voice-kkk-hurt",.73,.95]],
					"IronCyclone":[["kick-heavy",.76,1.08],["chain-drop",.54,1.48],["voice-kkk-hurt",.62,1.09]],
					"GroundBreaker":[["kick-heavy",.81,.86],["voice-kkk-gasp",.58,.94]]
				}
				if cues_on_hit.has(hit.special):
					for cue in cues_on_hit[hit.special]:
						var gain = GROUND_GAIN[sim.fighters[1-target].power] if hit.special=="GroundBreaker" and cue[0]=="kick-heavy" else 1.
						play_cue(target,[0,cue[0],cue[1]*gain,cue[2]])
					continue
			var impact = ("kick-" if hit.kick else "punch-")+["light","medium","heavy"][hit.strength]
			if hit.blocked: impact = "block-low" if hit.crouched else "block-high"
			var take = "breath" if hit.blocked else ("gasp" if hit.strength==1 or (hit.kick and hit.strength==0) else "hurt")
			if not hit.blocked and (hit.crouched or hit.get("air_hit",false) or hit.get("anti_air",false)): take = "hurt"
			var vol = .88 if hit.get("anti_air",false) else .78
			if enhanced and (not hit.has("special") or hit.has("super_index")):
				var counter = hit.get("counter",false) and not hit.blocked
				var gain = vol*variation.randf_range(.94,1.)*(.86 if counter else 1.)
				play_cue(target,[0,impact,gain,variation.randf_range(.965,1.035),0.,true])
				if counter: play_cue(target,[0,"counter",.39,.94,0.,true])
			else:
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
		if sim.throws.owner>=0: continue
		if muted or not cues.has(key): continue
		# Reversing a walk retains the gait phase. Don't replay earlier steps.
		if changed: before = -1. if f.age==0 else f.age-1.
		if before==f.age: continue
		var looped = before>f.age
		if f.action=="Dizzy" and (changed or looped) and streams.has("dizzy-birds"):
			play_cue(i,[0,"dizzy-birds",.48,1.])
		if looped and not sim.clip(f).loop: continue
		for row in cues[key]:
			var at = row[0]
			if f.action in sim.LEVEL_THREE and not f.super_contact and at>=sim.clip(f).hits[0].at_tick: continue
			if f.action=="PhantomKick" and f.kick_queued:
				if row[1]=="voice-kkk-spectral-march": continue
				if follow_up and row[1]=="whoosh-kick-heavy" and at<=f.age:
					play_cue(i,row)
					continue
			var crossed = (at>before or at<=f.age) if looped else (at>before and at<=f.age)
			if not crossed: continue
			if f.action=="GroundBreaker" and row[1] in ["ground-impact","ground-wave","chain-drop"]:
				play_cue(i,[at,row[1],row[2]*GROUND_GAIN[f.power],row[3]])
			else:
				play_cue(i,row)

func play_cue(i,row):
	var sound = row[1]
	if row.size()>5 and row[5] is String and row[5]=="dialogue":
		var voice = dialogue[i]
		voice.stream = streams[sound]
		voice.volume_linear = row[2]
		voice.pitch_scale = row[3]
		voice.play(row[4])
		return
	if sound=="step":
		sound = steps[footstep[i]]
		footstep[i] = (footstep[i]+1)%steps.size()
	var pool = pools[i]
	var player = pool.pop_front()
	pool.append(player)
	player.stream = contact_bank[sound] if row.size()>5 and row[5] else streams[sound]
	player.volume_linear = row[2]
	player.pitch_scale = row[3]
	player.play(row[4] if row.size()>4 else 0.)
