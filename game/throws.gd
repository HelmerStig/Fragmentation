extends RefCounted

const START = 5
const TECH = 7
const RANGE = 208
const SLAM = 29
const RELEASE = 18
const HEAD_HIT = 16
const HEAD_STOP = 9
const SKULL = "Slave/Trimmed/SkullCrusher.png"
const SWING = "Slave/Trimmed/IronSwing.png"
const FRONT_SHEET = "KKK/Trimmed/FrontThrow.png"
const BACK_SHEET = "KKK/Trimmed/BackThrow.png"
const BACK_FRAMES = [8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,26,28,29,30,31,32,33,34,35,36,37,38]
const COLLAR_SHEET = "Slave/Trimmed/GrabbedByNeck.png"
# AutoSprite source poses, from closing the grip to opening the hands.
const GRIP_FRAMES = [9,11,13,15,17,19,24,27,29,30,31,32,33,34,35,37,39,41,42,43,44,45,46,47,48]
const STRUGGLE_FRAMES = [3,4,5,5,6,6,7,8,10,12,15,19,23,28,33,39,45,47]
var owner = -1
var hood = false
var nazy = false
var time = 0
var origin = 0
var target = 0
var direction = 1
var back = false

func collar():
	return owner>=0 and hood and not back

func shoulder():
	return owner>=0 and hood and back

func headbutt():
	return owner>=0 and not hood and not back

func swing():
	return owner>=0 and not hood and back

func chord(sim,f,input):
	var mask = sim.PUNCH|sim.LIGHT_KICK
	return (input & sim.ATTACK_MASK)==mask and (f.previous & mask)!=mask

func advance(sim,f,input):
	# Both attacker and victim need paired poses before enabling throws.
	for id in sim.lineup:
		if not sim.RULES[id].THROWS_ENABLED: return false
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
		nazy = f.id=="Nazy"
		hood = f.id=="KKK" or nazy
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
	var turn = smoothstep(12.,23.,time) if swing() else smoothstep(11.,26.,time)
	var dir = -direction if back else direction
	var distance = 320 if back else 385
	var final_x = clampi(origin+dir*distance,edge,1280-edge)
	var shift = maxi(0,164-(final_x-origin)*dir)
	f.x = origin-dir*roundi(shift*smoothstep(9.,SLAM,time))
	f.face = -direction if back and turn>=.5 else direction
	v.face = -f.face
	if headbutt():
		var pull = smoothstep(0.,HEAD_HIT,time)
		var release = smoothstep(HEAD_HIT,HEAD_HIT+6,time)
		v.x = clampi(roundi(lerpf(target,f.x+direction*(151.+54.*release),pull)),edge,1280-edge)
		f.age = 6.
		v.age = minf(8.,time*.65)
		if time==HEAD_HIT-3: sim.events.append("throw-lift")
		if time==HEAD_HIT:
			impact(sim,Vector2(f.x+dir*111,-246),dir,true)
			sim.freeze = HEAD_STOP
		if time>=HEAD_HIT+6:
			sim.change(v,"HeavyKnockback")
			v.push = dir*13.
			v.landed = false
			recover(f)
		return
	if shoulder():
		# Close the gap before turning, then roll the body across the shoulders.
		var tuck = smoothstep(0.,10.,time)
		var load_body = smoothstep(10.,18.,time)
		var release = clampf((time-18.)/(SLAM-18.),0.,1.)
		var carry = lerpf(target,f.x+direction*105.,tuck)-direction*105.*load_body
		if nazy: carry += direction*121.*(1.-smoothstep(7.,11.,time))
		v.x = roundi(lerpf(carry,final_x,release*(1.4-.4*release)))
		v.y = roundi((68.*smoothstep(10.,17.,time)+156.*release)*(1.-release))
		if time>=11: v.face = direction
	elif collar():
		# Follow the hands as they draw the collar inward, then raise the body.
		var pull = smoothstep(2.,6.,time)
		var lift = smoothstep(10.,16.,time)
		var reach = 128.-53.*pull+23.*smoothstep(6.,11.,time)
		var grip = lerpf(target,f.x+direction*reach,smoothstep(0.,3.,time))
		var flight = clampf((time-RELEASE)/float(SLAM-RELEASE),0.,1.)
		v.x = roundi(lerpf(grip,final_x,flight*(1.55-.55*flight)))
		v.y = roundi((90.*lift+160.*flight)*(1.-flight))
		if nazy:
			var reach_x = f.x+direction*(226+mini(12,time*2))
			var release_weight = 1.-clampf((time-RELEASE)/8.,0.,1.)
			v.x = roundi(lerpf(v.x,reach_x,release_weight))
			v.y = roundi(lerpf(v.y,-clampi((time-4)*11,0,44),release_weight))
		if v.id=="Nazy" and time<RELEASE:
			v.x += direction*mini(30,time*6)
			v.y = roundi(v.y*.65)-mini(16,time*4)
		if time==RELEASE: sim.events.append("throw-release")
	else:
		var hold = lerpf(target,f.x+direction*196.,smoothstep(0.,8.,time))
		var end = clampi(f.x+dir*204,edge,1280-edge)
		v.x = roundi(lerpf(lerpf(hold,end,turn),final_x,smoothstep(22.,SLAM,time)))
		v.y = roundi(102.*smoothstep(10.,17.,time)*(1.-smoothstep(21.,SLAM,time)))
		if time>=12: v.face = direction
	v.x = clampi(v.x,edge,1280-edge)
	f.age = minf(10.,4.+time*.6)
	v.age = minf(9.,time*.8)
	if time==(16 if shoulder() else TECH+1): sim.events.append("throw-lift")
	if time<SLAM: return
	impact(sim,Vector2(v.x,-48),dir,false)
	sim.change(v,"AirHurt")
	var clip = sim.clip(v)
	var landing = {"KKK":30,"Slave":32,"Nazy":35}[v.id]
	v.age = clip.frames[landing-int(clip.start)].at_tick
	v.landed = true
	v.land_tick = sim.tick
	v.land_x = v.x
	v.vy = 0.
	v.push = dir*(10. if back else 6.)
	sim.dust_events.append({"x":v.x,"dir":dir,"power":2})
	sim.freeze = 7
	recover(f)

