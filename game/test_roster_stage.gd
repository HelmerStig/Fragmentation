extends SceneTree
const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var menu = root.get_node("ToolsMenu")
	menu.mode = "versus"
	for pair in [["Nazy","KKK"],["KKK","Nazy"],["Nazy","Slave"],["Slave","Nazy"]]:
		menu.lineup = pair
		var stage = load("res://cotton_field.tscn").instantiate()
		root.add_child(stage)
		var view = stage.fighters
		view.set_physics_process(false)
		var sim = view.sim
		var side = pair.find("Nazy")
		assert(sim.fighters[side].id=="Nazy")
		view.intro.muted = true
		view.intro.start()
		for tick in 900:
			if view.intro.actor<0: break
			view.intro.step()
			if tick%8==0: view._process(0.)
		assert(view.intro.actor<0)
		for attacker in 2:
			for back in [false,true]:
				sim.reset_match()
				var f = sim.fighters[attacker]
				var v = sim.fighters[1-attacker]
				f.x = 640-f.face*86
				v.x = 640+f.face*86
				var grab = Fight.PUNCH|Fight.LIGHT_KICK
				if back: grab |= Fight.LEFT if attacker==0 else Fight.RIGHT
				for tick in 160:
					sim.step(grab if tick==0 and attacker==0 else 0,grab if tick==0 and attacker==1 else 0)
					view.motion_audio.update(sim)
					view._process(0.)
					if sim.throws.owner>=0:
						for j in 2:
							var frame = sim.throws.pose(sim,j)
							var path = frame.get("texture",sim.clip(sim.fighters[j]).texture)
							assert(path.begins_with(pair[j]+"/"))
							var sheet = view.sheets[path]
							var r = frame.region
							assert((r[0]+r[2])*2<=sheet.get_width()*3 and (r[1]+r[3])*2<=sheet.get_height()*3)
				assert(v.hp<100 and f.hp==100 and f.action=="Idle" and v.action=="Idle")
				assert(signi(v.x-f.x)==(-1 if back else 1)*(1-2*attacker))
		sim.reset_match()
		for round_index in Fight.WINS_TO_MATCH:
			for tick in 3600:
				var f = sim.fighters[side]
				var v = sim.fighters[1-side]
				var command = 0
				if f.action in ["Idle","WalkForward"]:
					command = Fight.PUNCH if absf(f.x-v.x)<155 else (Fight.RIGHT if side==0 else Fight.LEFT)
				sim.step(command if side==0 else 0,command if side==1 else 0)
				if tick%8==0: view._process(0.)
				if sim.round_over!="": break
			assert(sim.round_winner==side and sim.round_over=="K.O.")
			for tick in sim.round_over_limit():
				sim.step(0,0)
				if tick%8==0: view._process(0.)
		assert(sim.match_winner==side)
		stage.free()
		print("OK match ",pair)
	quit()
