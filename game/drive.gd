extends RefCounted

const COST = 100
const MAXIMUM = 600
const EXTRA_BLOCK = 4
const WALL_RANGE = 150
const WALL_FLIGHT = 6
const WALL_HOLD = 42
const WALL_BONUS = 18

static func exhaust(sim,f):
	f.overload = true
	f.drive_delay = 0
	f.rush_buffer = false
	f.rush_tap = -100
	if f.action=="Parry": sim.change(f,"Idle")
	sim.events.append("overload-"+f.id)

static func recover(sim,f):
	if not f.overload:
		if f.drive==0: exhaust(sim,f)
		return
	f.drive = mini(MAXIMUM,f.drive+1)
	if f.drive==MAXIMUM:
		f.overload = false
		sim.events.append("restored-"+f.id)
const START = 26
const END = 30
const RUSH_TICKS = 23
const RUSH_DISTANCE = 648
const PARRY_START = 20
const PARRY_DRAIN = 2
const PERFECT_FREEZE = 16

static func intercept(sim,hit):
	var f = sim.fighters[hit.target]
	if f.action!="Parry" or hit.get("grab",false) or hit.get("special","")=="Throw": return
	var perfect = sim.tick-f.parry_start<2
	hit.parried = true
	hit.perfect = perfect
	hit.blocked = true
	hit.damage = 0
	hit.break_guard = false
	f.deflect_until = sim.tick+22
	f.deflect_label = "PERFECT DEFLECT" if perfect else "DEFLECT"
	f.drive = mini(MAXIMUM,f.drive+(100 if perfect else 55))
	f.perfect = f.perfect or perfect
	sim.freeze = maxi(sim.freeze,PERFECT_FREEZE if perfect else 5)

static func deflect_held(sim,buttons):
	return bool(buttons & sim.DEFLECT) or (buttons & sim.PARRY)==sim.PARRY

static func parry(sim,f,buttons):
	var held = deflect_held(sim,buttons)
	if f.action=="Parry":
		var reply = f.riposte
		if f.perfect and not held and not reply:
			reply = buttons & ~f.previous & sim.ATTACK_MASK
			if reply: reply |= buttons & sim.DOWN
		if reply:
			sim.begin_normal(f,reply,bool(reply & sim.DOWN))
			f.previous = buttons
			return true
		f.perfect = false
		if not held:
			sim.change(f,"Idle")
			return false
		f.drive = maxi(0,f.drive-PARRY_DRAIN)
	else:
		if not held or deflect_held(sim,f.previous) or f.drive<PARRY_START or f.throw_tick>=0: return false
		var early = f.action in ["StandingMediumPunch","StandingMediumKick","CrouchingMediumPunch","CrouchingMediumKick"] and f.age<2 and not f.connected
		# Drive runs before locomotion releases hitstun and wake-up this tick.
		var recovering=f.dizzy_ticks==0 and ((f.action in sim.REACTIONS and f.stun==1) or (f.action=="WakeUp" and f.age+1>=sim.clip(f).duration_ticks))
		if not early and not recovering and f.action not in sim.WALK+["Idle","Crouch"]: return false
		if recovering and f.action in sim.REACTIONS:
			f.x+=f.push
			f.y=maxi(0,f.y-24)
		sim.change(f,"Parry")
		f.parry_start = sim.tick
		f.drive -= PARRY_START
		f.motion = 0
		f.bare_tick = -100
		f.tap = 0
		f.stun = 0
		f.age = sim.clip(f).impact_tick
	f.previous = buttons
	f.drive_delay = 120
	return true

static func read_rush(sim,f,buttons):
	if f.overload: return
	var pressed = buttons & ~f.previous
	var forward = sim.RIGHT if f.face==1 else sim.LEFT
	var back = sim.LEFT if f.face==1 else sim.RIGHT
	if not deflect_held(sim,buttons) or buttons & (back|sim.DOWN|sim.JUMP):
		f.rush_tap = -100
	elif pressed & forward:
		if sim.tick-f.rush_tap<=sim.DASH_WINDOW:
			f.rush_buffer = true
		f.rush_tap = sim.tick

static func surge_energy(sim,f):
	if f.rush: return 1.-.44*smoothstep(12.,18.,f.age)
	if f.surge_phase<0.: return 0.
	var impact = sim.clip(f).impact_tick
	return 1.-smoothstep(impact+1.,impact+8.,f.age)

static func rush_step(sim,f,buttons):
	var attacks = buttons & ~f.previous & sim.ATTACK_MASK
	f.previous = buttons
	if attacks:
		var phase = f.age
		sim.begin_normal(f,attacks,bool(buttons & sim.DOWN))
		f.surge_phase = phase
		return
	var end = sim.clip(f).duration_ticks-1.
	var t = roundi(f.age*RUSH_TICKS/end)
	# Front-loaded travel leaves time to confirm a close-range follow-up.
	var remaining = RUSH_TICKS-t
	var travel = roundi(RUSH_DISTANCE*pow(remaining/float(RUSH_TICKS),2.))-roundi(RUSH_DISTANCE*pow((remaining-1.)/RUSH_TICKS,2.))
	var other = sim.fighters[1-sim.fighters.find(f)]
	if other.y<125 and other.veil<.35:
		travel = mini(travel,maxi(0,(other.x-f.x)*f.direction-148))
	f.x += f.direction*travel
	f.age = end*(t+1)/RUSH_TICKS
	if t+1>=RUSH_TICKS: sim.change(f,"Idle")

static func advance(sim,f,buttons):
	var waiting = f.drive_delay>0
	if waiting: f.drive_delay-=1
	var handled = handle_input(sim,f,buttons)
	# Spend before passive regeneration, including an exact last segment.
	if not f.overload and not waiting and not handled:
		f.drive=mini(MAXIMUM,f.drive+1)
	return handled

