extends RefCounted

const POSES = ["Victory01","Victory02","Victory03","TimeOver"]

static func step(sim):
	var t = sim.round_over_ticks
	if t >= sim.round_over_limit(): return
	var timeout = sim.round_over == "TIME OVER"
	var delay = 1 if timeout else (32 if sim.cinematic_ko else 18)
	if t == 1:
		sim.shots.clear()
		sim.freeze = 0
		sim.throws.owner = -1
	if t < delay:
		# Hold the contact, then advance the follow-through at quarter speed.
		if t > 5 and t % 4 == 0:
			sim.tick += 1
			for f in sim.fighters:
				f.age = minf(f.age+1,sim.clip(f).duration_ticks-1)
		return
	sim.tick += 1
	for i in 2:
		var f = sim.fighters[i]
		var won = i == sim.round_winner
		if t == delay:
			f.veil = 0.
			f.flash = 0
			f.display_until = 0
			f.dizzy_ticks = 0
			f.face = 1 if f.x < sim.fighters[1-i].x else -1
			if won:
				sim.change(f,POSES[(sim.round_number-1)%3])
			elif timeout:
				sim.change(f,"TimeOver")
			elif f.action=="Grounded" or (f.action=="AirHurt" and f.landed):
				sim.change(f,"Grounded")
			else:
				sim.change(f,"HeavyKnockback")
				f.landed = false
		f.y = maxi(0,f.y-16)
		if f.action=="HeavyKnockback":
			var edge = 128-sim.stage_extension
			f.x = clampi(f.x-f.face*maxi(0,8-int(f.age/3)),edge,1280-edge)
			if not f.landed and sim.boxes.pose(sim.clip(f),f.age).frame >= (31 if f.id=="Slave" else 36):
				f.landed = true
				sim.dust_events.append({"x":f.x,"power":2,"dir":-f.face})
			if f.age+1>=sim.clip(f).duration_ticks: sim.change(f,"Grounded")
		f.age = minf(f.age+1,sim.clip(f).duration_ticks-1)
