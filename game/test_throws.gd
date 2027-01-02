extends SceneTree
const Fight=preload("res://fight.gd")
const GRAB=Fight.PUNCH|Fight.LIGHT_KICK
func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		if not run_pair(pair):
			quit(1)
			return
	print("OK throws")
	quit()

func run_pair(pair):
	var sim=Fight.new(86)
	sim.lineup=pair
	sim.training_mode=true
	for i in 2:
		for side in [-1,1]:
			for mode in ["front","back","tech","miss","jump","guard","simultaneous","corner","stagger","wall"]:
				sim.reset()
				var f=sim.fighters[i]
				var v=sim.fighters[1-i]
				f.face=side
				v.face=-side
				f.x=640-side*86
				v.x=640+side*(330 if mode=="miss" else 86)
				if mode=="corner":
					f.x=640-side*512
					v.x=f.x+side*160
				if mode=="wall":
					v.x=640+side*512
					f.x=v.x-side*148
				var hits=0
				for tick in 140:
					var atk=GRAB if tick==0 else 0
					if mode in ["back","corner"] and tick==0: atk|=Fight.LEFT if side==1 else Fight.RIGHT
					if mode=="stagger": atk=Fight.PUNCH if tick==0 else (GRAB if tick==2 else 0)
					var defend=0
					if mode=="tech" and tick==10 or mode=="simultaneous" and tick==0: defend=GRAB
					if mode=="jump" and tick==2: defend=Fight.JUMP
					if mode=="guard" and tick<8: defend=Fight.DOWN|(Fight.RIGHT if side==1 else Fight.LEFT)
					sim.step(atk if i==0 else defend,defend if i==0 else atk)
					if sim.throws.owner>=0:
						for j in 2: assert(sim.throws.pose(sim,j).has("region"))
						if f.id=="Slave":
							var expected = sim.throws.SWING if sim.throws.back else sim.throws.SKULL
							assert(sim.throws.pose(sim,i).texture==expected)
						if sim.throws.shoulder() and f.id=="KKK":
							assert(sim.throws.pose(sim,i).texture==sim.throws.BACK_SHEET)
							if sim.throws.time==18:
								assert(f.x==v.x and v.y>0 and v.face==side)
								assert(sim.throws.pose(sim,1-i).texture.contains("AirHurt"))
						if pair==["KKK","Slave"] and sim.throws.collar() and sim.throws.time==16:
							assert(v.y>=90 and absi(v.x-f.x)<=100)
							assert(sim.throws.pose(sim,0).texture==sim.throws.FRONT_SHEET)
							assert(sim.throws.pose(sim,1).texture==sim.throws.COLLAR_SHEET)
						if sim.throws.collar() and sim.throws.time==sim.throws.RELEASE:
							assert(sim.throws.pose(sim,1-i).texture.contains("AirHurt"))
					for hit in sim.impacts:
						assert(hit.special=="Throw" and hit.damage>0)
						if f.id=="Slave" and mode not in ["back","corner"]:
							assert(hit.headbutt and sim.freeze==9 and hit.point.y< -200)
						else:
							assert(not hit.headbutt and v.landed)
						hits+=1
					assert(v.x>=128 and v.x<=1152)
				assert(hits==(0 if mode in ["miss","tech","jump","simultaneous"] else 1),str([i,side,mode,hits]))
				assert(v.action=="Idle" and f.action=="Idle")
				if hits: assert(signi(v.x-f.x)==(-side if mode in ["back","corner"] else side))
	return true