static func handle_input(sim,f,buttons):
	if f.rush:
		rush_step(sim,f,buttons)
		return true
	if f.action=="DriveImpact":
		f.age+=1
		f.previous=buttons
		var glide = smoothstep(6.,START,f.age)-smoothstep(6.,START,f.age-1)
		f.x+=roundi(f.face*glide*184.)
		if f.age>=sim.clip(f).duration_ticks: sim.change(f,"Idle")
		return true
	if f.overload:
		# Ignore a denied Deflect instead of interpreting it as a medium kick.
		if deflect_held(sim,buttons): f.previous |= buttons & sim.PARRY
		return false
	var cancel=f.action in sim.NORMALS and f.action not in sim.AIR_NORMALS and f.connected and sim.tick<=f.cancel_until
	if cancel or f.action in sim.WALK+["Idle","DashForward","Parry","Crouch"]:
		read_rush(sim,f,buttons)
	var rush = f.rush_buffer
	f.rush_buffer = false
	if not rush or f.drive<COST:
		if parry(sim,f,buttons): return true
		if deflect_held(sim,buttons): f.previous |= buttons & sim.PARRY
	if not rush and not (buttons & ~f.previous & sim.DRIVE): return false
	var cost = COST*3 if rush and cancel else COST
	if f.drive<cost or f.throw_tick>=0: return false
	if not cancel and f.action not in sim.WALK+["Idle","Crouch","DashForward"] and not (rush and f.action=="Parry"): return false
	sim.change(f,"DashForward" if rush else "DriveImpact")
	f.rush = rush
	f.rush_tap = -100
	if rush:
		f.age = 0
		f.direction = f.face
		sim.dust_events.append({"x":f.x,"power":1,"dir":-f.face})
	f.drive-=cost
	f.drive_delay=120
	f.absorbed=0
	f.previous=buttons
	f.motion=0
	f.bare_tick=-100
	f.tap=0
	f.connected=false
	sim.events.append(("rush-" if rush else "drive-")+f.id)
	return true

static func contacts(sim):
	for i in 2:
		var f=sim.fighters[i]
		var v=sim.fighters[1-i]
		if f.action!="DriveImpact" or f.connected or f.age<START or f.age>=END: continue
		var gap=(v.x-f.x)*f.face
		if gap<0 or gap>306 or v.y>226 or sim.invulnerable(v): continue
		var away=sim.LEFT if v.face==1 else sim.RIGHT
		var guard=v.action in ["Block","CrouchBlock"] or (v.action in ["WalkBackward","Crouch"] and (v.previous & away)!=0)
		var punish=v.action=="DriveImpact" or (v.action in sim.NORMALS and v.age>sim.clip(v).impact_tick)
		sim.impacts.append({"target":1-i,"point":Vector2(v.x-f.face*49,-227),"strength":2,"dir":f.face,
			"kick":false,"blocked":false,"crouched":false,"low":false,"air":false,"air_hit":v.y>0,
			"anti_air":false,"special":"DriveImpact","counter":punish or f.absorbed>0,"break_guard":guard})
		f.connected=true
	# Decide armor before changing either fighter so simultaneous attacks are deterministic.
	for hit in sim.impacts:
		var v=sim.fighters[hit.target]
		if v.action!="DriveImpact" or v.age>=START or v.absorbed>=2: continue
		if hit.has("super_index") or hit.get("grab",false): continue
		v.absorbed+=1
		hit.armored=true
		hit.blocked=true
		hit.damage=0

static func wall_step(sim,v):
	var elapsed = sim.tick-v.wall_start
	v.age = minf(6.,elapsed)
	if elapsed<=WALL_FLIGHT:
		var u = float(elapsed)/WALL_FLIGHT
		v.x = roundi(lerpf(v.wall_from,v.wall_edge,u))
		v.y = roundi(86.*u*(2.-u))
		if elapsed==WALL_FLIGHT:
			sim.wall_burst = {"tick":sim.tick,"x":v.x,"dir":v.wall_dir,"boost":v.wall_boost,"target":v.id,"slot":sim.fighters.find(v)}
			sim.events.append("wall-crush")
			sim.dust_events.append({"x":v.x,"power":2,"dir":-v.wall_dir})
		return
	v.wall_hold-=1
	if v.wall_hold==0:
		v.push = -v.wall_dir*4.
		v.vy = 1.

static func crush(sim,hit,v):
	if hit.get("special","")!="DriveImpact": return false
	v.stun_meter=sim.MAX_STUN
	v.dizzy_ticks=sim.DIZZY_TICKS
	# Keep the airborne fall. WakeUp consumes the pending Dizzy.
	if hit.air_hit: return false
	var edge = 1152+sim.stage_extension if hit.dir>0 else 128-sim.stage_extension
	if absf(edge-v.x)<=WALL_RANGE and v.hp>0:
		sim.change(v,"AirHurt")
		v.wall_from = v.x
		v.wall_edge = edge
		v.wall_start = sim.tick
		v.wall_dir = hit.dir
		v.wall_boost = v.overload
		v.wall_hold = WALL_HOLD+(WALL_BONUS if v.overload else 0)
		v.landed = false
		v.tap = 0
		v.air_buffer = 0
		v.vy = 0.
		v.push = 0.
		v.y = 1
		sim.freeze = 11
		return true
	v.stun=12
	v.push=hit.dir*7.
	v.tap=0
	sim.change(v,"HurtMedium")
	v.age=sim.clip(v).impact_tick
	sim.freeze=16 if hit.counter else 11
	return true
