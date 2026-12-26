extends SceneTree
const Fight = preload("res://fight.gd")
const BUTTONS = [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY,Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK]

func _init():
	var sim = Fight.new()
	sim.training_mode = true
	for side in 2:
		for j in 6:
			var modes = ["hit","guard","low","forward","back"]
			if side==1 and j==5: modes.append("late_guard")
			for mode in modes:
				sim.reset()
				var f = sim.fighters[side]
				var v = sim.fighters[1-side]
				var move = Fight.AIR_NORMALS[j]
				var forward = Fight.RIGHT if side==0 else Fight.LEFT
				var direction = forward if mode=="forward" else (Fight.LEFT if side==0 else Fight.RIGHT) if mode=="back" else 0
				var travel = 0 if not direction else 1 if mode=="forward" else -1
				f.x = 640
				v.x = 640+f.face*(500 if travel else 148)
				var attack_at = 0 if travel else 37-int(sim.clips[f.id+"/"+move].impact_tick)
				var hits = 0
				var started = false
				for t in 70:
					var input = Fight.JUMP|direction if t==0 else 0
					if sim.tick==attack_at: input |= BUTTONS[j]
					# Slave's edited heavy kick can connect one tick before the nominal impact.
					var guard = forward if mode=="guard" and sim.tick>=36 else Fight.DOWN|forward if mode=="low" else 0
					if mode=="late_guard" and sim.tick>=37: guard = forward
					sim.step(input if side==0 else guard,guard if side==0 else input)
					if f.action==move:
						assert(f.y>0)
						started = true
					for hit in sim.impacts:
						hits+=1
						if mode=="late_guard": assert(t==36)
						assert(hit.air and hit.blocked==(mode=="guard") and hit.kick==(j>=3))
				assert(started and f.action=="Idle" and f.y==0)
				assert(hits<=1 and (hits==1 or mode not in ["hit","guard","late_guard"]),str([side,move,mode,hits]))
				assert(f.x==640+f.face*342*travel)
	print("OK 61 aerial scenarios")
	quit()
