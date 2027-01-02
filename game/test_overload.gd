extends SceneTree
const F=preload("res://fight.gd")
var sim=F.new(80)
func step(i,a,b=0):
	sim.step(a if i==0 else b,b if i==0 else a)
func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		sim.lineup=pair
		if not run_pair():
			quit(1)
			return
	print("OK Overload")
	quit()

func run_pair():
	sim.training_mode=true
	sim.match_rules=true
	for i in 2:
		var forward=F.RIGHT if i==0 else F.LEFT
		var back=F.LEFT if i==0 else F.RIGHT
		sim.reset_match()
		var f=sim.fighters[i]
		f.drive=122
		f.drive_delay=30
		for key in [forward|F.DEFLECT,F.DEFLECT,forward|F.DEFLECT]: step(i,key)
		assert(f.overload and f.rush and f.drive==0)
		assert("overload-"+f.id in sim.events)
		for t in 400: step(i,0)
		assert(f.drive==400 and f.overload)
		for key in [F.PARRY,0,F.DRIVE,0,forward|F.DEFLECT,F.DEFLECT,forward|F.DEFLECT]:
			step(i,key)
			assert(not f.rush and f.action not in ["Parry","DriveImpact"])
		for t in 192: step(i,0)
		assert(f.drive==599 and f.overload)
		step(i,0)
		assert(not f.overload and f.drive==600 and "restored-"+f.id in sim.events)
		step(i,F.DRIVE)
		assert(f.action=="DriveImpact")
		sim.reset_match()
		f=sim.fighters[i]
		f.drive=100
		step(i,F.DRIVE)
		assert(f.overload and f.action=="DriveImpact")
		for t in 26: step(i,0)
		assert(sim.impacts and sim.impacts[0].special=="DriveImpact")
		sim.reset_match()
		f=sim.fighters[i]
		f.drive=0
		for t in 15:
			step(i,back,F.PUNCH if t==0 else 0)
			if sim.impacts: break
		assert(f.action=="Block" and f.stun==11 and f.hp==100)
		var attacker = sim.fighters[1-i].id
		for move in F.SPECIALS[attacker]+F.RULES[attacker].SUPER_NAMES:
			var hit={"target":i,"special":move,"strength":2,"blocked":true}
			var hp=f.hp
			sim.score_hit(hit)
			assert(hit.damage>0 and f.hp==hp-hit.damage)
		sim.next_round()
		assert(not sim.fighters[i].overload and sim.fighters[i].drive==600)
	return true
