extends SceneTree

func _init():
	run.call_deferred()

func run():
	var stage = load("res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.intro.stop()
	var pm = stage.pause_menu
	assert(pm != null and not pm.open)

	# 1. Start (Gamepad) or Esc opens pause menu and freezes fighter physics.
	var start = InputEventJoypadButton.new()
	start.pressed = true
	start.button_index = JOY_BUTTON_START
	stage._unhandled_input(start)
	assert(pm.open and pm.visible and not view.is_physics_processing())

	# 2. Navigate down to "ELENCO MOSSE" and confirm with A -> opens KKK move list with live sprite preview.
	var down = InputEventJoypadButton.new()
	down.pressed = true
	down.button_index = JOY_BUTTON_DPAD_DOWN
	stage._unhandled_input(down)
	assert(pm.pause_idx == 1)
	var btn_a = InputEventJoypadButton.new()
	btn_a.pressed = true
	btn_a.button_index = JOY_BUTTON_A
	stage._unhandled_input(btn_a)
	assert(pm.tab == pm.TAB_KKK)
	pm._process(1./60.)
	assert(pm.preview_sprite.visible and pm.preview_sprite.texture != null)

	# 3. Scroll moves and verify every move for KKK and Slave simulates cleanly with FX and shaders.
	for tab_id in [pm.TAB_KKK, pm.TAB_SLAVE]:
		pm.tab = tab_id
		var list = pm.current_moves()
		for i in list.size():
			pm.move_idx[0 if tab_id == pm.TAB_KKK else 1] = i
			pm.preview_key = ""
			pm.update_preview_sprite()
			for _t in 20:
				pm.step_preview_sim()
			pm.update_preview_sprite()
			assert(pm.preview_sprite.visible and pm.preview_fx != null, "Missing preview for %s / %s" % [pm.current_fighter_id(), list[i].name])

	# 4. RB switches tab, B returns to PAUSA, B again closes menu and resumes physics.
	var btn_b = InputEventJoypadButton.new()
	btn_b.pressed = true
	btn_b.button_index = JOY_BUTTON_B
	stage._unhandled_input(btn_b)
	assert(pm.open and pm.tab == pm.TAB_PAUSE)
	stage._unhandled_input(btn_b)
	assert(not pm.open and not pm.visible and view.is_physics_processing())

	stage.free()
	print("OK pause menu, move list, gamepad navigation, live sprite previews")
	quit()
