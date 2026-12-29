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
	# Verify pause menu lives inside `prepared` (before `air` / CRT pass) so CRT renders over it!
	assert(pm.get_parent() == stage.prepared, "Pause menu must be inside prepared SubViewport for CRT")
	assert(pm.get_index() < stage.air.get_index(), "Pause menu must sit before air/CRT pass")

	# 1. Start opens 3-panel pause menu, freezes physics, populates both P1 (KKK) and P2 (Slave) guides.
	var start = InputEventJoypadButton.new()
	start.pressed = true
	start.button_index = JOY_BUTTON_START
	stage._unhandled_input(start)
	assert(pm.open and pm.visible and not view.is_physics_processing())
	assert(pm.guides.size() == 2 and pm.guides[0].name == "KKK" and pm.guides[1].name == "Slave")

	# 2. Navigate to ANTEPRIMA MOSSE (index 1) and press A -> live VFX/shader move preview in center!
	var down = InputEventJoypadButton.new()
	down.pressed = true
	down.button_index = JOY_BUTTON_DPAD_DOWN
	stage._unhandled_input(down)
	assert(pm.selected_idx == 1)
	var btn_a = InputEventJoypadButton.new()
	btn_a.pressed = true
	btn_a.button_index = JOY_BUTTON_A
	stage._unhandled_input(btn_a)
	assert(pm.preview_mode)
	pm._process(1./60.)
	assert(pm.preview_clip.visible and pm.preview_fx != null and pm.preview_sprites.size() == 2)

	# 3. Step through moves on both P1 (KKK) and P2 (Slave) and assert EVERY move actually executes (never stays Idle!).
	for side in 2:
		pm.preview_side = side
		for combo_page in [false, true]:
			pm.show_combos = combo_page
			var list = pm._guide_flat_items(side)
			for idx in list.size():
				pm.preview_row = idx
				pm.preview_key = ""
				pm.update_preview_visuals()
				var saw_action := false
				var saw_target := false
				var max_hits := 0
				var want_clip: String = list[idx].get("clip", "")
				var want_super := ""
				if want_clip == "Combo_KKK_LV1": want_super = "Inferno"
				elif want_clip == "Combo_KKK_LV2": want_super = "JudgmentDay"
				elif want_clip == "Combo_KKK_LV3": want_super = "BurningCross"
				elif want_clip == "Combo_Slave_LV1": want_super = "IronBarrage"
				elif want_clip == "Combo_Slave_LV2": want_super = "Tempest"
				elif want_clip == "Combo_Slave_LV3": want_super = "Unchained"
				var steps := 140 if (want_clip in ["PhantomKick", "BurningCross", "Unchained"] or want_clip.begins_with("Combo_")) else 36
				for _t in steps:
					pm.step_preview_sim()
					var atk = pm.preview_sim.fighters[side]
					if atk.action != "Idle" or atk.throw_tick >= 0 or pm.preview_sim.throws.owner == side:
						saw_action = true
					if atk.hits > max_hits:
						max_hits = atk.hits
					if atk.action == want_clip or (want_super != "" and atk.action == want_super):
						saw_target = true
				pm.update_preview_visuals()
				assert(saw_action, "Preview stayed Idle for side %d / %s" % [side, list[idx].name])
				if want_clip.begins_with("Combo_"):
					assert(max_hits >= 2, "Combo %s landed only %d hits!" % [want_clip, max_hits])
				if want_clip in ["PhantomKick", "BurningCross", "Unchained"] or want_super != "":
					assert(saw_target, "Expected move/super %s (%s) to actually execute!" % [want_clip, want_super])
				if want_clip in ["BurningCross", "Unchained", "Combo_KKK_LV3", "Combo_Slave_LV3"]:
					assert(pm.preview_cinema != null and pm.preview_cinema.visible, "Expected LV3 cinema active for %s" % want_clip)
				assert(pm.preview_clip.visible)

	# 4. B exits preview back to Pause options; B again closes pause menu and resumes physics.
	var btn_b = InputEventJoypadButton.new()
	btn_b.pressed = true
	btn_b.button_index = JOY_BUTTON_B
	stage._unhandled_input(btn_b)
	assert(pm.open and not pm.preview_mode and not pm.preview_clip.visible)
	stage._unhandled_input(btn_b)
	assert(not pm.open and not pm.visible and view.is_physics_processing())

	stage.free()
	print("OK pause menu under CRT, 3-panel guides, live VFX/shader move previews")
	quit()
