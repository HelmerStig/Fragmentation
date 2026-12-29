extends SceneTree

const F=preload("res://fight.gd")
const CPU=preload("res://cpu_controller.gd")

func test_decisions(side):
	var sim=F.new(180)
	sim.training_mode=true
	sim.match_rules=true
	if side==0: sim.lineup=["Slave","KKK"]
	var shatters=0
	var deflects=0
	for seed_value in 16:
		sim.reset_match()
		sim.tick=60 # Test guard choices after the opening observation window.
		var bot=CPU.new()
		bot.rng.seed=seed_value
		var f=sim.fighters[side]
		var rival=sim.fighters[1-side]
		bot.actor=side
		bot.facing=f.face
		bot.wait=20
		bot.hold=F.RIGHT if side==0 else F.LEFT
		sim.shots.append({"owner":1-side,"x":rival.x,"dir":rival.face,"age":4,"burst":-1,"speed":1.15})
		if bot.buttons(sim,side,5)==F.DEFLECT: deflects+=1
		sim.shots.clear()
		bot.reset()
		rival.action="WalkBackward"
		bot.guard_ticks=8
		assert(bot.buttons(sim,side,5)==F.DOWN)
		assert(bot.queue[1]&F.HEAVY_KICK)
		bot.reset()
		rival.action="CrouchBlock"
		bot.guard_ticks=8
		assert(bot.buttons(sim,side,5)==F.DOWN)
		assert(bot.queue[1]&F.HEAVY)
		bot.reset()
		rival.x=f.x+f.face*210
		bot.guard_ticks=14
		if bot.buttons(sim,side,5)==F.DRIVE: shatters+=1
		bot.reset()
		bot.guard_ticks=14
		f.drive=100
		assert(bot.buttons(sim,side,5)!=F.DRIVE)
	return deflects>0 and shatters>0

func test_high_block(side):
	var sim=F.new(72)
	sim.training_mode=true
	sim.match_rules=true
	for seed_value in 16:
		sim.reset_match()
		var bot=CPU.new()
		bot.rng.seed=seed_value
		bot.actor=side
		bot.facing=sim.fighters[side].face
		# The defender is waiting when the opponent starts a heavy punch.
		bot.wait=20
		for frame in 35:
			var attack=F.HEAVY if frame==0 else 0
			var defense=bot.buttons(sim,side,5)
			sim.step(defense if side==0 else attack,attack if side==0 else defense)
			if sim.fighters[side].action=="Block": return true
	return false

func _initialize():
	for side in 2: assert(test_decisions(side))
	for side in 2: assert(test_high_block(side),"Failed high guard on side "+str(side))
	var actions={"KKK":{}, "Slave":{}}
	for scenario in 10:
		var level=1+scenario%5
		for reverse in [false,true]:
			var sim=F.new(232 if scenario<5 else 256)
			if scenario>=5: sim.stage_extension=840
			sim.training_mode=true
			sim.match_rules=true
			if reverse: sim.lineup=["Slave","KKK"]
			sim.reset_match()
			var bots=[CPU.new(),CPU.new()]
			for i in 2: bots[i].rng.seed=200*(scenario+1)+i+int(reverse)*10
			for frame in 24000:
				sim.step(bots[0].buttons(sim,0,level),bots[1].buttons(sim,1,level))
				for f in sim.fighters: actions[f.id][f.action]=true
				if sim.match_winner>=0: break
			print(level," ",sim.lineup," ",sim.match_winner," ",sim.match_damage," ",sim.match_best)
			assert(sim.match_winner>=0)
			assert(sim.match_damage.min()>0)
			if level>=3: assert(sim.match_best.min()>=2)
	for id in actions:
		assert(actions[id].has("Parry"),id+" never used Deflect")
		assert(F.RULES[id].SUPER_NAMES.any(func(move): return actions[id].has(move)))
	assert(actions.KKK.has("Purification") and actions.KKK.has("PhantomKick"))
	assert(actions.Slave.has("ChainHook") and actions.Slave.has("ChainUppercut"))
	print("OK CPU")
	quit()
