extends RefCounted

const LEFT = 1
const RIGHT = 2
const JUMP = 4
const GUARD = 8
const PUNCH = 16
const DOWN = 32
const DEFLECT = 64
const MEDIUM = 128
const HEAVY = 256
const LIGHT_KICK = 512
const MEDIUM_KICK = 1024
const HEAVY_KICK = 2048
const DRIVE = 4096
const PARRY = MEDIUM|MEDIUM_KICK
const Drive = preload("res://drive.gd")
const ATTACK_MASK = PUNCH|MEDIUM|HEAVY|LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK
const PUNCHES = ["StandingLightPunch","StandingMediumPunch","StandingHeavyPunch"]
const KICKS = ["StandingLightKick","StandingMediumKick","StandingHeavyKick"]
const CROUCH_PUNCHES = ["CrouchingLightPunch","CrouchingMediumPunch","CrouchingHeavyPunch"]
const CROUCH_KICKS = ["CrouchingLightKick","CrouchingMediumKick","CrouchingHeavyKick"]
const AIR_PUNCHES = ["JumpingLightPunch","JumpingMediumPunch","JumpingHeavyPunch"]
const AIR_KICKS = ["JumpingLightKick","JumpingMediumKick","JumpingHeavyKick"]
const AIR_NORMALS = AIR_PUNCHES+AIR_KICKS
const NORMALS = PUNCHES+KICKS+CROUCH_PUNCHES+CROUCH_KICKS+AIR_NORMALS

const FX_UNIT = .74
const FIRE_SPEED = [.92,1.15,1.42]
# Source pivot, execution ticks and recovery ticks at 60 Hz. Keep the demo's
# timeline for poses, sounds and VFX while varying the two phases independently.
const SPECIAL_TIMING = {
	"Purification":[56,[16,14,12],[42,56,70]],
	"Hellfire":[42,[16,14,12],[54,70,86]],
	"SpectralMarch":[37,[44,37,30],[13,19,25]],
	"PhantomKick":[38,[45,38,31],[22,29,36]],
	"GroundBreaker":[25,[24,22,20],[36,44,61]],
	"IronCyclone":[20,[24,20,16],[52,53,55]],
	"ChainHook":[21,[25,21,17],[36,39,43]],
	"ChainUppercut":[21,[25,21,17],[75,80,83]]
}
# Source active span and its duration by strength. Recovery uses the remaining ticks.
const SPECIAL_ACTIVE = {
	"Hellfire":[26,[30,26,21]],
	"GroundBreaker":[17,[16,15,14]],
	"IronCyclone":[32,[38,32,26]],
	"ChainHook":[17,[20,17,14]],
	"ChainUppercut":[42,[49,42,35]]
}
const KICK_MASK = LIGHT_KICK|MEDIUM_KICK|HEAVY_KICK
const PUNCH_MASK = PUNCH|MEDIUM|HEAVY
const RULES = {
	"KKK":preload("res://combos/kkk.gd"),
	"Slave":preload("res://combos/slave.gd"),
	"Nazy":preload("res://combos/nazy.gd")
}
static var SPECIALS = special_lists()

static func special_lists():
	var lists = {}
	for id in RULES: lists[id] = RULES[id].SPECIALS
	return lists

const HIT_REACTIONS = ["HurtHigh","HurtMedium","HurtLow","HurtCrouched"]
const BUFFER_TICKS = 5
const SCALE = [100,90,80,70,60,50,40,30]
var shots = []
var throws = preload("res://throws.gd").new()
const DOWN_SEQUENCE = ["SweepKnockdown","AirHurt","HeavyKnockback","Grounded","WakeUp"]
const GROUND_TICKS = 18
const REACTIONS = ["Block","HurtHigh","HurtMedium","HurtLow","CrouchBlock","HurtCrouched"]
var freeze = 0
const SUPER_ONE = PUNCH|MEDIUM
const SUPER_TWO = LIGHT_KICK|MEDIUM_KICK
const LEVEL_TWO = ["JudgmentDay","Tempest"]
const LEVEL_THREE = ["BurningCross","Unchained"]
const SUPER_THREE = MEDIUM|HEAVY
const SHATTER = HEAVY|HEAVY_KICK
const SUPER_CHORDS = [SUPER_ONE,SUPER_TWO,SUPER_THREE]
const CHORD_WINDOW = 3
const SUPER_BUTTONS = PUNCH|MEDIUM|HEAVY|LIGHT_KICK|MEDIUM_KICK
const SUPER_SPEED = 1.25
const CHARGE = 24
const FINISH_FREEZE = [11,14]
const MAX_METER = 300.0
const MAX_STUN = 100.0
const DIZZY_TICKS = 150
const ROUND_SECONDS = 99
const WINS_TO_MATCH = 2
const ROUND_OVER_TICKS = 260
const PERFECT_OVER_TICKS = 320

func round_over_limit() -> int:
	return PERFECT_OVER_TICKS if round_perfect else ROUND_OVER_TICKS
var charge = 0
var charging = -1
var match_rules = false
var round_ticks = ROUND_SECONDS*60
var round_number = 1
var round_over = ""
var round_winner = -1
var round_perfect = false
var round_over_ticks = 0
var match_winner = -1
var match_damage = [0,0]
var match_hits = [0,0]
var match_best = [0,0]
const Finale = preload("res://round_finale.gd")
var cinematic_ko = false
var wins = [0,0]
var impacts = []
var dust_events = []
var last_striker = -1
const DASH_WINDOW = 16
const JUMPS = ["Jump","JumpForward","JumpBackward"]
const JUMP_HEIGHT = 280
const DASHES = ["DashForward","DashBackward"]
var training_mode = false
var stage_extension = 0
var wall_burst = {}
const WALK = ["WalkForward", "WalkBackward"]
var fighters = []
var clips = {}
var events = []
var tick = 0
var boxes = preload("res://capsules.gd").new()

var spawn_offset: int

var lineup = ["KKK","Slave"]

func _init(offset_from_center=232):
	spawn_offset = offset_from_center
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json"))
	assert(data.schema == "fragmentation.moves.v1" and data.ticks_per_second == 60)
	for m in data.moves:
		clips[m.character + "/" + m.move] = m
	for id in RULES:
		for move in NORMALS+JUMPS+DASHES+REACTIONS+DOWN_SEQUENCE+SPECIALS[id]+RULES[id].SUPER_NAMES+["Idle","WalkForward","WalkBackward","Crouch","Intro","Dizzy","DriveImpact","TimeOver","Victory01","Victory02","Victory03"]:
			assert(clips.has(id+"/"+move),"Missing clip "+id+"/"+move)
		clips[id+"/Parry"] = clips[id+"/Block"]
	reset()

