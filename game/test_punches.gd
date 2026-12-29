extends SceneTree

const Fight = preload("res://fight.gd")
const BUTTONS = [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY,Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK]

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
		for attack in BUTTONS.size():
			var power = attack%3
			var kick = attack>=3
			for scenario in ["miss","guard","hit"]:
				sim.reset()
				view.sparks.clear()
				var f = sim.fighters[i]
				var victim = sim.fighters[1-i]
				var gap = 512 if scenario=="miss" else 148
				if scenario=="hit" and i==1 and attack==2: gap=358
				if scenario=="hit" and kick: gap=200
				victim.x = 640+f.face*gap/2
				f.x = 640-f.face*gap/2
				var count = 0
				for t in 65:
					var input = [0,0]
					if t==0: input[i]=BUTTONS[attack]
					if scenario=="guard": input[1-i]=Fight.RIGHT if i==0 else Fight.LEFT
					sim.step(input[0],input[1])
					view.sparks.advance(sim.impacts)
					view._process(0.)
					if sim.last_striker==i:
						assert(view.sprites[i].z_index>view.sprites[1-i].z_index)
					assert(view.sparks.z_index>view.sprites[i].z_index)
					if scenario=="miss": assert(view.sparks.bursts.is_empty())
					if "--fx" in OS.get_cmdline_user_args() and not view.sparks.bursts.is_empty() and view.sparks.bursts[0].age==3:
						await process_frame
						await RenderingServer.frame_post_draw
						var fx = root.get_texture().get_image()
						fx.resize(640,roundi(640.*fx.get_height()/fx.get_width()))
						fx.save_png("res://.godot/fx-%d-%d-%s.png"%[i,attack,scenario])
					if sim.impacts.is_empty(): continue
					count += 1
					var hit = sim.impacts[0]
					assert(hit.target==1-i and hit.strength==power)
					assert(hit.blocked==(scenario=="guard"))
					assert(hit.kick==kick)
					if kick and not hit.blocked: assert(victim.action==["HurtLow","HurtMedium","HurtHigh"][power])
					assert(t>=sim.clip(f).impact_tick and sim.freeze>0)
					if "--capture" in OS.get_cmdline_user_args() and scenario=="hit":
						view.overlays[i].visible=true
						await process_frame
						await RenderingServer.frame_post_draw
						var img = root.get_texture().get_image()
						img.resize(640,roundi(640.*img.get_height()/img.get_width()))
						img.save_png("res://.godot/normal-%d-%d.png"%[i,attack])
						view.overlays[i].visible=false
				assert(count==(0 if scenario=="miss" else 1),str([i,attack,scenario,count]))
				assert(f.action=="Idle")
				assert(sim.last_striker==(i if scenario=="hit" else -1))
			for forward in [true,false]:
				sim.reset()
				var direction = Fight.RIGHT if (i==0)==forward else Fight.LEFT
				var input = [0,0]
				input[i] = direction
				sim.step(input[0],input[1])
				sim.step(0,0)
				sim.step(input[0],input[1])
				for tick in 8: sim.step(0,0)
				var x = sim.fighters[i].x
				input[i] = direction|BUTTONS[attack]
				sim.step(input[0],input[1])
				if forward:
					assert(sim.fighters[i].action==Fight.NORMALS[attack])
					assert(sim.fighters[i].age==0 and sim.fighters[i].x==x)
				else:
					assert(sim.fighters[i].action=="DashBackward")
	sim.reset()
	sim.fighters[0].x=560
	sim.fighters[1].x=720
	sim.step(Fight.PUNCH,Fight.PUNCH)
	for t in 4: sim.step(0,0)
	assert(sim.impacts.size()==2)
	assert(sim.last_striker==-1)
	sim.reset()
	var toggle = InputEventKey.new()
	toggle.keycode = KEY_F4
	toggle.pressed = true
	stage._unhandled_input(toggle)
	assert(view.swapped and stage.shortcuts.text.begins_with("Slave"))
	assert(sim.fighters[0].x==384 and sim.fighters[1].x==896)
	view.apply_controls(Fight.HEAVY,Fight.MEDIUM)
	assert(sim.fighters[1].action=="StandingHeavyPunch" and sim.fighters[0].action=="StandingMediumPunch")
	stage._unhandled_input(toggle)
	assert(not view.swapped and stage.shortcuts.text.begins_with("KKK"))
	stage.free()
	print("OK punches, kicks, misses, blocks, trades")
	quit()
