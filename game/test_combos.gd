extends SceneTree
const F = preload("res://fight.gd")
var sim = F.new(74)
func _init():
	sim.training_mode = true
	for side in 2:
		sim.reset()
		var f = sim.fighters[side]
		var input = F.PUNCH
		var queue = []
		var damage = []
		for t in 200:
			sim.step(input if side==0 else 0,input if side else 0)
			if sim.impacts:
				damage.append(sim.impacts[0].damage)
				assert(f.hits==damage.size())
				assert(f.damage==damage.reduce(func(a,b):return a+b))
				match f.hits:
					1: queue=[F.MEDIUM]
					2: queue=[F.HEAVY] if not side else [F.DOWN,F.LEFT|F.HEAVY]
					3: queue=[F.PUNCH] if side else [F.DOWN,F.RIGHT|F.MEDIUM]
			input=queue.pop_front() if queue else 0
		assert(damage==([4,6,9,8] if side==0 else [4,6,6,8]))
		assert(sim.tick>f.display_until)
	for side in 2:
		sim.reset()
		var f = sim.fighters[side]
		var input = F.DOWN | (F.MEDIUM if side else F.MEDIUM_KICK)
		var strikes = []
		for t in 100:
			sim.step(0 if side else input,input if side else 0)
			input = 0
			if sim.impacts:
				strikes.append(f.action)
				assert(f.hits==strikes.size())
			if sim.freeze==5: input = F.DOWN
			if sim.freeze==4: input = (F.RIGHT if side else F.LEFT)|F.MEDIUM
		assert(strikes==(["CrouchingMediumPunch","IronCyclone"] if side else ["CrouchingMediumKick","Hellfire"]),str(strikes))
	for mode in ["miss","guard","early","invalid","late","held","rapid"]:
		sim.reset()
		var f = sim.fighters[0]
		if mode=="miss": sim.fighters[1].x+=420
		var medium = false
		var hits = 0
		for t in 55:
			var btn = F.PUNCH if t==0 or mode=="held" else 0
			if t==(3 if mode=="early" else 15 if mode=="late" else 5):
				if mode not in ["held","rapid"]: btn = F.HEAVY if mode=="invalid" else F.MEDIUM
			if mode=="rapid" and sim.freeze==2: btn = F.PUNCH
			sim.step(btn,F.RIGHT if mode=="guard" else 0)
			if f.action=="StandingMediumPunch": medium = true
			assert(f.action!="StandingHeavyPunch")
			hits+=sim.impacts.size()
			if mode=="guard": assert(f.hits==0 and sim.fighters[1].hp==100)
		assert(medium==(mode in ["guard","early"]),mode)
		if mode=="rapid": assert(hits<=3 and hits>1)
		if mode=="held": assert(hits==1)
	# Force repeated aerial contacts at a fixed height to exercise the juggle cap.
	sim.reset()
	var v = sim.fighters[1]
	sim.change(v,"Jump")
	v.y = 96
	for i in 4:
		sim.impacts.clear()
		sim.shots.assign([{"x":v.x-240,"dir":1,"owner":0,"age":-1,"burst":-1,"speed":1.}])
		sim.resolve_normals()
		assert(sim.impacts.size()==int(i<3))
	assert(v.juggles==2 and sim.fighters[0].hits==3)
	for f in sim.fighters:
		var names = F.RULES[f.id].SUPER_NAMES
		for level in 3:
			f.action = names[level]
			f.cancel_until = sim.tick
			for dest in range(1,4):
				assert(sim.can_cancel_super(f,dest)==(dest==level+2))
			f.cancel_until = sim.tick-1
			assert(not sim.can_cancel_super(f,2))
	print("OK combo routes, scaling, hit confirm, buffer, juggle and super gates")
	quit()
