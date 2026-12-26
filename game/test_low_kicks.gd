extends SceneTree

const Fight = preload("res://fight.gd")
const BUTTONS = [Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK]

func _init():
	run.call_deferred()

func run():
	var stage = load("res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim = view.sim
	for i in 2:
		for power in 3:
			for scenario in ["miss","standing","guard","jump","crouch"]:
				sim.reset()
				view.sparks.clear()
				var f = sim.fighters[i]
				var target = sim.fighters[1-i]
				var gap = 512 if scenario=="miss" else 148
				f.x = 640-f.face*gap/2
				target.x = 640+f.face*gap/2
				var input = [0,0]
				input[i] = Fight.DOWN
				if scenario in ["guard","crouch"]: input[1-i]=Fight.DOWN
				for t in 16: sim.step(input[0],input[1])
				if scenario=="guard": input[1-i]|=Fight.RIGHT if i==0 else Fight.LEFT
				if scenario=="jump": input[1-i]=Fight.JUMP
				input[i]|=BUTTONS[power]
				var hits = 0
				var seen = []
				for t in 125:
					sim.step(input[0],input[1])
					view.sparks.advance(sim.impacts)
					if t==0: assert(f.action==Fight.CROUCH_KICKS[power])
					if not sim.impacts.is_empty():
						hits+=1
						assert(t==[5,7,10][power])
						assert(sim.impacts[0].blocked==(scenario=="guard"))
						if scenario=="guard": assert(target.action=="CrouchBlock")
						elif power==2: assert(target.action=="SweepKnockdown")
						else: assert(target.action==("HurtCrouched" if scenario=="crouch" else "HurtLow"))
					var first = target.action in Fight.DOWN_SEQUENCE and not target.action in seen
					if first: seen.append(target.action)
					if "--capture" in OS.get_cmdline_user_args() and scenario=="standing" and (not sim.impacts.is_empty() or (first and target.action=="Grounded")):
						view.overlays[i].visible=not first or target.action!="Grounded"
						await process_frame
						await RenderingServer.frame_post_draw
						var img = root.get_texture().get_image()
						img.resize(640,roundi(640.*img.get_height()/img.get_width()))
						img.save_png("res://.godot/low-%d-%d-%s.png"%[i,power,target.action])
						view.overlays[i].visible=false
				assert(hits==int(not scenario in ["miss","jump"]),str([i,power,scenario,hits]))
				var sweep = ["SweepKnockdown","Grounded","WakeUp"]
				assert(seen==(sweep if power==2 and scenario in ["standing","crouch"] else []))
				assert(f.action=="Crouch" and target.action in ["Idle","Crouch"])
	stage.free()
	print("OK low kicks, low guard, jump avoidance, sweep and recovery")
	quit()
