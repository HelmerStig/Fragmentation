extends SceneTree
const Commands=preload("res://command_fixture.gd")
const Fight = preload("res://fight.gd")
func _init():
	var sim = Fight.new(180)
	sim.match_rules = true
	sim.training_mode = true
	for i in 2:
		for mode in ["super","timeout","double","ko"]:
			sim.reset_match()
			sim.wins[i] = 1
			var f = sim.fighters[i]
			var v = sim.fighters[1-i]
			f.meter = 300.
			v.hp = 1
			if mode=="double": f.hp=0
			if mode in ["ko","double"]: v.hp=0
			if mode=="timeout": sim.round_ticks=1
			for n in 600:
				var button = Commands.super_input(sim,i,Fight.SUPER_THREE) if n==0 and mode=="super" else 0
				sim.step(button if i==0 else 0,button if i==1 else 0)
				if sim.round_over!="": break
			assert(sim.round_over!="",mode)
			assert(sim.cinematic_ko==(mode=="super"))
			for n in 140: sim.step(Fight.PUNCH,Fight.JUMP)
			assert(v.action==("TimeOver" if mode=="timeout" else "Grounded"))
			if mode=="double":
				assert(f.action=="Grounded" and sim.match_winner==-1)
			else:
				assert(sim.match_winner==i and f.action=="Victory01")
	print("OK round finales")
	quit()
