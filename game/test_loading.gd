extends SceneTree

func _init():
	run.call_deferred()

func run():
	var menu = root.get_node("ToolsMenu")
	change_scene_to_file("res://boot.tscn")
	await scene_changed
	await process_frame
	var boot = current_scene
	assert(boot.page=="title" and not menu.loading)
	var confirm = InputEventKey.new()
	confirm.keycode=KEY_ENTER
	confirm.pressed=true
	boot._input(confirm)
	assert(boot.page=="main")
	boot.row=boot.MAIN.find("DEBUG")
	boot._input(confirm)
	for step in [[0,menu.NIGHT],[KEY_TAB,menu.DAY],[KEY_F7,menu.EDITOR],[KEY_ESCAPE,menu.DAY],[KEY_TAB,menu.NIGHT]]:
		var start = Time.get_ticks_msec()
		if step[0]:
			var event = InputEventKey.new()
			event.keycode = step[0]
			event.pressed = true
			menu._input(event)
		var observed = false
		var background = menu.overlay.backdrop
		var expected = "world_fire.png" if step[0]==0 else "loader_"+step[1].get_file().get_basename()+".jpg"
		if background.visible != (step[1]!=menu.EDITOR) or (background.visible and background.texture.resource_path.get_file()!=expected):
			push_error("Unexpected loading background for "+step[1])
			quit(1)
			return
		var last = 0.
		while menu.loading and Time.get_ticks_msec()-start<30000:
			if not menu.overlay.visible or menu.overlay.progress<last:
				quit(1)
				return
			observed = true
			last = menu.overlay.progress
			await process_frame
		if not observed or last!=1. or menu.overlay.visible or not current_scene or current_scene.scene_file_path!=step[1]:
			push_error("Transition failed %s at %s" % [step[1],last])
			quit(1)
			return
		print("Loaded ",step[1]," in ",Time.get_ticks_msec()-start," ms")
		await process_frame
	quit()