func valid_lineup(pair):
	return pair.size()==2 and RULES.has(pair[0]) and RULES.has(pair[1])

func reset():
	assert(valid_lineup(lineup),"Invalid lineup "+str(lineup))
	wall_burst = {}
	cinematic_ko = false
	throws.owner = -1
	charge = 0
	charging = -1
	round_ticks = ROUND_SECONDS*60
	round_over = ""
	round_winner = -1
	round_perfect = false
	round_over_ticks = 0
	shots.clear()
	last_striker = -1
	freeze = 0
	impacts.clear()
	dust_events.clear()
	tick = 0
	events.clear()
	fighters.clear()
	for i in 2:
		fighters.append({"id":lineup[i], "x":640+(2*i-1)*spawn_offset, "y":0, "face":1-2*i,
			"action":"Idle", "age":0, "previous":0, "hp":100, "meter":0. if match_rules else MAX_METER, "stun_meter":0., "stun_cooldown":0, "dizzy_ticks":0, "flash":0, "carrier":-1,
			"jump_move":"Jump","jump_age":0,"air_used":false,"air_buffer":0,
			"drive":Drive.MAXIMUM,"drive_delay":0,"absorbed":0,"overload":false,
			"rush":false,"rush_tap":-100,"rush_buffer":false,
			"raw":0,"qcf":0,"qcf_face":0,"qcf_time":0,"first_key":0,"key_age":0,"super_level":0,
			"surge_phase":-1.,
			"wall_hold":0,
			"parry_start":-100,"perfect":false,"riposte":0,
			"down_tick":-100,"motion":0,"motion_tick":-100,"veil":0.,"grab":false,"origin":0,
			"forward_tick":-100,"uppercut_queued":false,"throw_tick":-1,"throw_back":false,
			"cancel_until":-1,"pending":0,"pending_until":-1,"pending_low":false,"pending_motion":0,
			"lights":0,"juggles":0,"hits":0,"damage":0,"display_hits":0,"display_damage":0,"display_until":-1,
			"diagonal":false,"bare_tick":-100,"power":1,"clock":0,"kick_queued":false,
			"direction":0,"tap":0,"tap_tick":-100,"connected":false,"stun":0,"push":0.,"vy":0.,"landed":false})

func next_round():
	var saved_meter = [fighters[0].meter, fighters[1].meter] if fighters.size()==2 else [0.,0.]
	round_number += 1
	reset()
	for i in 2: fighters[i].meter = saved_meter[i]

func reset_match():
	match_damage = [0,0]
	match_hits = [0,0]
	match_best = [0,0]
	wins = [0,0]
	round_number = 1
	match_winner = -1
	reset()

func clip(f):
	return clips[f.id + "/" + f.action]

func change(f, action):
	if f.action == action:
		return
	f.perfect = false
	f.wall_hold = 0
	f.riposte = 0
	f.rush = false
	f.surge_phase = -1.
	if action not in WALK+["Idle","DashForward","Parry"] or f.action in NORMALS:
		f.rush_tap = -100
		f.rush_buffer = false
	f.throw_tick = -1
	f.super_contact = false
	f.super_finish = false
	f.super_ticks = 0
	f.carrier = -1
	f.rebound = false
	var reverse = action in WALK and f.action in WALK
	f.cancel_until = -1
	f.pending = 0
	var phase = f.age / float(clip(f).duration_ticks)
	f.action = action
	f.age = fposmod((1.0-phase)*clip(f).duration_ticks,clip(f).duration_ticks) if reverse else 0

func begin_normal(f,pressed,low=false):
	# A repeated light can restart the same action without calling change().
	f.surge_phase = -1.
	f.cancel_until = -1
	f.pending = 0
	f.lights = 1 if pressed & (PUNCH|LIGHT_KICK) else 0
	f.tap = 0
	f.connected = false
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

func record_motion(f,buttons,pressed,dx):
	if dx==f.face and not buttons & DOWN: f.forward_tick = tick
	if buttons & DOWN and not dx:
		f.down_tick = tick
		f.diagonal = false
	if buttons & DOWN and dx==f.face and tick-f.down_tick<=12: f.diagonal = true
	if f.id in ["Slave","Nazy"] and dx==f.face and buttons & DOWN and f.forward_tick<f.down_tick and tick-f.forward_tick<=16:
		f.motion = 2 if f.id=="Nazy" else -1
		f.motion_tick = tick
	if dx and not buttons & DOWN and tick-f.down_tick<=12:
		f.motion = dx*f.face
		f.motion_tick = tick
		if f.id=="KKK" and f.motion>0 and f.diagonal: f.bare_tick = tick+4
		f.down_tick = -100
	if pressed & JUMP or dx==-f.face or buttons & DOWN: f.bare_tick = -100

func special_input(f,buttons,pressed,dx):
	record_motion(f,buttons,pressed,dx)
	var bare = tick==f.bare_tick and not f.first_key and not pressed & ATTACK_MASK
	if not bare and (not pressed & ATTACK_MASK or tick-f.motion_tick>6): return false
	return begin_special(f,pressed,bare)

func begin_special(f,pressed,bare=false):
	var kick = pressed & KICK_MASK
	var move = RULES[f.id].special(f.motion,kick,bare)
	if move.is_empty(): return false
	f.power = 1 if bare else 2 if pressed & (HEAVY|HEAVY_KICK) else 1 if pressed & (MEDIUM|MEDIUM_KICK) else 0
	if f.id=="Nazy": move += ["","Medium","Heavy"][f.power]
	f.origin = f.x
	f.clock = 0
	f.kick_queued = false
	f.uppercut_queued = false
	f.bare_tick = -100
	f.down_tick = -100
	f.forward_tick = -100
	f.motion_tick = -100
	f.connected = false
	f.grab = false
	f.tap = 0
	change(f,move)
	return true

# Super playback will consume this gate once its assets and meter are available.
func can_cancel_super(f,level):
	if level<1 or level>RULES[f.id].SUPER_NAMES.size() or tick>f.cancel_until: return false
	if f.action in NORMALS: return f.action not in AIR_NORMALS
	return level in RULES[f.id].SUPER_ROUTES.get(f.action,[])