func impact(sim,point,dir,head):
	var hit = {"target":1-owner,"point":point,"strength":2,"dir":dir,"blocked":false,"kick":false,"crouched":false,"anti_air":false,"air_hit":false,"special":"Throw","headbutt":head}
	sim.impacts.append(hit)
	sim.score_hit(hit)

func recover(f):
	f.throw_tick = 15
	f.throw_landed = true
	f.age = 12
	owner = -1

func nazy_pose(sim,f):
	var front = sim.clips["Nazy/FrontThrow"]
	var rear = sim.clips["Nazy/BackThrow"]
	if owner<0:
		if not f.throw_landed:
			return visual(front,clampi(5-absi(5-f.throw_tick),0,5))
		return visual(front,mini(26,20+int((f.throw_tick-15)*.7)))
	if back:
		if time<7: return visual(front,5+mini(3,time))
		return visual(rear,mini(17,time-7 if time<22 else 15+int((time-22)/5.)))
	if time<RELEASE: return visual(front,5+int(time*.5))
	return visual(front,14+int((time-RELEASE)*5./(SLAM-RELEASE)))

func pose(sim,i):
	var f = sim.fighters[i]
	if f.id=="Nazy" and (owner<0 or i==owner): return nazy_pose(sim,f)
	if f.id=="KKK" and owner<0 and f.throw_back:
		if f.throw_landed:
			return sheet_frame(38+f.throw_tick-15,BACK_SHEET)
		return sheet_frame(clampi(8-absi(6-f.throw_tick),2,8),BACK_SHEET)
	if shoulder():
		if i==owner: return sheet_frame(BACK_FRAMES[time],BACK_SHEET)
		if time<11: return sim.boxes.pose(sim.clip(f),f.age)
		var air = sim.clips[f.id+"/AirHurt"]
		var index = roundi(lerpf(0.,10.,(time-11.)/7.)) if time<=18 else roundi(lerpf(10.,31.,(time-18.)/(SLAM-18.)))
		return visual(air,roundi(index*34./31.) if f.id=="Nazy" else index)
	if f.id=="KKK" and owner<0 and not f.throw_back:
		if f.throw_landed:
			return sheet_frame(48) if f.throw_tick<18 else sim.boxes.pose(sim.clip(f),f.age)
		return sheet_frame([3,4,5,6,7,9,10,11,11,10,9,8,7,6,5,4][mini(15,f.throw_tick)])
	if collar():
		if i==owner:
			return sheet_frame(GRIP_FRAMES[mini(time,GRIP_FRAMES.size()-1)])
		if time<RELEASE:
			if f.id=="Nazy" or (nazy and f.id=="KKK"):
				return sheet_frame(time,f.id+"/Trimmed/GrabbedByNeck.png",5)
			if f.id=="KKK": return sim.boxes.pose(sim.clip(f),f.age)
			return sheet_frame(STRUGGLE_FRAMES[time],COLLAR_SHEET)
		return visual(sim.clips[f.id+"/AirHurt"],roundi((34. if f.id=="Nazy" else 30.)*(time-RELEASE)/(SLAM-RELEASE)))
	if owner<0:
		var sheet = SWING if f.throw_back else SKULL
		if not f.throw_landed:
			return sheet_frame(clampi(9-absi(7-f.throw_tick),2,9),sheet)
		if f.throw_tick>=20: return sim.boxes.pose(sim.clip(f),16.+(f.throw_tick-20))
		return sheet_frame(mini(48,(43 if f.throw_back else 40)+2*(f.throw_tick-15)),sheet)
	if headbutt():
		if i==owner:
			var frames = [7,8,9,10,11,12,13,14,16,18,20,22,23,24,25,26,30,31,32,34,36,38]
			return sheet_frame(frames[time],SKULL)
		if time<=HEAD_HIT: return sim.boxes.pose(sim.clip(f),f.age)
		return visual(sim.clips[f.id+"/HurtHigh"],(time-HEAD_HIT)*2)
	if i==owner:
		var frames = [10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,41]
		return sheet_frame(frames[time],SWING)
	if time<12: return sim.boxes.pose(sim.clip(f),f.age)
	return visual(sim.clips[f.id+"/AirHurt"],roundi((34. if f.id=="Nazy" else 29.)*(time-12.)/(SLAM-12.)))

func sheet_frame(index,sheet=FRONT_SHEET,columns=7):
	return {"frame":index+1,"region":[index%columns*768,index/columns*768,768,768],"texture":sheet}

func visual(clip,index):
	var frame = clip.frames[index].duplicate()
	if not frame.has("texture"): frame.texture = clip.texture
	return frame
