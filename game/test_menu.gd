extends SceneTree

func _init():
	run.call_deferred()

func press(key):
	var event=InputEventKey.new()
	event.keycode=key
	event.pressed=true
	current_scene._input(event)

func capture(name):
	if "--capture" in OS.get_cmdline_user_args():
		await process_frame
		await RenderingServer.frame_post_draw
		var img=root.get_texture().get_image()
		if name=="select": img.save_png("res://.godot/last_arena.png")
		img.resize(640,360)
		img.save_png("res://.godot/menu_"+name+".png")

func run():
	var menu=root.get_node("ToolsMenu")
	change_scene_to_file("res://boot.tscn")
	await scene_changed
	await capture("title")
	press(KEY_SPACE)
	await capture("main")
	current_scene.row=current_scene.MAIN.find("OPZIONI")
	press(KEY_ENTER)
	assert(current_scene.rows().size()==5)
	press(KEY_DOWN)
	await capture("options")
	press(KEY_ESCAPE)
	for mode in ["versus","story","guide","training"]:
		var boot=current_scene
		assert(boot.page=="main")
		boot.row=["story","versus","guide","training"].find(mode)
		press(KEY_ENTER)
		if mode=="versus":
			assert(boot.versus.stage.visible)
			await capture("select")
			press(KEY_D)
			assert(boot.versus.picks==[1,0])
			press(KEY_LEFT)
			assert(boot.versus.picks==[0,1])
			press(KEY_D)
			press(KEY_C)
			press(KEY_C)
			press(KEY_G)
			assert(boot.versus.level==4)
			assert(boot.versus.cpu==0 and boot.versus.picks==[1,0])
			await capture("versus")
			press(KEY_Z)
			press(KEY_LEFT)
			assert(boot.versus.picks==[1,0])
			var click=InputEventMouseButton.new()
			click.pressed=true
			click.button_index=MOUSE_BUTTON_LEFT
			click.position=Vector2(720,330)
			boot._input(click)
			assert(boot.versus.locked==[true,false])
			var pad=InputEventJoypadButton.new()
			pad.pressed=true
			pad.button_index=JOY_BUTTON_DPAD_RIGHT
			boot._input(pad)
			assert(boot.versus.picks==[1,0])
			press(KEY_U)
			assert(boot.versus.step=="locked")
			boot.versus.advance(.48)
			await capture("locked")
			boot.versus.advance(1.2)
			press(KEY_RIGHT)
			assert(boot.versus.arena==1)
			assert(not boot.versus.stage.visible and boot.effects.backdrop.visible)
			await capture("stage")
			click.position=Vector2(640,100)
			boot._input(click)
			assert(boot.versus.step=="arena")
			click.position=Vector2(310,320)
			boot._input(click)
			assert(boot.versus.step=="vs" and boot.versus.arena==0)
			press(KEY_ESCAPE)
			click.position=Vector2(940,320)
			boot._input(click)
			assert(boot.versus.step=="vs" and boot.versus.arena==1)
			boot.versus.advance(.5)
			assert(boot.versus.stage.visible and not boot.effects.backdrop.visible)
			await capture("vs")
			boot.versus.advance(2.3)
		elif mode=="story":
			press(KEY_ENTER)
		await scene_changed
		while menu.loading: await process_frame
		assert(menu.mode==mode)
		if mode=="versus":
			assert(current_scene.scene_file_path==menu.DAY and menu.difficulty==4)
			assert(current_scene.fighters.sim.lineup==["Slave","KKK"])
		var view=current_scene.fighters
		var pause=current_scene.pause_menu
		if mode=="guide":
			assert(pause.open and pause.preview_mode and pause.guides.size()==2)
			pause._process(.2)
			await capture("guide")
			var help=InputEventKey.new()
			help.pressed=true
			help.keycode=KEY_T
			pause.handle_input(help)
			assert(pause.tutorial and not pause.preview_clip.visible)
			await process_frame
			await capture("tutorial")
			help.keycode=KEY_ESCAPE
			pause.handle_input(help)
			assert(not pause.tutorial and pause.open)
			pause.close_menu()
		else:
			if mode=="training":
				assert(not view.sim.match_rules and menu.cpu_slot==-1)
			else:
				assert(view.sim.match_rules and view.swapped==(mode=="story"))
				assert(menu.cpu_slot==(0 if mode=="versus" else 1))
				var clock=view.sim.round_ticks
				assert(view.intro.actor==0)
				assert(view.sim.fighters[0].action=="Intro")
				assert(view.intro.LINES.has(view.sim.fighters[0].id))
				for tick in 240:
					if view.intro.actor!=0: break
					view._physics_process(1./60.)
				assert(view.intro.actor==1 and view.sim.round_ticks==clock)
				view.intro.stop()
				assert(view.intro.actor==-1)
				view.sim.round_over="K.O."
				view.sim.round_over_ticks=view.sim.round_over_limit()-12
				view.intro._process(0.)
				assert(view.intro.shutter==1.)
				view.sim.reset_match()
				view.intro._process(0.)
				assert(view.intro.shutter==0.)
				for i in 600:
					view._physics_process(1.0/60)
					if view.sim.fighters[menu.cpu_slot if view.swapped else 1-menu.cpu_slot].hp<100: break
				assert(view.sim.fighters[menu.cpu_slot if view.swapped else 1-menu.cpu_slot].hp<100,"CPU failed to land a hit")
			pause.open_menu()
			pause._execute_option(pause.PAUSE_OPTIONS.size()-1)
		await scene_changed
		assert(current_scene.page=="main")
		print("OK ",mode)
	quit()