func buffer_normal(f,buttons,pressed,dx):
	record_motion(f,buttons,pressed,dx)
	if not pressed & ATTACK_MASK: return
	f.pending = pressed & ATTACK_MASK
	f.pending_until = tick+BUFFER_TICKS
	f.pending_low = bool(buttons & DOWN)
	f.pending_motion = f.motion if tick-f.motion_tick<=6 else 0

func cancel_normal(f):
	if not f.pending or tick>f.pending_until or tick>f.cancel_until: return false
	var attack = f.pending
	if f.pending_motion:
		f.motion = f.pending_motion
		return begin_special(f,attack)
	var strength = NORMALS.find(f.action)%3
	var next = 2 if attack & (HEAVY|HEAVY_KICK) else 1 if attack & (MEDIUM|MEDIUM_KICK) else 0
	if next not in RULES[f.id].NORMAL_ROUTES[strength]: return false
	if next==0 and f.lights>=3: return false
	if f.action=="CrouchingLightPunch" and next==0 and f.age<6: return false
	var count = f.lights
	begin_normal(f,attack,f.pending_low)
	if next==0: f.lights = count+1
	return true

func advance_special(f,pressed,duration):
	if f.action=="ChainHook" and f.grab:
		if pressed & PUNCH_MASK: f.uppercut_queued = true
		if f.uppercut_queued and f.age>=36.:
			# Both clips share the cast and pull. Continue on the same pose.
			var age = f.age
			change(f,"ChainUppercut")
			duration = clip(f).duration_ticks
			var active = SPECIAL_ACTIVE[f.action]
			f.clock = SPECIAL_TIMING[f.action][1][f.power]+roundi((age-clip(f).impact_tick)*active[1][f.power]/active[0])
			fighters[1-fighters.find(f)].stun = active[1][f.power]+2
	f.clock += 1
	var timing = SPECIAL_TIMING[f.action]
	var start = timing[1][f.power]
	var recovery = timing[2][f.power]
	if f.action=="SpectralMarch":
		if pressed & KICK_MASK and f.clock>=start*.42 and f.clock<=start+2:
			f.kick_queued = true
		if f.kick_queued and f.clock>=start*.65:
			change(f,"PhantomKick")
			timing = SPECIAL_TIMING[f.action]
			start = timing[1][f.power]
			duration = clip(f).duration_ticks
			f.clock = mini(f.clock,start-1)
			# Continue from the current position even if the dash crossed the target.
			var other = fighters[1-fighters.find(f)]
			if (other.x-f.x)*f.face<0: f.face *= -1
			f.kick_x = f.x
			f.kick_remaining = clampi(absi(other.x-f.x)-180,0,maxi(0,568-absi(f.x-f.origin)))
			f.kick_start = minf(.65,.7*float(f.clock)/start)
	if f.clock<=start:
		f.age = timing[0]*float(f.clock)/start
	elif f.action in SPECIAL_ACTIVE:
		var active = SPECIAL_ACTIVE[f.action]
		var span = active[0]
		var ticks = active[1][f.power]
		var elapsed = f.clock-start
		if elapsed<=ticks:
			f.age = timing[0]+float(span)*elapsed/ticks
		else:
			f.age = timing[0]+span+(duration-timing[0]-span)*(elapsed-ticks)/(recovery-ticks)
	else:
		f.age = timing[0]+(duration-timing[0])*(f.clock-start)/float(recovery)

func locomotion(f, buttons, pressed, dx):
	var duration = clip(f).duration_ticks
	if f.action in RULES[f.id].SUPER_NAMES:
		if f.age>=duration:
			change(f,"Idle")
		elif f.action in LEVEL_THREE:
			var start = int(clip(f).hits[0].at_tick)
			if f.age<=start:
				f.x = roundi(lerpf(f.origin,f.destination,smoothstep(1.,start,f.age)))
			elif not f.super_contact and f.age>=start+19:
				change(f,"Idle")
		elif f.action=="Inferno":
			f.veil = smoothstep(21.,29.,f.age)*(1.-smoothstep(40.,47.,f.age))
			f.x = roundi(lerpf(f.origin,f.destination,smoothstep(24.,43.,f.age)))
		elif f.action=="IronBarrage":
			f.x = roundi(lerpf(f.origin,f.destination,smoothstep(4.,25.,f.age)))
		elif f.action=="Tempest":
			f.x = roundi(lerpf(f.origin,f.destination,smoothstep(4.,29.,f.age)))
		return
	if f.action in SPECIALS[f.id]:
		if f.action in SPECIAL_TIMING:
			advance_special(f,pressed,duration)
			duration = clip(f).duration_ticks
		if f.age<duration:
			if f.action in ["SpectralMarch","PhantomKick"]:
				var p = f.age/(clip(f).impact_tick/.7 if f.action=="PhantomKick" else float(duration))
				f.veil = smoothstep(.31,.44,p)*(1.-smoothstep(.54,.69,p))
				if f.action=="PhantomKick":
					f.x = f.kick_x+roundi(f.face*f.kick_remaining*smoothstep(f.kick_start,.69,p))
				else:
					f.x = f.origin+roundi(f.face*568*smoothstep(.34,.66,p))
			elif f.action=="ChainUppercut" and f.grab:
				var frame = boxes.pose(clip(f),f.age).frame
				f.x = f.origin+roundi(f.face*108*FX_UNIT*smoothstep(40.,45.,frame))
			return
		change(f,"Idle")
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
		var land_frame = RULES[f.id].SWEEP_LAND
		if not f.landed and boxes.pose(clip(f),f.age).frame>=land_frame:
			f.landed = true
			dust_events.append({"x":f.x,"power":1,"dir":signi(int(f.push))})
		if f.age>=duration: change(f,"Grounded")
		return
	if f.action=="AirHurt":
		if f.carrier>=0: return
		if f.wall_hold>0:
			Drive.wall_step(self,f)
			return
		var land_frame = RULES[f.id].AIR_LAND
		var c = clip(f)
		var land_tick = c.frames[clampi(land_frame-c.start,0,c.frames.size()-1)].at_tick
		if f.y>0:
			f.vy -= 1.35
			f.y = maxi(0,roundi(f.y+f.vy))
			f.x += roundi(f.push)
			f.push = move_toward(f.push,0.,0.25)
			if f.get("rebound",false) and (f.x-f.wall)*signf(f.push)>=0:
				f.x = f.wall
				f.rebound = false
				f.push = -signf(f.push)*13.
				f.vy = 5.
				f.wall_tick = tick
				f.wall_y = f.y
			if f.y>0:
				f.age = minf(f.age,maxf(0.,land_tick-1.))
				return
		if not f.landed:
			f.landed = true
			f.vy = 0.
			f.land_tick = tick
			f.land_x = f.x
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
		var land_frame = RULES[f.id].HEAVY_LAND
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
		if f.dizzy_ticks>0:
			change(f,"Dizzy")
			return
		change(f,"Idle")
	if f.action=="Dizzy":
		f.age = fposmod(f.age,duration)
		f.dizzy_ticks -= 1 + (3 if (pressed & (ATTACK_MASK|LEFT|RIGHT|DOWN|JUMP))!=0 else 0)
		if f.dizzy_ticks<=0:
			f.dizzy_ticks = 0
			f.stun_meter = 0.
			change(f,"Idle")
		return
	if f.action in REACTIONS:
		f.y = maxi(0,f.y-24)
		f.x += f.push
		f.push = move_toward(f.push,0,1)
		f.stun -= 1
		if f.stun>0:
			f.age = minf(f.age,duration-1.)
			return
		if f.dizzy_ticks>0:
			change(f,"Dizzy")
			return
		finish_action(f)
	elif f.action in NORMALS:
		buffer_normal(f,buttons,pressed,dx)
		if cancel_normal(f): return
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
	if special_input(f,buttons,pressed,dx): return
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
	elif dash:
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
	if training_mode and Drive.advance(self,f,buttons): return
	if training_mode and throws.advance(self,f,buttons):
		f.previous = buttons
		return
	var pressed = buttons & ~f.previous
	f.previous = buttons
	f.flash = maxi(0,f.flash-1)
	var dx = int(bool(buttons & RIGHT))-int(bool(buttons & LEFT))
	if training_mode and f.action in RULES[f.id].SUPER_NAMES.slice(0,2):
		# Keep pose, VFX and cue times in the original 60 Hz timeline.
		f.super_ticks += 1
		var target = floori(f.super_ticks*SUPER_SPEED)
		# Land exactly on each contact, catching up on the next step.
		if target>f.age+1:
			for h in clip(f).hits:
				var at = roundi(h.at_tick)
				if f.age<at and at<target:
					target = at
					break
		f.age = target
	else:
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

