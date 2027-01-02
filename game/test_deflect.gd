extends SceneTree
const F=preload("res://fight.gd")
var sim=F.new(75)
func step(side,defense,attack):
	sim.step(defense if side==0 else attack,attack if side==0 else defense)
func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		sim.lineup=pair
		if not run_pair():
			quit(1)
			return
	print("OK Deflect")
	quit()

func run_pair():
	sim.training_mode=true
	for i in 2:
		for attack in [F.PUNCH,F.DOWN|F.LIGHT_KICK,F.DRIVE]:
			sim.reset()
			var contact=-1
			for t in 36:
				step(i,0,attack if t==0 else 0)
				if sim.impacts:
					contact=t
					break
			assert(contact>=2)
			for lead in 3:
				sim.reset()
				var f=sim.fighters[i]
				f.drive=300
				for t in contact+1:
					step(i,F.PARRY if t>=contact-lead else 0,attack if t==0 else 0)
				assert(sim.impacts.size()==1)
				assert(sim.impacts[0].parried and sim.impacts[0].perfect==(lead<2))
				assert(f.drive>300 and f.hp==100 and f.stun_meter==0)
				if lead<2:
					step(i,F.PUNCH,0)
					while sim.freeze>0: step(i,0,0)
					step(i,0,0)
					assert(f.action=="StandingLightPunch")
		sim.reset()
		var defender=sim.fighters[i]
		for t in 12:
			step(i,F.PARRY,F.PUNCH|F.LIGHT_KICK if t==1 else 0)
		assert(sim.throws.owner==1-i)
		sim.reset()
		defender=sim.fighters[i]
		defender.drive=24
		defender.drive_delay=10
		for t in 5: step(i,F.PARRY,0)
		assert(defender.overload and defender.drive==2 and defender.action=="Idle")
		sim.reset()
		sim.shots.append({"owner":1-i,"age":-1,"burst":-1,"dir":sim.fighters[1-i].face,"speed":1.,"x":sim.fighters[1-i].x})
		step(i,F.PARRY,0)
		assert(sim.impacts.size()==1 and sim.impacts[0].perfect and sim.shots[0].burst==0)
	return true
