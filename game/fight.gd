extends RefCounted

const LEFT = 1
const RIGHT = 2
const JUMP = 4
const GUARD = 8
const PUNCH = 16
const DOWN = 32
const DASH = 64
const MEDIUM = 128
const HEAVY = 256
const LIGHT_KICK = 512
const MEDIUM_KICK = 1024
const HEAVY_KICK = 2048
const ATTACK_MASK = PUNCH|MEDIUM|HEAVY|LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK
const PUNCHES = ["StandingLightPunch","StandingMediumPunch","StandingHeavyPunch"]
const KICKS = ["StandingLightKick","StandingMediumKick","StandingHeavyKick"]
const CROUCH_PUNCHES = ["CrouchingLightPunch","CrouchingMediumPunch","CrouchingHeavyPunch"]
const CROUCH_KICKS = ["CrouchingLightKick","CrouchingMediumKick","CrouchingHeavyKick"]
const AIR_PUNCHES = ["JumpingLightPunch","JumpingMediumPunch","JumpingHeavyPunch"]
const AIR_KICKS = ["JumpingLightKick","JumpingMediumKick","JumpingHeavyKick"]
const AIR_NORMALS = AIR_PUNCHES+AIR_KICKS
const NORMALS = PUNCHES+KICKS+CROUCH_PUNCHES+CROUCH_KICKS+AIR_NORMALS
const DOWN_SEQUENCE = ["SweepKnockdown","AirHurt","HeavyKnockback","Grounded","WakeUp"]
const GROUND_TICKS = 18
const REACTIONS = ["Block","HurtHigh","HurtMedium","HurtLow","CrouchBlock","HurtCrouched"]
var freeze = 0
var impacts = []
var dust_events = []
var last_striker = -1
const DASH_WINDOW = 16
const JUMPS = ["Jump","JumpForward","JumpBackward"]
const JUMP_HEIGHT = 280
const DASHES = ["DashForward","DashBackward"]
var training_mode = false
const WALK = ["WalkForward", "WalkBackward"]
var fighters = []
var clips = {}
var events = []
var tick = 0
var boxes = preload("res://capsules.gd").new()

var spawn_offset: int

func _init(offset_from_center=232):
	spawn_offset = offset_from_center
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json"))
	assert(data.schema == "fragmentation.moves.v1" and data.ticks_per_second == 60)
	for m in data.moves:
		clips[m.character + "/" + m.move] = m
	reset()

func reset():
	last_striker = -1
	freeze = 0
	impacts.clear()
	dust_events.clear()
	tick = 0
	events.clear()
	fighters.clear()
	for i in 2:
		fighters.append({"id":["KKK","Slave"][i], "x":640+(2*i-1)*spawn_offset, "y":0, "face":1-2*i,
			"action":"Idle", "age":0, "previous":0, "hp":100, "flash":0,
			"jump_move":"Jump","jump_age":0,"air_used":false,"air_buffer":0,
			"direction":0,"tap":0,"tap_tick":-100,"connected":false,"stun":0,"push":0.,"vy":0.,"landed":false,"chain_lp":false})

func clip(f):
	return clips[f.id + "/" + f.action]

func change(f, action):
	if f.action == action:
		return
	var reverse = action in WALK and f.action in WALK
	var phase = f.age / float(clip(f).duration_ticks)
	f.action = action
	f.age = fposmod((1.0-phase)*clip(f).duration_ticks,clip(f).duration_ticks) if reverse else 0

func begin_normal(f,pressed,low=false):
	f.tap = 0
	f.connected = false
	f.chain_lp = false
	if low and pressed & (LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK):
		change(f,CROUCH_KICKS[2 if pressed & HEAVY_KICK else 1 if pressed & MEDIUM_KICK else 0])
	elif low:
		change(f,CROUCH_PUNCHES[2 if pressed & HEAVY else 1 if pressed & MEDIUM else 0])
	elif pressed & (LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK):
		change(f,KICKS[2 if pressed & HEAVY_KICK else 1 if pressed & MEDIUM_KICK else 0])
	else:
		change(f,PUNCHES[2 if pressed & HEAVY else 1 if pressed & MEDIUM else 0])
	f.age = 0

func finish_action(f):
	if f.action in CROUCH_PUNCHES or f.action in CROUCH_KICKS or f.action in ["HurtCrouched","CrouchBlock"]:
		change(f,"Crouch")
		f.age = clip(f).duration_ticks-1
	else:
		change(f,"Idle")