func invulnerable(f):
	if f.action=="AirHurt":
		return f.y<=0 or f.landed or f.juggles>=RULES[f.id].JUGGLE_LIMIT
	return f.action=="SpectralMarch" or f.action in DOWN_SEQUENCE or f.veil>.35

func score_hit(hit):
	var attacker = fighters[1-hit.target]
	var victim = fighters[hit.target]
	var rules = RULES[attacker.id]
	if hit.get("special",attacker.action)==attacker.action or (hit.get("special","")=="Uppercut" and attacker.action=="ChainUppercut"):
		attacker.cancel_until = tick+rules.WINDOW[hit.strength]
	hit.damage = 0
	var is_super = attacker.action in rules.SUPER_NAMES
	if hit.blocked:
		if victim.overload:
			var move = hit.get("special","")
			if move in SPECIALS[attacker.id] or move=="Uppercut" or move in rules.SUPER_NAMES:
				hit.damage = maxi(1,roundi(rules.DAMAGE[hit.strength]*.2))
				victim.hp = maxi(0,victim.hp-hit.damage)
		if not is_super:
			attacker.meter = minf(MAX_METER,attacker.meter+[6.,9.,12.][hit.strength])
			victim.meter = minf(MAX_METER,victim.meter+[4.,6.,8.][hit.strength])
		return
	if not is_super:
		attacker.meter = minf(MAX_METER,attacker.meter+[14.,22.,32.][hit.strength])
		victim.meter = minf(MAX_METER,victim.meter+[8.,12.,18.][hit.strength])
	if victim.action=="Dizzy":
		victim.dizzy_ticks = 0
		victim.stun_meter = 0.
		victim.stun_cooldown = 0
	else:
		var stun_add = [10.,18.,28.][hit.strength]*(.45 if is_super else 1.)
		victim.stun_meter = minf(MAX_STUN,victim.stun_meter+stun_add)
		victim.stun_cooldown = 90
		if victim.stun_meter>=MAX_STUN and victim.dizzy_ticks==0:
			victim.dizzy_ticks = DIZZY_TICKS
	attacker.hits+=1
	var scale = SCALE[mini(attacker.hits-1,SCALE.size()-1)]
	hit.damage = maxi(1,roundi(rules.DAMAGE[hit.strength]*scale*.01))
	if hit.get("special","") in LEVEL_TWO:
		hit.damage = roundi(hit.damage*1.35)
	if hit.get("special","") in LEVEL_THREE:
		var damage = [7,11,10,26] if hit.special=="BurningCross" else [6,7,4,4,4,4,3,3,3,21]
		hit.damage = maxi(1,roundi(damage[hit.super_index]*minf(1.,(scale+10.*hit.super_index)*.01)))
	attacker.damage+=hit.damage
	victim.hp = maxi(0,victim.hp-hit.damage)
	attacker.display_hits = attacker.hits
	attacker.display_damage = attacker.damage
	attacker.display_until = tick+65
	if victim.action=="AirHurt" and not hit.get("sustain",false): victim.juggles+=1

