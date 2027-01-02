extends SceneTree
const F=preload("res://fight.gd")
var sim=F.new()
func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		sim.lineup=pair
		if not run_pair():
			quit(1)
			return
	print("OK Wall Crush")
	quit()

func run_pair():
	sim.training_mode=true
	sim.stage_extension=840
	for i in 2:
		for dir in [-1,1]:
			for mode in ["normal","guard","combo","overload","outside","deflect","screen"]:
				sim.reset()
				var f=sim.fighters[i]
				var v=sim.fighters[1-i]
				var edge=1152+sim.stage_extension if dir==1 else 128-sim.stage_extension
				v.x=edge-dir*(151 if mode=="outside" else 60)
				if mode=="screen":v.x=640+dir*512
				f.x=v.x-dir*338
				f.face=dir
				v.face=-dir
				if mode=="overload": v.drive=0
				var wall=-1
				var held=0
				var dizzy=false
				var follow=false
				var hits=0
				for t in 265:
					var a=F.DRIVE if t==0 else 0
					if mode=="combo" and wall>=0:
						if f.action=="Idle" and not follow:
							a=F.PUNCH
							follow=true
					var b=0
					if mode=="guard": b=F.DOWN|(F.RIGHT if dir==1 else F.LEFT)
					if mode=="deflect" and t>=25:b=F.PARRY
					sim.step(a if i==0 else b,b if i==0 else a)
					if "wall-crush" in sim.events:
						assert(wall<0 and v.x==edge and v.y>0)
						wall=t
					if wall>=0 and v.wall_hold>0:held+=1
					if v.action=="Dizzy":dizzy=true
					if sim.impacts: hits+=1
				assert((wall>=0)==(mode not in ["deflect","outside","screen"]),mode)
				if mode=="combo":assert(hits==2 and held<42,"combo "+str(i)+" "+str(dir))
				elif wall>=0:assert(held==(60 if mode=="overload" else 42) and dizzy,mode)
				if mode=="guard": assert(v.hp==100)
				if mode=="deflect":assert(not dizzy)
	return true