func locomotion(f, buttons, pressed, dx):
	var duration = clip(f).duration_ticks
	if f.action in JUMPS or f.action in AIR_NORMALS:
		f.jump_age += 1
		var age = f.jump_age
		var t = clampf((age-4.)/38.,0.,1.)
		f.y = roundi(4.*JUMP_HEIGHT*t*(1.-t))
		if age>4 and age<=42: f.x += f.direction*9
		if not f.air_used and pressed & ATTACK_MASK:
			f.air_buffer = pressed & ATTACK_MASK
		if f.air_buffer and f.y>0:
			var attack = f.air_buffer
			f.air_buffer = 0
			f.air_used = true
			f.connected = false
			if attack & (LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK):
				change(f,AIR_KICKS[2 if attack & HEAVY_KICK else 1 if attack & MEDIUM_KICK else 0])
			else:
				change(f,AIR_PUNCHES[2 if attack & HEAVY else 1 if attack & MEDIUM else 0])
		elif f.action in AIR_NORMALS and (age>=42 or f.age>=duration):
			change(f,f.jump_move)
			f.age = age
		if age<clips[f.id+"/"+f.jump_move].duration_ticks: return
		events.append("jump-land")
		change(f,"Idle")
	if f.action=="SweepKnockdown":
		f.x += roundi(f.push)
		f.push = move_toward(f.push,0.,1.)
		var land_frame = 26 if f.id=="Slave" else 31
		if not f.landed and boxes.pose(clip(f),f.age).frame>=land_frame:
			f.landed = true
			dust_events.append({"x":f.x,"power":1,"dir":signi(int(f.push))})
		if f.age>=duration: change(f,"Grounded")
		return
	if f.action=="AirHurt":
		var land_frame = 27 if f.id=="Slave" else 25
		var c = clip(f)
		var land_tick = c.frames[clampi(land_frame-c.start,0,c.frames.size()-1)].at_tick
		if f.y>0:
			f.vy -= 1.35
			f.y = maxi(0,roundi(f.y+f.vy))
			f.x += roundi(f.push)
			f.push = move_toward(f.push,0.,0.25)
			if f.y>0:
				f.age = minf(f.age,maxf(0.,land_tick-1.))
				return
		if not f.landed:
			f.landed = true
			f.vy = 0.
			f.age = maxf(f.age,land_tick)
			dust_events.append({"x":f.x,"power":2 if absf(f.push)>=10. else 1,"dir":signi(int(f.push))})
		else:
			f.x += roundi(f.push)
			f.push = move_toward(f.push,0.,1.2)
		if f.age>=duration: change(f,"Grounded")
		return
	if f.action=="HeavyKnockback":
		f.x += roundi(f.push)
		f.push = move_toward(f.push,0.,0.85)
		var land_frame = 31 if f.id=="Slave" else 36
		if not f.landed and boxes.pose(clip(f),f.age).frame>=land_frame:
			f.landed = true
			dust_events.append({"x":f.x,"power":2,"dir":signi(int(f.push))})
		if f.age>=duration: change(f,"Grounded")
		return
	if f.action=="Grounded":
		if f.age>=GROUND_TICKS: change(f,"WakeUp")
		return
	if f.action=="WakeUp":
		if f.age<duration: return
		change(f,"Idle")
	if f.action in REACTIONS:
		f.y = maxi(0,f.y-24)
		f.x += f.push
		f.push = move_toward(f.push,0,1)
		f.stun -= 1
		if f.stun>0:
			f.age = minf(f.age,duration-1.)
			return
		finish_action(f)
	elif f.action in NORMALS:
		if f.action=="CrouchingLightPunch" and f.connected:
			if buttons & DOWN and pressed & PUNCH: f.chain_lp = true
			if f.chain_lp and f.age>=6:
				begin_normal(f,PUNCH,true)
				return
		if f.age<duration: return
		finish_action(f)
	if f.action in DASHES and f.age < duration:
		if f.action=="DashForward" and pressed & ATTACK_MASK:
			begin_normal(f,pressed,bool(buttons & DOWN))
			return
		var distance = 216 if f.action=="DashForward" else 168
		var now = smoothstep(0.,duration-1.,f.age)
		var before = smoothstep(0.,duration-1.,f.age-1)
		f.x += f.direction*(roundi(distance*now)-roundi(distance*before))
		return
	var tap = dx!=0 and (pressed & (LEFT|RIGHT))!=0
	var dash = tap and f.tap==dx and tick-f.tap_tick<=DASH_WINDOW
	if tap:
		f.tap = dx
		f.tap_tick = tick
	if pressed & JUMP:
		f.tap = 0
		f.direction = dx
		change(f,"Idle")
		change(f,"Jump" if not dx else ("JumpForward" if dx==f.face else "JumpBackward"))
		f.jump_move = f.action
		f.jump_age = 0
		f.air_used = false
		f.air_buffer = pressed & ATTACK_MASK
		events.append("jump-push")
	elif buttons & DOWN and pressed & ATTACK_MASK:
		begin_normal(f,pressed,true)
	elif buttons & DOWN:
		change(f,"Crouch")
		f.age = minf(f.age,clip(f).duration_ticks-1)
		f.tap = 0
	elif pressed & ATTACK_MASK:
		begin_normal(f,pressed)
	elif dash or (dx and pressed & DASH):
		f.tap = 0
		f.direction = dx
		change(f,"Idle")
		change(f,"DashForward" if dx==f.face else "DashBackward")
	elif dx:
		change(f,WALK[0 if dx==f.face else 1])
		f.age = fposmod(f.age,clip(f).duration_ticks)
		f.x += dx*(5 if dx==f.face else 4)
	elif f.action=="Crouch" and f.age>1:
		f.age -= 2
	else:
		change(f,"Idle")
		f.age = fposmod(f.age,clip(f).duration_ticks)

