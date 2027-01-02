extends SceneTree
const F = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var menu = root.get_node("ToolsMenu")
	menu.mode = "versus"
	menu.lineup = ["Nazy","Slave"]
	var stage = load("res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.set_process(false)
	view.hud_enabled = false
	view.intro.stop()
	var sim = view.sim
	for move in F.SPECIALS.Nazy:
		sim.reset_match()
		sim.round_ticks -= 240
		var f = sim.fighters[0]
		f.x = 462
		sim.fighters[1].x = 940
		f.power = F.SPECIALS.Nazy.find(move)%3
		sim.change(f,move)
		var clip = sim.clip(f)
		for age in [0,10,clip.impact_tick+2,clip.hits.back().at_tick+4,clip.duration_ticks-1]:
			f.age = age
			view._process(0.)
			view.motion_audio.update(sim)
			await process_frame
			if age==clip.impact_tick+2 and DisplayServer.get_name()!="headless":
				await RenderingServer.frame_post_draw
				root.get_texture().get_image().save_png("res://.godot/"+move+".png")
			assert(view.sprites[0].texture==view.sheets[clip.texture])
		print("OK stage ",move)
	view.motion_audio.reset()
	stage.queue_free()
	# Let the audio mixer release the last voice and ambient loops before exit.
	await create_timer(.25).timeout
	quit()