func resolve_normals():
	# Collect both contacts first so attacks on the same tick can trade.
	for i in 2:
		var f = fighters[i]
		var kick = f.action in KICKS or f.action in CROUCH_KICKS or f.action in AIR_KICKS
		var strength = NORMALS.find(f.action)
		if strength<0 or f.connected: continue
		strength %= 3
		var victim = fighters[1-i]
		if invulnerable(victim): continue
		if f.action in CROUCH_KICKS and victim.y>0: continue
		# CrouchingHeavyPunch has upper-body anti-air priority against jumping normals.
		if f.action in AIR_NORMALS and victim.action=="CrouchingHeavyPunch" and victim.age<=clip(victim).impact_tick+6: continue
		var point = boxes.contact_point(f,clip(f),victim,clip(victim))
		if point==null: continue
		var back = LEFT if victim.face==1 else RIGHT
		var low = f.action in CROUCH_KICKS or f.action==RULES[f.id].LOW_PUNCH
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
	resolve_specials()
	resolve_supers()
	Drive.contacts(self)
	for hit in impacts:
		Drive.intercept(self,hit)
	# A simultaneous trade has no unique winner. Preserve the existing order.
	if impacts.size()==1 and not impacts[0].blocked:
		last_striker = 1-impacts[0].target
	for hit in impacts:
		if hit.get("parried",false): continue
		if hit.get("armored",false):
			freeze=maxi(freeze,4)
			continue
		if hit.get("break_guard",false): hit.damage=0
		else: score_hit(hit)
		var victim = fighters[hit.target]
		var power = hit.strength
		victim.veil = 0.
		if Drive.crush(self,hit,victim): continue
		freeze = maxi(freeze,[4,6,10][power] if hit.anti_air else [3,5,8][power])
		if hit.has("super_index") and not hit.blocked:
			var source = fighters[1-hit.target]
			source.super_contact = true
			source.super_finish = hit.knock
			if hit.special in LEVEL_THREE:
				freeze = 21 if hit.knock else (6 if hit.super_index<2 else 2)
			elif hit.special in LEVEL_TWO:
				freeze = FINISH_FREEZE[1] if hit.knock else 3
			else:
				freeze = FINISH_FREEZE[0] if hit.knock else [4,2,2,2][hit.super_index]
		elif hit.has("super_index"):
			freeze = roundi(freeze/SUPER_SPEED)
		victim.push = hit.dir*([3.,4.,5.][power] if hit.blocked else [5.,7.,9.][power])
		if hit.air_hit or hit.get("launch",false):
			# A juggle can restart AirHurt without changing the action name.
			victim.wall_hold = 0
			victim.y = maxi(1,victim.y)
			change(victim,"AirHurt")
			victim.age = 0
			victim.tap = 0
			victim.air_buffer = 0
			victim.landed = false
			victim.push = hit.dir*([8.,11.,14.][power] if hit.anti_air else [6.,9.,12.][power])
			victim.vy = [11.,15.,19.][power] if hit.anti_air else [7.,10.,13.][power]
			if hit.get("sustain",false):
				victim.vy = 4.7
				victim.push = 0.
			if hit.get("special","")=="IronBarrage" and hit.knock:
				victim.vy = 23.
				victim.push = hit.dir*11.
			if hit.get("special","") in LEVEL_THREE:
				victim.vy = 20.
				victim.push = hit.dir*13.
				if hit.special=="Unchained":
					victim.rebound = true
					victim.wall_tick = -100
					victim.land_tick = -100
					victim.wall = clampi(victim.x+hit.dir*456,128-stage_extension,1152+stage_extension)
					victim.push = hit.dir*30.
			if hit.get("special","") in LEVEL_TWO:
				victim.carrier = -1 if hit.knock else 1-hit.target
				victim.vy = (17. if hit.special=="Tempest" else 14.) if hit.knock else 0.
				victim.push = hit.dir*(14. if hit.special=="Tempest" else 9.) if hit.knock else 0.
				if hit.knock and hit.special=="Tempest":
					dust_events.append({"x":victim.x,"power":2,"dir":hit.dir})
			continue
		if hit.kick and hit.low and power==2 and not hit.blocked:
			change(victim,"SweepKnockdown")
			victim.tap = 0
			victim.landed = false
			victim.push = hit.dir*12.
			continue
		if power==2 and (hit.counter or hit.get("knock",false)) and not hit.blocked:
			freeze = maxi(freeze,10)
			change(victim,"HeavyKnockback")
			victim.age = 0
			victim.tap = 0
			victim.landed = false
			victim.push = hit.dir*(21. if hit.get("special","")=="Inferno" else 15.)
			continue
		victim.stun = [7,11,16][power] if hit.blocked else [12,24,25][power]
		if hit.has("next_hit"):
			victim.stun = hit.next_hit+2
			victim.push = hit.dir*1.5
			if hit.special in LEVEL_THREE or hit.get("sustain",false): victim.push = 0.
		if hit.blocked and victim.overload: victim.stun += Drive.EXTRA_BLOCK
		if hit.get("grab",false):
			victim.stun = 32
			victim.push = 0.
		var reaction = "HurtMedium" if power==1 else "HurtHigh"
		if hit.get("reaction","") in HIT_REACTIONS: reaction = hit.reaction
		if hit.low or (hit.kick and power==0 and not hit.air): reaction = "HurtLow"
		if hit.crouched: reaction = "HurtCrouched"
		if hit.blocked: reaction = "CrouchBlock" if hit.crouched else "Block"
		change(victim,reaction)
		victim.age = clip(victim).duration_ticks*.45 if hit.blocked else clip(victim).impact_tick
		victim.tap = 0

static func super_sequence(face, chord):
	var forward = RIGHT if face==1 else LEFT
	return [DOWN,DOWN|forward,forward|chord]

# Count input frames even during hitstop. The motion must belong to this facing.
func read_command(f,keys):
	var pressed = keys & ~f.raw & ATTACK_MASK
	f.raw = keys
	f.super_level = 0
	var forward = RIGHT if f.face==1 else LEFT
	var direction = keys & (DOWN|LEFT|RIGHT|JUMP)
	f.qcf_time -= 1
	if f.qcf_face!=f.face or direction & JUMP or direction & (LEFT if f.face==1 else RIGHT):
		f.qcf=0
		f.first_key=0
	if f.qcf_time<0: f.qcf=0
	if direction==DOWN:
		f.qcf_face=f.face
		f.qcf=1
		f.qcf_time=12
	elif direction==(DOWN|forward) and f.qcf==1:
		f.qcf=2
	elif direction==forward and f.qcf==2:
		f.qcf=3
		f.qcf_time=6
	elif direction==forward and f.qcf==1:
		f.qcf=0
	if (keys & SHATTER)==SHATTER:
		f.first_key=0
		f.qcf=0
		return (keys & ~SHATTER) | DRIVE
	if Drive.deflect_held(self,keys) or keys & DRIVE:
		f.first_key=0
		f.qcf=0
		return keys
	if f.first_key:
		f.key_age+=1
		if not pressed and f.key_age<CHORD_WINDOW:
			return keys & ~f.first_key
		# Deliver a single special once if the second button never arrives.
		keys |= f.first_key
		pressed |= f.first_key
		f.first_key=0
		f.qcf=0
		f.motion=1
		f.motion_tick=tick
	elif f.qcf==3 and pressed:
		f.qcf=0
		if pressed & SUPER_BUTTONS and (pressed & (pressed-1))==0:
			f.first_key=pressed
			f.key_age=0
			return keys & ~pressed
	else:
		return keys
	var index = SUPER_CHORDS.find(pressed)
	if index>=0:
		f.super_level=index+1
		f.bare_tick=-100
		f.motion_tick=-100
	return keys

