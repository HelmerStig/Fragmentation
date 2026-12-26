extends SceneTree
const Fight = preload("res://fight.gd")

func _init():
	var sim = Fight.new(300)
	sim.training_mode = true
	for move in ["Purification","Hellfire","SpectralMarch","PhantomKick"]:
		var last_start = 100
		var last_recovery = 0
		var last_speed = 0.
		for power in 3:
			sim.reset()
			var f = sim.fighters[0]
			var dir = Fight.LEFT if move=="Hellfire" else Fight.RIGHT
			var dash = move in ["SpectralMarch","PhantomKick"]
			var button = [Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK][power] if dash else [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY][power]
			for input in [Fight.DOWN,Fight.DOWN|dir,dir|button]: sim.step(input,0)
			var start = 0
			var elapsed = 0
			var shots = 0
			for t in 200:
				var input = button if move=="SpectralMarch" or (move=="PhantomKick" and t==24) else 0
				var frozen = sim.freeze>0
				sim.step(input,0)
				if frozen: continue
				elapsed += 1
				if f.action=="Idle": break
				if move=="SpectralMarch": assert(f.action==move)
				if f.action==move and not start and f.age>=Fight.SPECIAL_TIMING[move][0]:
					start = elapsed
					if move in ["Purification","Hellfire"]:
						assert(elapsed==[16,14,12][power])
					if move=="Purification":
						assert(sim.shots.size()==1 and sim.shots[0].speed>last_speed)
						last_speed = sim.shots[0].speed
				if sim.shots.size() and sim.shots[0].age==0: shots+=1
			assert(start>0 and start<last_start and elapsed-start>last_recovery)
			assert(shots==int(move=="Purification"))
			print(move," ",start," + ",elapsed-start)
			last_start = start
			last_recovery = elapsed-start
	for kick in [false,true]:
		sim.reset()
		var f = sim.fighters[0]
		f.x=440
		sim.fighters[1].x=780
		for input in [Fight.DOWN,Fight.DOWN|Fight.RIGHT,Fight.RIGHT,0,0,0,0]: sim.step(input,0)
		assert(f.action=="SpectralMarch" and f.power==1)
		var hits = 0
		for t in 100:
			var old_x = f.x
			sim.step(Fight.LIGHT_KICK if kick and t==35 else 0,0)
			assert(absi(f.x-old_x)<85)
			hits+=sim.impacts.size()
		assert(hits==int(kick) and f.action=="Idle")
	for button in [Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK]:
		sim.reset()
		var f = sim.fighters[0]
		for input in [Fight.DOWN,Fight.RIGHT|button]: sim.step(input,0)
		assert(f.action=="SpectralMarch")
		while f.action=="SpectralMarch":
			assert(sim.invulnerable(f))
			assert(not sim.special_contact(1,"ChainHook",Vector2.ZERO,-1))
			# Put an incoming fireball directly on KKK at each animation tick.
			sim.shots.assign([{"owner":1,"dir":-1,"age":-1,"burst":-1,"speed":1.15,"x":f.x+325*Fight.FX_UNIT}])
			sim.resolve_specials()
			assert(sim.impacts.is_empty() and sim.shots[0].burst==-1)
			sim.shots.clear()
			sim.step(0,0)
		assert(not sim.invulnerable(f))
		assert(sim.special_contact(1,"ChainHook",Vector2.ZERO,-1))
	print("OK strengths, held kick, bare motion, cross-through and invulnerability")
	quit()