func advance(f, buttons):
	var pressed = buttons & ~f.previous
	f.previous = buttons
	f.flash = maxi(0,f.flash-1)
	var dx = int(bool(buttons & RIGHT))-int(bool(buttons & LEFT))
	f.age += 1
	if training_mode:
		locomotion(f,buttons,pressed,dx)
		return
	if f.action in ["HurtHigh","StandingLightPunch","Jump"]:
		if f.age >= clip(f).duration_ticks:
			if f.action == "Jump":
				events.append("jump-land")
			f.y = 0
			change(f,"Idle")
		elif f.action != "Jump":
			return
	if f.action != "Jump":
		if pressed & JUMP:
			change(f,"Jump")
			events.append("jump-push")
		elif buttons & GUARD:
			change(f,"Block")
			f.age = minf(f.age,clip(f).duration_ticks*0.52)
			return
		elif pressed & PUNCH:
			change(f,"StandingLightPunch")
			return
		elif dx:
			change(f,WALK[0 if dx == f.face else 1])
		else:
			change(f,"Idle")
	if f.action == "Jump":
		var p = clampf((f.age-4.0)/38.0,0,1)
		f.y = roundi(880*p*(1-p))
		f.x += dx*8
	else:
		f.age = fposmod(f.age,clip(f).duration_ticks)
		f.x += dx*6