func try_super(i,input):
	var f = fighters[i]
	var level = f.super_level
	if level<1 or level>RULES[f.id].SUPER_NAMES.size(): return false
	if f.action=="Parry": return false
	if throws.owner>=0 or f.throw_tick>=0: return false
	if match_rules and f.meter < level*100.: return false
	var cancel = can_cancel_super(f,level)
	if not cancel and f.action not in WALK+["Idle","Crouch","DashForward"]: return false
	if match_rules: f.meter = maxf(0.,f.meter-level*100.)
	var v = fighters[1-i]
	change(f,RULES[f.id].SUPER_NAMES[level-1])
	f.previous = input
	f.origin = f.x
	f.direction = f.face
	f.motion = 0
	f.bare_tick = -100
	var gap = (v.x-f.x)*f.face
	var travel = clampi(gap+278,0,800) if f.id=="KKK" else clampi(gap-180,0,350)
	# Don't reappear inside the opponent at the arena boundary.
	if f.id=="KKK" and (640+f.face*(640-f.x)+stage_extension-128)<gap+148:
		travel = maxi(0,gap-260)
	f.destination = f.origin+travel*f.face
	if level==3:
		f.veil = 0.
		f.destination = f.origin+clampi(gap-(205 if f.id=="KKK" else 350),0,1024 if cancel else 338)*f.face
		if cancel and v.action in ["HeavyKnockback","AirHurt"] and not v.landed:
			change(v,"HurtMedium")
			v.y = 0
			v.vy = 0.
			v.push = 0.
			v.stun = 40
	if level==2:
		f.veil = 0.
		f.power = 2
		f.destination = f.origin+clampi(gap-245,0,350)*f.face
		f.pillar = clampi(gap,148,540)
		f.guarded = false
		f.resolved_hits = 0
		f.catch_tick = -1
		f.finish_tick = roundi(clip(f).hits.back().at_tick)
		if cancel and v.action=="HeavyKnockback" and not v.landed:
			change(v,"AirHurt")
			v.y = 1
		if cancel and v.action=="AirHurt" and not v.landed:
			v.carrier = i
			f.super_contact = true
			f.catch_height = v.y
			f.catch_x = v.x
	if cancel and v.action in HIT_REACTIONS:
		v.stun = maxi(v.stun,ceili(clip(f).hits[0].at_tick/(1. if level==3 else SUPER_SPEED))+1)
		v.push = 0.
	charging = i
	charge = CHARGE
	freeze = 0
	last_striker = i
	return true

func pillar_x(f,index):
	var edge = 128-stage_extension
	var stride = minf(136.,(780.-f.pillar)/3.)
	if f.guarded: stride = 2.
	return clampi(roundi(f.origin+f.direction*(f.pillar+index*stride)),edge,1280-edge)

# Advance the carried fighter after both actors, independent of player order.
func carry_super(v):
	var f = fighters[v.carrier]
	if f.action not in LEVEL_TWO:
		v.carrier = -1
		return
	var t = f.age
	var start = clip(f).hits[0].at_tick
	if t<start:
		v.y = roundi(lerpf(f.catch_height,55.,smoothstep(0.,start,t)))
		v.x = f.catch_x
	elif f.action=="JudgmentDay":
		var j = clampi(floori((t-52.)/20.),0,2)
		var p = clampf((t-52.-20*j)/20.,0.,1.)
		var heights = [1.,52.,87.,111.]
		v.x = roundi(lerpf(pillar_x(f,j),pillar_x(f,j+1),p))
		v.y = roundi(lerpf(heights[j],heights[j+1],p)+295.*p*(1.-p))
	else:
		var rise = smoothstep(30.,46.,t)
		var slam = smoothstep(90.,112.,t)
		v.x = roundi(lerpf(f.catch_x,f.x+f.direction*(242.+86.*slam),rise))
		v.y = maxi(1,roundi((208.+24.*sin((t-30.)*PI/20.))*rise*(1.-slam*slam)))
	if f.catch_tick>=0 and t<f.catch_tick+8:
		var blend = smoothstep(f.catch_tick,f.catch_tick+8.,t)
		v.x = roundi(lerpf(f.catch_x,v.x,blend))
		v.y = maxi(1,roundi(lerpf(f.catch_height,v.y,blend)))
	v.age = lerpf(3.,clip(v).duration_ticks*.43,clampf((t-start)/(112.-start),0.,1.))

const SLAM_ORIGIN = 328.
const SLAM_TRAVEL = 22.
const WAVE_DISTANCE = 405.*FX_UNIT

func level_two_contact(f,v,j,age,last):
	if f.resolved_hits & (1<<j): return false
	if f.action=="JudgmentDay":
		# Each eruption occupies its own patch of ground, even beyond the caster's reach.
		return age<=9 and absf(v.x-pillar_x(f,j))<=(148 if last else 118) and v.y<=320
	var distance = (v.x-f.x)*f.face
	if not last: return age==0 and distance>=0 and distance<=348 and v.y<=240
	# The jet at the chain tips and the expanding ground wave share one hit.
	var front = SLAM_ORIGIN+WAVE_DISTANCE*age/SLAM_TRAVEL
	return (age<=12 and absf(distance-SLAM_ORIGIN)<=180 and v.y<=196) or (
		age<=SLAM_TRAVEL and absf(distance-front)<=84 and v.y<=96)

