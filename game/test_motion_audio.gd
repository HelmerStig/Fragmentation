extends SceneTree

const Fight = preload("res://fight.gd")
class Probe extends "res://motion_audio.gd":
	var played = [[],[]]
	func play_cue(i,row):
		super.play_cue(i,row)
		var player = pools[i].back()
		assert(is_equal_approx(player.volume_linear,row[2]))
		assert(is_equal_approx(player.pitch_scale,row[3]))
		played[i].append(player.stream.resource_path.get_file().get_basename())

func _init():
	run.call_deferred()

func run():
	var sim = Fight.new()
	sim.training_mode = true
	var audio = Probe.new()
	var played = audio.played
	root.add_child(audio)
	assert(audio.cues.size()==72)
	for i in 2:
		sim.reset()
		audio.reset()
		played[i].clear()
		for n in 40:
			var command = Fight.SUPER_ONE if n==0 else 0
			sim.step(command if i==0 else 0,command if i==1 else 0)
			audio.update(sim)
			if n<Fight.CHARGE: assert(played[i].size()==1)
		assert(played[i][0]==["charge-kkk-1","charge-slave-1"][i])
		assert(played[i].count(["voice-kkk-inferno-sync","voice-slave-iron-barrage-sync"][i])==1)
	sim.reset()
	assert(audio.contact_bank.size()==9)
	for stream in audio.contact_bank.values(): assert(stream.get_length()>0)
	for stream in audio.streams.values(): assert(stream.get_length()>0)
	for move in ["Idle","Crouch","WalkForward","WalkBackward","Jump","JumpForward","JumpBackward","DashForward","DashBackward","SweepKnockdown","AirHurt","HeavyKnockback","WakeUp"]+Fight.NORMALS+Fight.SPECIALS[sim.fighters[0].id]:
		audio.reset()
		for i in 2:
			played[i].clear()
			var action = move if move not in Fight.SPECIALS.KKK else Fight.SPECIALS[sim.fighters[i].id][Fight.SPECIALS.KKK.find(move)]
			sim.change(sim.fighters[i],action)
		for tick in 120:
			for f in sim.fighters:
				f.age = minf(tick,ceil(sim.clip(f).duration_ticks)-1)
			audio.update(sim)
		for i in 2:
			var expected = []
			for row in audio.cues[sim.fighters[i].id+"/"+sim.fighters[i].action]: expected.append(row[1])
			var actual = played[i].map(func(s): return "step" if s.begins_with("step-") else s)
			assert(actual==expected,move+str(actual))
	audio.reset()
	sim.reset()
	for i in 2: played[i].clear()
	for tick in 90:
		sim.step(Fight.DOWN,Fight.DOWN)
		audio.update(sim)
	assert(played[0].count("crouch")==1 and played[1].count("crouch")==1)
	# Reverse between footfalls. Tick 6 maps exactly to Slave's second backstep.
	for tick in 8:
		sim.step(Fight.RIGHT,Fight.LEFT)
		audio.update(sim)
	for i in 2: played[i].clear()
	sim.step(Fight.LEFT,Fight.RIGHT)
	audio.update(sim)
	assert(played[0].is_empty() and played[1].is_empty())
	audio.reset()
	sim.reset()
	for tick in 212:
		sim.step(0,0)
		audio.update(sim)
	assert(played[0].count("robe-fold")==2 and played[1].count("chain-link")==2)
	for scenario in ["miss","guard","hit"]:
		sim.reset()
		audio.reset()
		for i in 2: played[i].clear()
		if scenario!="miss": sim.fighters[1].x=sim.fighters[0].x+148
		for tick in 35:
			sim.step(Fight.MEDIUM if tick==0 else 0,Fight.RIGHT if scenario=="guard" else 0)
			audio.update(sim)
		assert(played[0].count("whoosh-punch-medium")==1)
		assert(played[1].count("punch-medium")==int(scenario=="hit"))
		assert(played[1].count("block-high")==int(scenario=="guard"))
	for enabled in [true,false]:
		audio.enhanced = enabled
		audio.reset()
		played[1].clear()
		sim.reset()
		sim.impacts.append({"target":1,"kick":true,"strength":2,"crouched":false,"blocked":false,"counter":true})
		audio.update(sim)
		assert(played[1].count("counter")==int(enabled))
		var first = audio.pools[1][-3 if enabled else -2]
		assert(first.stream==(audio.contact_bank if enabled else audio.streams)["kick-heavy"])
		assert(first.pitch_scale>=.964 and first.pitch_scale<=1.036)
	audio.reset()
	await create_timer(.15).timeout
	audio.free()
	print("OK 72 movement and attack audio timelines")
	quit()