func resolve_normals():
	# Collect both contacts first so attacks on the same tick can trade.
	for i in 2:
		var f = fighters[i]
		var kick = f.action in KICKS or f.action in CROUCH_KICKS or f.action in AIR_KICKS
		var strength = NORMALS.find(f.action)
		if strength<0 or f.connected: continue
		strength %= 3
		var victim = fighters[1-i]
		if victim.action in DOWN_SEQUENCE: continue
		if f.action in CROUCH_KICKS and victim.y>0: continue
		# CrouchingHeavyPunch has upper-body anti-air priority against jumping normals.
		if f.action in AIR_NORMALS and victim.action=="CrouchingHeavyPunch" and victim.age<=clip(victim).impact_tick+6: continue
		var point = boxes.contact_point(f,clip(f),victim,clip(victim))
		if point==null: continue
		var back = LEFT if victim.face==1 else RIGHT
		var low = f.action in CROUCH_KICKS or (f.id=="KKK" and f.action=="CrouchingMediumPunch") or (f.id=="Slave" and f.action=="CrouchingHeavyPunch")
		var crouched = victim.action in CROUCH_PUNCHES or victim.action in CROUCH_KICKS or victim.action in ["Crouch","CrouchBlock","HurtCrouched"]
		var low_guard = victim.action=="CrouchBlock" or (victim.action=="Crouch" and (victim.previous & (DOWN|back))==(DOWN|back))
		var high_guard = victim.action=="Block" or (victim.action=="WalkBackward" and (victim.previous & back)!=0)
		var air = f.action in AIR_NORMALS
		var air_hit = victim.y>0
		var anti_air = air_hit and f.action in CROUCH_PUNCHES
		var blocked = false if air_hit else ((low_guard and not air) or (high_guard and not low))
		var counter = not blocked and not air_hit and victim.action in NORMALS
		impacts.append({"target":1-i,"point":point,"strength":strength,"kick":kick,"blocked":blocked,"dir":f.face,"crouched":crouched,"low":low,"air":air,"air_hit":air_hit,"anti_air":anti_air,"counter":counter})
		f.connected = true
	# A simultaneous trade has no unique winner. Preserve the existing order.
	if impacts.size()==1 and not impacts[0].blocked:
		last_striker = 1-impacts[0].target
	for hit in impacts:
		var victim = fighters[hit.target]
		var power = hit.strength
		freeze = maxi(freeze,[4,6,10][power] if hit.anti_air else [3,5,8][power])
		victim.push = hit.dir*([3.,4.,5.][power] if hit.blocked else [5.,7.,9.][power])
		if hit.air_hit:
			change(victim,"AirHurt")
			victim.age = 0
			victim.tap = 0
			victim.chain_lp = false
			victim.air_buffer = 0
			victim.landed = false
			victim.push = hit.dir*([8.,11.,14.][power] if hit.anti_air else [6.,9.,12.][power])
			victim.vy = [11.,15.,19.][power] if hit.anti_air else [7.,10.,13.][power]
			continue
		if hit.kick and hit.low and power==2 and not hit.blocked:
			change(victim,"SweepKnockdown")
			victim.tap = 0
			victim.chain_lp = false
			victim.landed = false
			victim.push = hit.dir*12.
			continue
		if power==2 and hit.counter and not hit.blocked:
			freeze = maxi(freeze,10)
			change(victim,"HeavyKnockback")
			victim.age = 0
			victim.tap = 0
			victim.chain_lp = false
			victim.landed = false
			victim.push = hit.dir*15.
			continue
		victim.stun = [7,11,16][power] if hit.blocked else [12,17,25][power]
		var reaction = "HurtMedium" if power==1 else "HurtHigh"
		if hit.low or (hit.kick and power==0 and not hit.air): reaction = "HurtLow"
		if hit.crouched: reaction = "HurtCrouched"
		if hit.blocked: reaction = "CrouchBlock" if hit.crouched else "Block"
		change(victim,reaction)
		victim.age = clip(victim).duration_ticks*.45 if hit.blocked else clip(victim).impact_tick
		victim.tap = 0

func step(a, b):
	events.clear()
	impacts.clear()
	dust_events.clear()
	if freeze>0:
		for i in 2:
			var f = fighters[i]
			if f.action=="CrouchingLightPunch" and f.connected:
				var input = a if i==0 else b
				if input & DOWN and input & PUNCH and not (f.previous & PUNCH): f.chain_lp = true
				f.previous = input
		freeze -= 1
		return
	if fighters[0].hp == 0 or fighters[1].hp == 0:
		return
	tick += 1
	advance(fighters[0],a)
	advance(fighters[1],b)
	var left = fighters[0] if fighters[0].x < fighters[1].x else fighters[1]
	var right = fighters[1] if left == fighters[0] else fighters[0]
	for f in fighters:
		f.x = clampi(f.x,128,1152)
	if absi(left.y-right.y)<125 and right.x-left.x<148:
		left.x = clampi(roundi((left.x+right.x-148)*0.5),128,1004)
		right.x = left.x+148
	if not training_mode or left.y==0: left.face = 1
	if not training_mode or right.y==0: right.face = -1
	if training_mode:
		resolve_normals()
		return
	# Collect both contacts before applying damage so simultaneous punches trade.
	var contacts = []
	for f in fighters:
		if f.action != "StandingLightPunch":
			continue
		var hit = ceili(clip(f).impact_tick)
		if f.age == hit-3:
			events.append("whoosh-punch-light")
		var target = right if f == left else left
		if f.age == hit and boxes.contact(f,clip(f),target,clip(target)):
			contacts.append(target)
	for victim in contacts:
		var blocked = victim.action == "Block"
		events.append("block-high" if blocked else "punch-light")
		victim.flash = 5
		victim.x = clampi(victim.x-victim.face*(9 if blocked else 28),128,1152)
		if not blocked:
			victim.hp = maxi(0,victim.hp-10)
			victim.y = 0
			change(victim,"HurtHigh")
			victim.age = 0