func resolve_supers():
	for i in 2:
		var f = fighters[i]
		if f.action not in RULES[f.id].SUPER_NAMES: continue
		var v = fighters[1-i]
		var hits = clip(f).hits
		# Hold alternate simulation frames during the final windup after a confirmed hit.
		var remaining = roundi(hits.back().at_tick)-f.age
		if f.super_contact and remaining>0 and remaining<=6:
			freeze = maxi(freeze,1)
		for j in hits.size():
			var age = f.age-roundi(hits[j].at_tick)
			if age<0: continue
			var last = j==hits.size()-1
			var carried = v.carrier==i
			if f.action in LEVEL_TWO:
				if carried:
					if age!=0 or (f.resolved_hits & (1<<j)): continue
				elif not level_two_contact(f,v,j,age,last): continue
			elif age!=0: continue
			if f.action=="Inferno" and j==hits.size()-1:
				f.blast_x = f.x+f.face*clampf((v.x-f.x)*f.face,148.,415.)
			var distance = (v.x-f.x)*f.face
			if f.action in LEVEL_THREE:
				if j==0:
					if distance<0 or distance>(280 if f.id=="KKK" else 510) or v.y>155: continue
				elif not f.super_contact: continue
			elif f.action not in LEVEL_TWO and (distance<0 or distance>(415 if f.id=="KKK" else 282) or v.y>155): continue
			var height = 50 if last and f.action=="Tempest" else (283 if last else 215)
			if special_contact(i,f.action,Vector2(v.x,-v.y-height),f.face):
				var hit = impacts.back()
				if f.action in LEVEL_THREE:
					if not hit.blocked:
						hit.air_hit = false
						hit.launch = last
						v.y = 0
						if j==0: shots.clear()
				if f.action in LEVEL_TWO:
					f.resolved_hits |= 1<<j
					if last: f.finish_tick = f.age
				if f.action=="JudgmentDay" and hit.blocked: f.guarded = true
				if f.action in LEVEL_TWO and not hit.blocked:
					if not carried:
						f.catch_tick = f.age
						f.catch_x = v.x
						f.catch_height = v.y
					hit.launch = true
				hit.super_index = j
				hit.knock = last
				if last and f.action=="IronBarrage" and not hit.blocked:
					hit.launch = true
				if not last and not (hit.blocked and f.action in LEVEL_THREE):
					hit.strength = 1
					hit.next_hit = ceili((hits[j+1].at_tick-f.age)/(1. if f.action in LEVEL_THREE else SUPER_SPEED))

func step(a, b):
	if not match_rules or match_winner>=0:
		step_combat(a,b)
		return
	var hp0=fighters[0].hp
	var hp1=fighters[1].hp
	step_combat(a,b)
	match_damage[0]+=maxi(0,hp1-fighters[1].hp)
	match_damage[1]+=maxi(0,hp0-fighters[0].hp)
	for hit in impacts:
		if hit.blocked or hit.get("parried",false) or hit.get("damage",0)<=0: continue
		var side=1-hit.target
		match_hits[side]+=1
		match_best[side]=maxi(match_best[side],fighters[side].hits)

func step_combat(a,b):
	events.clear()
	impacts.clear()
	dust_events.clear()
	if match_rules and round_over!="":
		round_over_ticks += 1
		Finale.step(self)
		if match_winner<0 and round_over_ticks>=round_over_limit():
			next_round()
		return
	if charge>0:
		charge -= 1
		if charge==0: charging = -1
		return
	if training_mode:
		a=read_command(fighters[0],a)
		b=read_command(fighters[1],b)
		if try_super(0,a) or try_super(1,b): return
		if fighters[0].super_level: a &= ~ATTACK_MASK
		if fighters[1].super_level: b &= ~ATTACK_MASK
	if freeze>0:
		for i in 2:
			var f = fighters[i]
			if f.action=="Parry" and f.perfect:
				var keys = a if i==0 else b
				var attack = keys & ~f.previous & ATTACK_MASK
				if attack and not Drive.deflect_held(self,keys):
					f.riposte = attack | (keys & DOWN)
				f.previous = keys
			if f.action=="ChainHook" and f.grab:
				var input = a if i==0 else b
				if input & ~f.previous & PUNCH_MASK: f.uppercut_queued = true
				f.previous = input
			if f.action in NORMALS and f.action not in AIR_NORMALS:
				var input = a if i==0 else b
				Drive.read_rush(self,f,input)
				if not Drive.deflect_held(self,input):
					buffer_normal(f,input,input & ~f.previous,int(bool(input & RIGHT))-int(bool(input & LEFT)))
				f.previous = input
		freeze -= 1
		return
	if not training_mode and (fighters[0].hp == 0 or fighters[1].hp == 0):
		return
	tick += 1
	for f in fighters:
		Drive.recover(self,f)
	if throws.owner>=0:
		throws.step(self,[a,b])
		advance_shots(false)
		return
	var old_x = [fighters[0].x,fighters[1].x]
	advance(fighters[0],a)
	advance(fighters[1],b)
	for v in fighters:
		if v.carrier>=0: carry_super(v)
	var left = fighters[0] if fighters[0].x < fighters[1].x else fighters[1]
	var right = fighters[1] if left == fighters[0] else fighters[0]
	var edge = 128-stage_extension
	# A wall must not absorb the separation from a grounded strike. Transfer
	# the blocked part to the attacker, preserving the spacing at mid-screen.
	for i in 2:
		var victim = fighters[i]
		var attacker = fighters[1-i]
		if victim.action in REACTIONS and attacker.action in NORMALS and attacker.y==0:
			attacker.x -= victim.x-clampi(victim.x,edge,1280-edge)
	for f in fighters:
		f.x = clampi(f.x,edge,1280-edge)
	if stage_extension>0 and right.x-left.x>1024:
		# Stop outward movement at the screen edges without dragging a stationary rival.
		var limit = clampi(roundi((left.x+right.x-1024)*.5),old_x.max()-1024,old_x.min())
		left.x = clampi(limit,left.x,right.x-1024)
		right.x = left.x+1024
	if absi(left.y-right.y)<125 and right.x-left.x<148 and maxf(left.veil,right.veil)<.35:
		left.x = clampi(roundi((left.x+right.x-148)*0.5),edge,1132-edge)
		right.x = left.x+148
	if not training_mode or (left.y==0 and left.action not in SPECIALS[left.id]): left.face = 1
	if not training_mode or (right.y==0 and right.action not in SPECIALS[right.id]): right.face = -1
	if training_mode:
		for i in 2:
			var target = fighters[1-i]
			if target.action!="Dizzy" and target.dizzy_ticks==0:
				if target.stun_cooldown>0: target.stun_cooldown -= 1
				elif target.stun_meter>0.: target.stun_meter = maxf(0.,target.stun_meter-.35)
			if target.action not in HIT_REACTIONS and target.action not in DOWN_SEQUENCE:
				fighters[i].hits = 0
				fighters[i].damage = 0
				target.juggles = 0
				if not match_rules: target.hp = 100
		resolve_normals()
		# Account for energy returned by a successful last-frame Deflect.
		for f in fighters:
			if f.drive==0 and not f.overload: Drive.exhaust(self,f)
		if impacts.is_empty(): throws.contact(self)
		round_ticks = maxi(0,round_ticks-1)
		if match_rules:
			# Let a confirmed cinematic reach its last impact even at zero HP.
			for actor in fighters:
				if actor.action in LEVEL_THREE and actor.super_contact and not actor.super_finish: return
			if fighters[0].hp==0 or fighters[1].hp==0:
				for actor in fighters:
					if actor.action in LEVEL_THREE and actor.get("super_finish",false): cinematic_ko = true
				round_over = "DOUBLE K.O." if (fighters[0].hp==0 and fighters[1].hp==0) else "K.O."
				round_winner = -1 if fighters[0].hp==fighters[1].hp else (0 if fighters[1].hp==0 else 1)
				round_perfect = round_winner>=0 and fighters[round_winner].hp==100
				round_over_ticks = 0
				if round_winner>=0:
					wins[round_winner] += 1
					if wins[round_winner]>=WINS_TO_MATCH: match_winner = round_winner
			elif round_ticks==0:
				round_over = "TIME OVER"
				round_winner = -1 if fighters[0].hp==fighters[1].hp else (0 if fighters[0].hp>fighters[1].hp else 1)
				round_perfect = round_winner>=0 and fighters[round_winner].hp==100
				round_over_ticks = 0
				if round_winner>=0:
					wins[round_winner] += 1
					if wins[round_winner]>=WINS_TO_MATCH: match_winner = round_winner
		elif round_ticks==0:
			round_ticks = ROUND_SECONDS*60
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

