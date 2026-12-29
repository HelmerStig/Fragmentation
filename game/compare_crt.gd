extends SceneTree

func _init():
	run.call_deferred()

func capture(label):
	for frame in 4: await RenderingServer.frame_post_draw
	var img=root.get_texture().get_image()
	var prefix="res://.godot/crt_"+OS.get_cmdline_user_args()[0]+"_"+label
	img.save_png(prefix+".png")
	img.resize(512,288,Image.INTERPOLATE_LANCZOS)
	img.save_png(prefix+"_small.png")

func run():
	root.set_meta("stage_muted",true)
	root.set_meta("stage_help",false)
	seed(42)
	for name in ["mississippi","cotton_field"]:
		var stage=load("res://"+name+".tscn").instantiate()
		root.add_child(stage)
		stage.fighters.set_physics_process(false)
		stage.fighters.intro.stop()
		stage.set_process(false)
		stage._process(0.)
		for enabled in [false,true]:
			stage.set_crt(enabled)
			await capture(name+("_on" if enabled else "_off"))
		if stage.night:
			stage.pause_menu.open_menu()
			stage.pause_menu._process(.2)
			await capture("pause_on")
		stage.free()
	var boot=load("res://boot.tscn").instantiate()
	root.add_child(boot)
	boot.page="main"
	boot.effects.set_process(false)
	for enabled in [false,true]:
		root.set_meta("stage_crt",enabled)
		await capture("menu"+("_on" if enabled else "_off"))
	print("OK CRT comparison")
	quit()
