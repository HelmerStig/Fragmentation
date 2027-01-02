extends SceneTree
const F = preload("res://fight.gd")
var sim = F.new(460)

func step(side,input):
	sim.step(input if side==0 else 0,input if side==1 else 0)

func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		sim.lineup=pair
		if not run_pair():
			quit(1)
			return
	print("OK Drive Rush both sides")
	quit()

func run_pair():
	sim.training_mode = true
	for i in 2:
		var forward = F.RIGHT if i==0 else F.LEFT
		for mode in ["rush","dash","early","late","impact","empty","low","high","hit","poor","miss"]:
			sim.reset()
			var f = sim.fighters[i]
			var v = sim.fighters[1-i]
			var combo = mode in ["hit","poor"]
			if mode=="empty": f.drive=0
			if mode=="poor": f.drive=200
			if combo or mode=="miss":
				if combo: v.x=f.x+f.face*148
				step(i,F.MEDIUM)
				for t in 9:
					if sim.impacts: break
					step(i,0)
				assert(f.connected==combo)
			var hold=0 if mode in ["dash","late","impact"] else (F.PARRY if mode=="early" else F.DEFLECT)
			step(i,forward|hold)
			step(i,hold)
			if mode=="impact":
				step(i,forward|F.DRIVE)
				assert(f.action=="DriveImpact" and not f.rush)
				continue
			step(i,forward|hold)
			if mode=="late": step(i,F.DEFLECT)
			while sim.freeze>0: step(i,0)
			if combo: step(i,0)
			if mode in ["empty","poor","dash","late","miss"]:
				assert(not f.rush and f.action!="DriveImpact",mode)
				if mode=="dash":assert(f.action=="DashForward")
				continue
			assert(f.rush and f.drive==(300 if combo else 478),mode)
			var start = f.x
			step(i,0)
			if mode in ["low","high","hit"]:
				step(i,F.DOWN|F.HEAVY_KICK if mode=="low" else F.PUNCH)
				assert(not f.rush and f.action==("CrouchingHeavyKick" if mode=="low" else "StandingLightPunch"))
				assert(F.Drive.surge_energy(sim,f)==1.)
				if combo:
					for t in 10:
						step(i,0)
						if sim.impacts: assert(F.Drive.surge_energy(sim,f)==1.)
					assert(f.display_hits==2)
				else:
					for t in 60: step(i,0)
					assert(F.Drive.surge_energy(sim,f)==0.)
			else:
				for t in F.Drive.RUSH_TICKS-1: step(i,0)
				assert(not f.rush and absi(f.x-start)==F.Drive.RUSH_DISTANCE)
		sim.reset()
		for key in [forward,0,forward]: step(i,key)
		assert(sim.fighters[i].action=="DashForward" and not sim.fighters[i].rush)
		assert(sim.fighters[i].drive==600)
		var start_x = sim.fighters[i].x
		var dash_ticks = ceili(sim.clip(sim.fighters[i]).duration_ticks)
		assert(dash_ticks==(28 if sim.fighters[i].id=="Nazy" else 19))
		for t in dash_ticks: step(i,0)
		assert(absi(sim.fighters[i].x-start_x)*3==F.Drive.RUSH_DISTANCE)
		sim.reset()
		var rival = sim.fighters[1-i]
		rival.x = sim.fighters[i].x+sim.fighters[i].face*512
		var rival_start = rival.x
		for command in [forward|F.DEFLECT,F.DEFLECT,forward|F.DEFLECT]: step(i,command)
		for t in F.Drive.RUSH_TICKS: step(i,0)
		assert(rival.x==rival_start and absi(sim.fighters[i].x-rival.x)==148)
		sim.reset()
		sim.fighters[1-i].x=sim.fighters[i].x+sim.fighters[i].face*180
		for command in [forward|F.DEFLECT,F.DEFLECT,forward|F.DEFLECT,0,F.PUNCH]: step(i,command)
		for t in 12:
			if sim.impacts: break
			step(i,0)
		assert(sim.impacts and F.Drive.surge_energy(sim,sim.fighters[i])==1.)
		step(i,F.PUNCH)
		while sim.freeze: step(i,0)
		step(i,0)
		assert(sim.fighters[i].lights==2 and F.Drive.surge_energy(sim,sim.fighters[i])==0.)
	return true
