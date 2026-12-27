extends RefCounted

const START = 5
const TECH = 7
const RANGE = 208
const SLAM = 29
const RELEASE = 18
var owner = -1
var time = 0
var origin = 0
var target = 0
var direction = 1
var back = false

func collar():
	return owner==0 and not back

func chord(sim,f,input):
	var mask = sim.PUNCH|sim.LIGHT_KICK
	return (input & sim.ATTACK_MASK)==mask and (f.previous & mask)!=mask

func advance(sim,f,input):
	if f.throw_tick>=0:
		f.throw_tick+=1
		f.age = minf(f.throw_tick*.8,sim.clip(f).duration_ticks-1.)
		if f.throw_tick>=26:
			f.throw_tick = -1
			sim.change(f,"Idle")
		return true
	if not chord(sim,f,input): return false
	var early = f.action in ["StandingLightPunch","StandingLightKick"] and f.age<2 and not f.connected
	if not early and f.action not in sim.WALK+["Idle","Crouch","DashForward"]: return false
	sim.change(f,"StandingMediumPunch")
	f.connected = true
	f.throw_tick = 0
	f.throw_landed = false
	f.throw_back = bool(input & (sim.LEFT if f.face==1 else sim.RIGHT))
	f.tap = 0
	f.motion = 0
	f.bare_tick = -100
	return true

func escape(sim):
	owner = -1
	for f in sim.fighters:
		sim.change(f,"Block")
		f.throw_tick = -1
		f.stun = 12
		f.push = -f.face*12.
		f.age = sim.clip(f).duration_ticks*.45
	sim.events.append("throw-break")
	sim.freeze = 3

func contact(sim):
	for i in 2:
		var f = sim.fighters[i]
		var v = sim.fighters[1-i]
		if f.throw_tick!=START or absi(v.x-f.x)>RANGE: continue
		if v.throw_tick>=0 and v.throw_tick<=START:
			escape(sim)
			return
		if v.y>0 or v.action in sim.JUMPS+sim.DOWN_SEQUENCE+sim.HIT_REACTIONS or sim.invulnerable(v): continue
		if v.action in sim.RULES[v.id].SUPER_NAMES or v.carrier>=0: continue
		if v.action in ["Block","CrouchBlock"] and v.stun>0: continue
		owner = i
		time = 0
		back = f.throw_back
		direction = f.face
		origin = f.x
		target = v.x
		sim.last_striker = i
		f.throw_tick = -1
		f.hits = 0
		f.damage = 0
		v.grab = false
		v.throw_tick = -1
		v.push = 0.
		v.tap = 0
		v.motion = 0
		v.bare_tick = -100
		sim.change(v,"HurtMedium")
		sim.events.append("throw-grip")
		return

# During the throw both poses share one clock. Side switches bypass pushboxes.
func step(sim,inputs):
	var f = sim.fighters[owner]
	var v = sim.fighters[1-owner]
	time+=1
	var tech = time<=TECH and chord(sim,v,inputs[1-owner])
	f.previous = inputs[owner]
	v.previous = inputs[1-owner]
	if tech:
		escape(sim)
		return
	var edge = 128-sim.stage_extension
	var rise = smoothstep(TECH,19.,time)
	var fall = smoothstep(19.,SLAM,time)
	var turn = smoothstep(11.,26.,time) if back else 0.
	var dir = -direction if back else direction
	var distance = 320 if back else (295 if owner==1 else 385)
	var final_x = clampi(origin+dir*distance,edge,1280-edge)
	var shift = maxi(0,164-(final_x-origin)*dir)
	f.x = origin-dir*roundi(shift*smoothstep(9.,SLAM,time))
	f.face = -direction if turn>=.5 else direction
	v.face = -f.face
	if collar():
		# Follow the hands as they draw the collar inward, then raise the body.
		var lift = smoothstep(TECH,15.,time)
		var grip = lerpf(target,f.x+direction*143.,smoothstep(0.,5.,time))-direction*47.*lift
		var flight = clampf((time-RELEASE)/float(SLAM-RELEASE),0.,1.)
		v.x = roundi(lerpf(grip,final_x,flight*(1.55-.55*flight)))
		v.y = roundi((98.*lift+156.*flight)*(1.-flight))
		if time==RELEASE: sim.events.append("throw-release")
	else:
		var hold = lerpf(target,origin+direction*162.,smoothstep(0.,8.,time))
		v.x = roundi(lerpf(hold,final_x,turn if back else smoothstep(15.,SLAM,time)))
		v.y = roundi((218. if back else 155.)*rise*(1.-fall))
	v.x = clampi(v.x,edge,1280-edge)
	f.age = minf(10.,4.+time*.6)
	v.age = minf(9.,time*.8)
	if time==TECH+1: sim.events.append("throw-lift")
	if time<SLAM: return
	var hit = {"target":1-owner,"point":Vector2(v.x,-48),"strength":2,"dir":dir,"blocked":false,"kick":false,"crouched":false,"anti_air":false,"air_hit":false,"special":"Throw"}
	sim.impacts.append(hit)
	sim.score_hit(hit)
	sim.change(v,"AirHurt")
	var clip = sim.clip(v)
	v.age = clip.frames[(32 if v.id=="Slave" else 30)-int(clip.start)].at_tick
	v.landed = true
	v.land_tick = sim.tick
	v.land_x = v.x
	v.vy = 0.
	v.push = dir*(10. if back else 6.)
	sim.dust_events.append({"x":v.x,"dir":dir,"power":2})
	sim.freeze = 7
	f.throw_tick = 15
	f.throw_landed = true
	f.age = 12
	owner = -1

func pose(sim,i):
	var f = sim.fighters[i]
	if collar():
		if i==0:
			# Two open hands under the chin, a held lift, then follow-through.
			var index = 22+mini(2,time/2)+roundi(3.*smoothstep(TECH,15.,time))
			if time>=RELEASE: index = 27+roundi(24.*smoothstep(RELEASE,SLAM,time))
			return visual(sim.clips["KKK/Hellfire"],index)
		if time<RELEASE:
			return visual(sim.clips[f.id+"/HurtHigh"],mini(17,time+1))
		return visual(sim.clips[f.id+"/AirHurt"],roundi(30.*(time-RELEASE)/(SLAM-RELEASE)))
	if owner<0:
		var recovery = sim.clips[f.id+("/GroundBreaker" if i==1 and not f.throw_back else "/StandingHeavyPunch")]
		var phase = lerpf(.43 if i==1 and not f.throw_back else .63,1.,(f.throw_tick-15.)/11.)
		return visual(recovery,roundi(phase*(recovery.frames.size()-1)))
	if i!=owner:
		if time<10: return sim.boxes.pose(sim.clip(f),f.age)
		var air = sim.clips[f.id+"/AirHurt"]
		var frame = roundi(lerpf(1.,32. if i==1 else 30.,(time-10.)/(SLAM-10.)))
		return visual(air,frame-1)
	if time<=TECH: return sim.boxes.pose(sim.clip(f),f.age)
	var move = "StandingHeavyPunch"
	var progress = (time-TECH)/float(SLAM-TECH)
	if i==1 and not back:
		move = "GroundBreaker"
		progress *= .43
	else:
		progress *= .63
	var clip = sim.clips[f.id+"/"+move]
	return visual(clip,roundi(progress*(clip.frames.size()-1)))

func visual(clip,index):
	var frame = clip.frames[index].duplicate()
	if not frame.has("texture"): frame.texture = clip.texture
	return frame
