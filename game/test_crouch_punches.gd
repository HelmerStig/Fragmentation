extends SceneTree

const Fight = preload("res://fight.gd")
const BUTTONS = [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY]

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
			var uppercut = i==0 and power==2
			for scenario in ["miss","crouch","guard","jump","chain","guard_chain","held"]:
				if scenario=="jump" and not uppercut: continue
				var chain = scenario in ["chain","guard_chain"]
				var guarding = scenario in ["guard","guard_chain"]
				if (chain or scenario=="held") and power!=0: continue
				sim.reset()
				view.sparks.clear()
				var f = sim.fighters[i]
				var other = sim.fighters[1-i]
				var dist = 512 if scenario=="miss" else 148
				if scenario=="jump": dist=200
				if i==1 and power==2 and scenario!="miss": dist=312
				f.x = 640-f.face*dist/2
				other.x = 640+f.face*dist/2
				var input = [Fight.DOWN,Fight.DOWN]
				for t in 16: sim.step(input[0],input[1])
				if scenario=="jump":
					input[1-i]=Fight.JUMP|Fight.LEFT
					sim.step(input[0],input[1])
					input[1-i]=0
					for t in 10: sim.step(input[0],input[1])
				if guarding: input[1-i]|=Fight.RIGHT if i==0 else Fight.LEFT
				var hits = 0
				for t in 65:
					input[i] = Fight.DOWN
					if t==0 or scenario=="held" or (chain and t==6): input[i]|=BUTTONS[power]
					sim.step(input[0],input[1])
					view.sparks.advance(sim.impacts)
					if t==0: assert(f.action==Fight.CROUCH_PUNCHES[power])
					if sim.impacts.is_empty(): continue
					hits+=1
					if guarding: assert(other.action=="CrouchBlock")
					elif scenario!="jump": assert(other.action=="HurtCrouched")
					if "--capture" in OS.get_cmdline_user_args() and scenario in ["jump","crouch"]:
						view.overlays[i].visible=true
						await process_frame
						await RenderingServer.frame_post_draw
						var img = root.get_texture().get_image()
						img.resize(640,roundi(640.*img.get_height()/img.get_width()))
						img.save_png("res://.godot/cp-%d-%d.png"%[i,power])
						view.overlays[i].visible=false
				# The authored KKK uppercut starts low enough to catch a crouching opponent.
				var expected = 0 if scenario=="miss" else (2 if chain else 1)
				assert(hits==expected,str([i,power,scenario,hits]))
				assert(f.action=="Crouch" and f.age==sim.clip(f).duration_ticks-1)
	stage.free()
	print("OK crouch normals, crouch guard, jab chains, anti-air")
	quit()
