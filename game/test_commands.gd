extends SceneTree
const F=preload("res://fight.gd")
var sim=F.new(90)

func send(i,keys):
	sim.step(keys if i==0 else 0,keys if i==1 else 0)

func _init():
	sim.training_mode=true
	sim.match_rules=true
	for i in 2:
		var forward=F.RIGHT if i==0 else F.LEFT
		var pairs=[[F.PUNCH,F.MEDIUM],[F.LIGHT_KICK,F.MEDIUM_KICK],[F.MEDIUM,F.HEAVY]]
		for level in 3:
			for order in 2:
				var first=pairs[level][order]
				var second=pairs[level][1-order]
				for gap in 5:
					sim.reset_match()
					var f=sim.fighters[i]
					f.meter=300.
					send(i,F.DOWN)
					send(i,F.DOWN|forward)
					send(i,forward|first|(second if gap==0 else 0))
					for n in gap:
						assert(sim.charging==-1)
						send(i,second if n==gap-1 else 0)
					if gap<=3:
						assert(sim.charging==i,str([i,level,order,gap,f.action]))
						assert(f.action==F.RULES[f.id].SUPER_NAMES[level])
						assert(f.meter==300.-100.*(level+1))
					else: assert(sim.charging==-1 and f.meter==300.)
			for invalid in [[],[F.DOWN],[F.DOWN,forward],[F.DOWN,F.DOWN|forward,forward,0,0,0,0,0,0,0]]:
				sim.reset_match()
				sim.fighters[i].meter=300.
				for key in invalid: send(i,key)
				send(i,F.SUPER_CHORDS[level])
				assert(sim.charging==-1)
			sim.reset_match()
			sim.fighters[i].meter=300.
			send(i,F.PUNCH)
			for t in 15:
				if sim.freeze: break
				send(i,0)
			assert(sim.freeze>0)
			for key in F.super_sequence(sim.fighters[i].face,F.SUPER_CHORDS[level]): send(i,key)
			assert(sim.charging==i)
		for hold in [F.DEFLECT,F.PARRY]:
			sim.reset_match()
			send(i,hold)
			assert(sim.fighters[i].action=="Parry")
			for key in [forward,0,forward]: send(i,hold|key)
			assert(sim.fighters[i].rush)
			sim.reset_match()
			for key in [forward,0,forward|hold]: send(i,key)
			assert(not sim.fighters[i].rush)
		for key in [F.DRIVE,F.HEAVY|F.HEAVY_KICK]:
			sim.reset_match()
			send(i,key)
			assert(sim.fighters[i].action=="DriveImpact")
	print("OK raw commands, both sides, gaps 0-4, meter, cancels and drive")
	quit()
