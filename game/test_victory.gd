extends SceneTree
func _init():
	run.call_deferred()

func press(stage,key):
	var e=InputEventKey.new()
	e.keycode=key
	e.pressed=true
	stage._unhandled_input(e)

func run():
	root.gui_disable_input=true
	var menu=root.get_node("ToolsMenu")
	var mixer=root.get_node("AudioDirector")
	root.set_meta("stage_muted",true)
	root.set_meta("stage_help",false)
	for option in 4:
		menu.mode="versus"
		menu.difficulty=4
		menu.cpu_slot=1
		change_scene_to_file(menu.NIGHT)
		await scene_changed
		var stage=current_scene
		stage.set_process_unhandled_input(false)
		var view=stage.fighters
		var sim=view.sim
		var screen=stage.victory
		var side=option%2
		view.intro.stop()
		view.set_physics_process(false)
		sim.reset_match()
		for round_index in 2:
			sim.fighters[0].x=550
			sim.fighters[1].x=730
			for i in 1800:
				var attack=0
				if i%45==0:
					sim.fighters[0].x=550
					sim.fighters[1].x=730
					attack=sim.HEAVY
				sim.step(attack if side==0 else 0,attack if side==1 else 0)
				if sim.round_over!="": break
			assert(sim.round_winner==side)
			if not round_index:
				for i in sim.round_over_limit(): sim.step(0,0)
				assert(sim.match_winner<0 and not screen.visible)
		assert(sim.match_hits[side]>=2 and sim.match_damage[side]==200 and sim.match_best[side]>=1)
		for i in 170: sim.step(0,0)
		screen._process(.95)
		assert(screen.visible and screen.winner==side)
		mixer._process(2.)
		mixer._process(1.)
		assert(mixer.music.stream==mixer.VICTORY)
		if "--capture" in OS.get_cmdline_user_args() and option<2:
			for n in 4: await RenderingServer.frame_post_draw
			var img=root.get_texture().get_image()
			img.resize(800,450)
			img.save_png("res://.godot/winner%d.png"%side)
		for i in option: press(stage,KEY_DOWN)
		assert(screen.row==option,str([screen.row,option]))
		press(stage,KEY_ENTER)
		if not option:
			assert(not screen.visible and sim.match_winner<0 and sim.match_hits==[0,0] and view.is_physics_processing(),str([screen.visible,sim.match_winner,sim.match_hits,view.is_physics_processing()]))
		else:
			await scene_changed
			if option==3: assert(current_scene.page=="main")
			else:
				assert(current_scene.page=="versus")
				assert(current_scene.versus.step==("arena" if option==2 else "select"))
				assert(current_scene.versus.cpu==1 and current_scene.versus.level==4)
		print("OK victory option ",option)
	quit()
