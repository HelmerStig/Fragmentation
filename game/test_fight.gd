extends SceneTree

const Fight = preload("res://fight.gd")
var failed = false

func check(condition, message):
	if not condition:
		push_error(message)
		failed = true

func replay(fps):
	var sim = Fight.new()
	var log = []
	var elapsed = 0
	for render in fps*3:
		elapsed += 60
		while elapsed >= fps:
			elapsed -= fps
			var t = sim.tick
			var a = Fight.RIGHT if t < 24 else 0
			var b = Fight.LEFT if t < 24 else 0
			if t in [25,50,90]:
				a = Fight.PUNCH
			if t >= 24 and t < 42:
				b = Fight.GUARD
			if t == 90:
				b = Fight.PUNCH
			if t >= 126:
				a = Fight.RIGHT | (Fight.JUMP if t == 126 else 0)
			sim.step(a,b)
			log.append(JSON.stringify([sim.fighters,sim.events]))
			if t == 29:
				check("block-high" in sim.events and sim.fighters[1].hp==100,"Guard")
			if t == 54:
				check(sim.fighters[1].hp==90,"Light punch")
			if t == 94:
				check(sim.fighters[0].hp==90 and sim.fighters[1].hp==80,"Trade")
	check(sim.fighters[0].face==-1 and sim.fighters[0].y==0,"Side switch")
	return log

func _init():
	var reference = replay(60)
	for fps in [30,120]:
		check(replay(fps)==reference,"Replay mismatch at %d FPS" % fps)
	var sim = Fight.new()
	for i in 200:
		sim.step(Fight.LEFT,Fight.RIGHT)
	check(sim.fighters[0].x==128 and sim.fighters[1].x==1152,"Arena limits")
	sim.reset()
	sim.step(Fight.PUNCH,0)
	for i in 24:
		sim.step(0,0)
	check(sim.fighters[1].hp==100,"Miss")
	sim.reset()
	check(sim.tick==0 and sim.fighters[0].x==408,"Reset")
	if not failed:
		print("OK 30/60/120 FPS - 180 identical ticks, guard, punch, trade, jump, limits, miss, reset")
	quit(1 if failed else 0)