func special_contact(i,move,point,dir):
	var v = fighters[1-i]
	if invulnerable(v) and not (move in LEVEL_TWO and v.carrier==i): return false
	var low = move=="GroundBreaker"
	var crouched = v.action in CROUCH_PUNCHES+CROUCH_KICKS+["Crouch","CrouchBlock","HurtCrouched"]
	var back = LEFT if v.face==1 else RIGHT
	var guard = v.action=="CrouchBlock" or (v.action=="Crouch" and (v.previous & back)!=0)
	if not low: guard = guard or v.action=="Block" or (v.action=="WalkBackward" and (v.previous & back)!=0)
	var grab = move=="ChainHook"
	if v.action=="Parry" and not grab: guard = true
	var launch = move in ["IronCyclone","Hellfire","Uppercut"]
	impacts.append({"target":1-i,"point":point,"dir":dir,"strength":1 if grab else 2,
		"kick":move in ["GroundBreaker","PhantomKick","IronCyclone"],"low":low,"blocked":guard,
		"crouched":crouched,"air":false,"air_hit":v.y>0,"anti_air":launch and v.y>0,
		"counter":false,"launch":launch and not guard,"knock":move=="PhantomKick",
		"grab":grab and not guard and v.y==0,"special":move})
	return true

func resolve_specials():
	for i in 2:
		var f = fighters[i]
		var v = fighters[1-i]
		var move = f.action
		if move not in SPECIALS[f.id] or move=="SpectralMarch": continue
		var m = clip(f)
		var dt = f.age-m.impact_tick
		if dt<0: continue
		if f.id=="Nazy":
			RULES[f.id].contact(self,i,m)
			continue
		var distance = (v.x-f.x)*f.face
		var point = Vector2(v.x,-v.y-215)
		if move=="Purification":
			if dt==0:
				shots.append({"x":float(f.x),"dir":f.face,"owner":i,"age":-1,"burst":-1,"speed":FIRE_SPEED[f.power]})
			continue
		if f.grab:
			var end = m.frames[42].at_tick if move=="ChainUppercut" else m.duration_ticks
			var pull = smoothstep(6.,.43*(end-m.impact_tick),dt)
			var reach = minf(absf(f.grab_x-f.origin),300.)
			v.x = clampi(roundi(lerpf(f.grab_x,f.origin+f.face*reach,pull)),128-stage_extension,1152+stage_extension)
			if move=="ChainHook" and f.age>=44.: f.grab = false
			if move=="ChainUppercut" and f.age>=m.follow_up.at_tick:
				f.grab = false
				special_contact(i,"Uppercut",Vector2(v.x,-290),f.face)
			continue
		if f.connected or distance<0: continue
		var touches = false
		match move:
			"ChainHook","ChainUppercut":
				touches = dt==0 and distance<=640 and v.y<155
				move = "ChainHook"
			"Hellfire":
				touches = dt<26 and distance>=72 and distance<=405
			"IronCyclone":
				touches = dt<32 and distance<=315 and (v.y>0 or v.action!="Crouch")
				point.y = -345
			"GroundBreaker":
				var progress = dt/((m.duration_ticks-m.impact_tick)*.32)
				touches = v.y==0 and progress<=1.05 and absf(distance-(272+405*progress)*FX_UNIT)<85
				point.y = -40
			"PhantomKick":
				touches = dt<6 and distance<=260 and v.y<220
		if touches and special_contact(i,move,point,f.face):
			f.connected = true
			f.grab = impacts.back().grab
			f.grab_x = v.x
	advance_shots(true)

static func shot_x(shot):
	return shot.x+shot.dir*FX_UNIT*(325+606*shot.age*shot.speed/35.28)

func advance_shots(can_hit):
	for shot in shots.duplicate():
		if shot.burst>=0:
			shot.burst+=1
			if shot.burst>=21: shots.erase(shot)
			continue
		var v = fighters[1-shot.owner]
		shot.age+=1
		var x = shot_x(shot)
		var gap = (v.x-x)*shot.dir
		# A forward jump can clear the flame near its apex (280 units).
		if can_hit and gap<96 and (gap> -96 or shot.age==0 and gap> -240) and v.y<260 and special_contact(shot.owner,"Purification",Vector2(v.x,-268),shot.dir):
			shot.burst = 0
		elif x< -stage_extension or x>1280+stage_extension: shots.erase(shot)
