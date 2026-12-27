extends RefCounted

const COST = 100
const MAXIMUM = 600
const START = 26
const END = 30

static func advance(sim,f,buttons):
	if f.drive_delay>0: f.drive_delay-=1
	elif f.action!="DriveImpact": f.drive=mini(MAXIMUM,f.drive+1)
	if f.action=="DriveImpact":
		f.age+=1
		f.previous=buttons
		var glide = smoothstep(6.,START,f.age)-smoothstep(6.,START,f.age-1)
		f.x+=roundi(f.face*glide*184.)
		if f.age>=sim.clip(f).duration_ticks: sim.change(f,"Idle")
		return true
	if not (buttons & ~f.previous & sim.DRIVE) or f.drive<COST or f.throw_tick>=0: return false
	var cancel=f.action in sim.NORMALS and f.action not in sim.AIR_NORMALS and f.connected and sim.tick<=f.cancel_until
	if not cancel and f.action not in sim.WALK+["Idle","Crouch","DashForward"]: return false
	sim.change(f,"DriveImpact")
	f.drive-=COST
	f.drive_delay=120
	f.absorbed=0
	f.previous=buttons
	f.motion=0
	f.bare_tick=-100
	f.tap=0
	f.connected=false
	sim.events.append("drive-"+f.id)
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

static func crush(sim,hit,v):
	if hit.get("special","")!="DriveImpact": return false
	v.stun_meter=sim.MAX_STUN
	v.dizzy_ticks=sim.DIZZY_TICKS
	# Keep the airborne fall. WakeUp consumes the pending Dizzy.
	if hit.air_hit: return false
	v.stun=12
	v.push=hit.dir*7.
	v.tap=0
	sim.change(v,"HurtMedium")
	v.age=sim.clip(v).impact_tick
	sim.freeze=16 if hit.counter else 11
	return true
