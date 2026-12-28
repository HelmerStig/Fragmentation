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

	# 1. Start opens 3-panel pause menu, freezes physics, populates both P1 (KKK) and P2 (Slave) guides.
	var start = InputEventJoypadButton.new()
	start.pressed = true
	start.button_index = JOY_BUTTON_START
	stage._unhandled_input(start)
	assert(pm.open and pm.visible and not view.is_physics_processing())
	assert(pm.guides.size() == 2 and pm.guides[0].name == "KKK" and pm.guides[1].name == "Slave")
	assert(pm.guides[0].portrait != null and pm.guides[1].portrait != null)
	assert(not pm.show_combos)

	# 2. Left/Right toggles side panels between Special/Super and Combo & Sistema.
	var right = InputEventJoypadButton.new()
	right.pressed = true
	right.button_index = JOY_BUTTON_DPAD_RIGHT
	stage._unhandled_input(right)
	assert(pm.show_combos)
	stage._unhandled_input(right)
	assert(not pm.show_combos)

	# 3. Up/Down navigates center options; A toggles Training <-> Match mode.
	var down = InputEventJoypadButton.new()
	down.pressed = true
	down.button_index = JOY_BUTTON_DPAD_DOWN
	stage._unhandled_input(down)
	stage._unhandled_input(down)
	assert(pm.selected_idx == 2)
	var btn_a = InputEventJoypadButton.new()
	btn_a.pressed = true
	btn_a.button_index = JOY_BUTTON_A
	stage._unhandled_input(btn_a)
	assert(view.sim.match_rules)

	# 4. B closes pause menu and resumes physics.
	var btn_b = InputEventJoypadButton.new()
	btn_b.pressed = true
	btn_b.button_index = JOY_BUTTON_B
	stage._unhandled_input(btn_b)
	assert(not pm.open and not pm.visible and view.is_physics_processing())

	stage.free()
	print("OK 3-panel pause menu, P1/P2 move & combo guides, gamepad navigation")
	quit()
