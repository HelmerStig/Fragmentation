extends RefCounted

const LEFT = 1
const RIGHT = 2
const JUMP = 4
const GUARD = 8
const PUNCH = 16
const WALK = ["WalkForward", "WalkBackward"]
var fighters = []
var clips = {}
var events = []
var tick = 0
var boxes = preload("res://capsules.gd").new()

func _init():
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://generated/moves.json"))
	assert(data.schema == "fragmentation.moves.v1" and data.ticks_per_second == 60)
	for m in data.moves:
		clips[m.character + "/" + m.move] = m
	reset()

func reset():
	tick = 0
	events.clear()
	fighters.clear()
	for i in 2:
		fighters.append({"id":["KKK","Slave"][i], "x":408+464*i, "y":0, "face":1-2*i,
			"action":"Idle", "age":0, "previous":0, "hp":100, "flash":0})

func clip(f):
	return clips[f.id + "/" + f.action]

func change(f, action):
	if f.action == action:
		return
	var reverse = action in WALK and f.action in WALK
	var phase = f.age / float(clip(f).duration_ticks)
	f.action = action
	f.age = fposmod((1.0-phase)*clip(f).duration_ticks,clip(f).duration_ticks) if reverse else 0

func advance(f, buttons):
	var pressed = buttons & ~f.previous
	f.previous = buttons
	f.flash = maxi(0,f.flash-1)
	var dx = int(bool(buttons & RIGHT))-int(bool(buttons & LEFT))
	f.age += 1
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

func step(a, b):
	events.clear()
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
	left.face = 1
	right.face = -1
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
