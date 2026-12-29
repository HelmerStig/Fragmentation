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
			while f.first_key: sim.step(button if dash else 0,0)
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
	for family in ["GroundBreaker","IronCyclone","ChainHook"]:
		var previous_start = 100
		var previous_recovery = 0
		for power in 3:
			sim.reset()
			var f = sim.fighters[1]
			var dir = Fight.LEFT if family=="ChainHook" else Fight.RIGHT
			var button = [Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK][power] if family=="GroundBreaker" else [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY][power]
			for input in [Fight.DOWN,Fight.DOWN|dir,dir|button]: sim.step(0,input)
			while f.first_key: sim.step(0,0)
			var move = family
			assert(f.action==move and f.power==power)
			var start = 0
			var active_end = 0
			var elapsed = 0
			var pivot = sim.clip(f).impact_tick
			var span = Fight.SPECIAL_ACTIVE[move][0]
			for t in 180:
				var frozen = sim.freeze>0
				sim.step(0,0)
				if frozen: continue
				elapsed += 1
				if f.action=="Idle": break
				if not start and f.age>=pivot: start = elapsed
				if not active_end and f.age>=pivot+span: active_end = elapsed
			assert(f.action=="Idle" and start>0 and active_end>start)
			assert(start<previous_start and elapsed-active_end>previous_recovery)
			print(move," ",start," + ",active_end-start," + ",elapsed-active_end)
			previous_start = start
			previous_recovery = elapsed-active_end
	for punch in [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY]:
		for mode in ["held","single","early","freeze","pull","blocked","miss","kick","late"]:
			sim.reset()
			var slave = sim.fighters[1]
			if mode=="miss": slave.x+=120
			for input in [Fight.DOWN,Fight.DOWN|Fight.LEFT,Fight.LEFT|punch]: sim.step(0,input)
			while slave.first_key: sim.step(0,punch if mode=="held" else 0)
			var hits = 0
			var uppercut = false
			var tapped = false
			for t in 170:
				var button = punch if mode=="held" else 0
				if not tapped:
					if (mode=="freeze" and sim.freeze>0) or (mode=="early" and t==5) or (mode=="late" and slave.age>=50.) or (mode in ["pull","blocked","miss","kick"] and slave.age>=35.):
						button = Fight.LIGHT_KICK if mode=="kick" else punch
						tapped = true
				sim.step(Fight.LEFT if mode=="blocked" and slave.age>=19. else 0,button)
				if slave.action=="ChainUppercut": uppercut = true
				for hit in sim.impacts:
					assert(hit.blocked==(mode=="blocked"))
					hits+=1
			assert(uppercut==(mode in ["freeze","pull"]),str([mode,punch]))
			assert(hits==(2 if uppercut else 0 if mode=="miss" else 1),str([mode,punch,hits]))
	print("OK 27 Chain Hook scenarios")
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
