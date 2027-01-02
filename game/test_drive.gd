extends SceneTree
const Fight=preload("res://fight.gd")
var sim=Fight.new(180)
func _init():
	for pair in [["KKK","Slave"],["Nazy","Slave"],["KKK","Nazy"],["Slave","Nazy"],["Nazy","KKK"]]:
		sim.lineup=pair
		if not run_pair():
			quit(1)
			return
	print("OK Drive Impact")
	quit()

func run_pair():
	sim.training_mode=true
	for i in 2:
		for mode in ["high","low","counter","empty","hit","miss","grab","stun"]:
			sim.reset()
			var f=sim.fighters[i]
			var v=sim.fighters[1-i]
			var away=Fight.RIGHT if i==0 else Fight.LEFT
			if mode=="empty":f.drive=0
			if mode=="miss": v.x+=f.face*300
			if mode=="grab":v.x=f.x+f.face*160
			if mode=="stun":
				sim.change(f,"HurtMedium")
				f.stun=12
			var crush=false
			var hit=false
			for t in 92:
				var a=Fight.DRIVE if t==0 else 0
				var b=0
				if mode=="high": b=away
				if mode=="low": b=away|Fight.DOWN
				if mode=="counter" and t==10:b=Fight.DRIVE
				if mode=="grab" and t==3:b=Fight.PUNCH|Fight.LIGHT_KICK
				sim.step(a if i==0 else b,b if i==0 else a)
				if t==0 and mode not in ["empty","stun"]:assert(f.drive==500 and f.action=="DriveImpact")
				if t==0 and mode in ["empty","stun"]:assert(f.action!="DriveImpact")
				if v.action=="Dizzy":crush=true
				for h in sim.impacts:
					if h.get("special","")=="DriveImpact" and not h.get("armored",false):hit=true
			print(i,mode," ",hit," ",crush," ",f.action)
			assert(crush==(mode in ["high","low","hit"]),mode)
			assert(hit==(mode in ["high","low","hit","counter"]),mode)
			if mode=="counter":assert(f.action=="Dizzy")
			if mode=="low":
				for t in 170: sim.step(0,0)
				assert(v.action=="Idle" and v.stun_meter==0.)
		sim.reset()
		var target=sim.fighters[1-i]
		var airborne=false
		for t in 200:
			var atk=Fight.DRIVE if t==0 else 0
			var jump=Fight.JUMP if t==18 else 0
			sim.step(atk if i==0 else jump,jump if i==0 else atk)
			if target.action=="AirHurt":
				airborne=true
				assert(target.dizzy_ticks==Fight.DIZZY_TICKS)
			if target.action=="Dizzy":break
		assert(airborne and target.action=="Dizzy" and target.y==0)
	sim.reset()
	sim.fighters[0].x=555
	sim.fighters[1].x=725
	for t in 70:
		sim.step(Fight.DRIVE if t==0 else 0,Fight.PUNCH if t==1 else 0)
	assert(sim.fighters[0].absorbed==1 and sim.fighters[1].action=="Dizzy")
	sim.reset()
	sim.step(Fight.DRIVE,0)
	for t in 3:
		sim.impacts.clear()
		sim.special_contact(1,"GroundBreaker",Vector2.ZERO,-1)
		sim.Drive.contacts(sim)
		assert(sim.impacts[0].get("armored",false)==(t<2))
	return true
