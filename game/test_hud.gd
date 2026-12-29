extends SceneTree
const Commands=preload("res://command_fixture.gd")

const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var stage = load("res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	view.intro.stop()
	var sim = view.sim
	var hud = view.hud

	# 1. Default Training mode: HUD visible under prepared, countdown 99..00 loops at 00, meter full (300).
	assert(hud.visible and not sim.match_rules)
	assert(is_equal_approx(sim.fighters[0].meter, 300.0))
	view._process(1./60.)
	assert(hud.timer_label.text == "99" and hud.mode_label.text == "TRAINING")
	sim.round_ticks = 1
	sim.step(0, 0)
	assert(sim.round_ticks == Fight.ROUND_SECONDS * 60, "Training timer should loop back to 99 at 00")

	# 2. F1 toggles HUD visibility.
	var key = InputEventKey.new()
	key.pressed = true
	key.keycode = KEY_F1
	stage._unhandled_input(key)
	assert(not view.hud_enabled and not hud.visible)
	stage._unhandled_input(key)
	assert(view.hud_enabled and hud.visible)

	# 3. F2 switches to Match mode: timer counts down from 99, meter starts at 0, Super blocked until 100.
	key.keycode = KEY_F2
	stage._unhandled_input(key)
	assert(sim.match_rules and is_equal_approx(sim.fighters[0].meter, 0.0))
	sim.step(Commands.super_input(sim,0,Fight.SUPER_ONE), 0)
	assert(sim.charging == -1, "Super should require 100 meter in Match mode")
	var start_ticks = sim.round_ticks
	sim.fighters[0].x = 560
	sim.fighters[1].x = 708
	for t in 20:
		sim.step(Fight.HEAVY if t == 0 else 0, 0)
		view._process(1./60.)
	assert(sim.round_ticks < start_ticks, "Timer should tick down in Match mode")
	assert(sim.fighters[0].meter > 0.0, "Landing hits should build meter")
	assert(sim.fighters[1].hp < 100, "HP should not auto-regen in Match mode")

	# 4. Super spends 100 meter in Match mode; KO + PERFECT! -> KKK WINS -> auto Round 2 -> Match Win!
	for t in 30:
		sim.step(0, 0)
	sim.fighters[0].meter = 150.0
	sim.step(Commands.super_input(sim,0,Fight.SUPER_ONE), 0)
	assert(sim.charging == 0 and is_equal_approx(sim.fighters[0].meter, 50.0))
	sim.charge = 0
	sim.charging = -1
	sim.fighters[0].hp = 100
	sim.fighters[1].hp = 0
	sim.step(0, 0)
	assert(sim.round_over == "K.O." and sim.round_winner == 0 and sim.round_perfect and sim.wins[0] == 1)
	view._process(1./60.)
	assert(hud.banner_label.visible and hud.banner_label.text == "K.O." and hud.sub_banner_label.text == "PERFECT!")
	for t in 62:
		sim.step(0, 0)
	view._process(1./60.)
	assert(hud.banner_label.text == "KKK WINS" and hud.sub_banner_label.text == "PERFECT!")
	for t in 120:
		sim.step(0, 0)
	assert(sim.round_number == 1 and sim.round_over == "K.O.", "Perfect K.O. should not cut off announcer early")
	for t in 150:
		sim.step(0, 0)
	assert(sim.round_number == 2 and sim.round_over == "" and sim.fighters[1].hp == 100, "Expected auto-advance to Round 2")
	view._process(1./60.)
	assert(hud.banner_label.text == "ROUND 2")
	# Second win by KKK triggers match_winner == 0 and holds on KKK WINS!
	sim.fighters[1].hp = 0
	sim.step(0, 0)
	assert(sim.match_winner == 0 and sim.wins[0] == 2)
	for t in 65:
		sim.step(0, 0)
	view._process(1./60.)
	assert(hud.banner_label.text == "KKK WINS!" and "NUOVO MATCH" in hud.sub_banner_label.text)

	# 5. F2 switches back to Training mode cleanly.
	stage._unhandled_input(key)
	assert(not sim.match_rules and is_equal_approx(sim.fighters[0].meter, 300.0))

	# 6. Stun builds on hits, triggers Dizzy at 100, HUD shows DIZZY!, and next hit clears Dizzy.
	sim.reset()
	sim.fighters[0].x = 560
	sim.fighters[1].x = 708
	sim.fighters[1].stun_meter = 80.0
	for t in 55:
		sim.step(Fight.HEAVY if t == 0 else 0, 0)
		view._process(1./60.)
		if sim.fighters[1].action == "Dizzy": break
	assert(sim.fighters[1].action == "Dizzy", "Expected Dizzy when stun reaches 100")
	view._process(1./60.)
	assert(hud.stun_labels[1].text == "DIZZY!")
	for t in 30:
		sim.step(Fight.PUNCH if t == 0 else 0, 0)
		view._process(1./60.)
	assert(sim.fighters[1].action != "Dizzy" and sim.fighters[1].dizzy_ticks == 0)

	# 7. Preview shortcuts Ctrl+1..5 (Start, K.O., Perfect, Double K.O., Time Over) and F11 cycle.
	var ckey = InputEventKey.new()
	ckey.pressed = true
	ckey.ctrl_pressed = true
	ckey.keycode = KEY_1
	stage._unhandled_input(ckey)
	view._process(1./60.)
	assert(hud.banner_label.text == "ROUND 1")
	ckey.keycode = KEY_2
	stage._unhandled_input(ckey)
	view._process(1./60.)
	assert(sim.round_over == "K.O." and not sim.round_perfect)
	ckey.keycode = KEY_3
	stage._unhandled_input(ckey)
	view._process(1./60.)
	assert(sim.round_over == "K.O." and sim.round_perfect and hud.sub_banner_label.text == "PERFECT!")
	ckey.keycode = KEY_4
	stage._unhandled_input(ckey)
	view._process(1./60.)
	assert(sim.round_over == "DOUBLE K.O.")
	ckey.keycode = KEY_5
	stage._unhandled_input(ckey)
	view._process(1./60.)
	assert(sim.round_over == "TIME OVER")

	# 8. Live Combat HUD: Neon Combo Counter + Callout Badges (COUNTER!, ANTI-AIR!, THROW BREAK!, FRACTURE RUSH!).
	sim.match_rules = false
	sim.reset()
	hud.reset_visuals()
	sim.events = ["throw-break", "rush-KKK"]
	sim.impacts = [
		{"target": 1, "counter": true, "anti_air": false, "blocked": false},
		{"target": 0, "counter": false, "anti_air": true, "blocked": false}
	]
	hud.record_combat(sim)
	assert(hud.callouts[0].size() == 2 and hud.callouts[0][0].text == "COUNTER!")
	assert(hud.callouts[1].size() == 2 and hud.callouts[1][0].text == "ANTI-AIR!")
	sim.fighters[0].display_hits = 3
	sim.fighters[0].display_damage = 28
	sim.fighters[0].display_until = sim.tick + 50
	view._process(1./60.)
	assert(hud.combo_pop[0] > 0.8, "Expected combo pop animation on multi-hit combo")

	if "--capture-bars" in OS.get_cmdline_user_args():
		stage.shortcuts.hide()
		hud.reset_visuals()
		for i in 2:
			sim.fighters[i].hp=65
			sim.fighters[i].meter=25.
		for frame in 50: await RenderingServer.frame_post_draw
		var image=root.get_texture().get_image()
		var bars=[hud.hp_bars[0],hud.hp_bars[1],hud.super_bars[0][0],hud.super_bars[1][2]]
		var strip=Image.create(800,320,false,image.get_format())
		for i in 4:
			var pos=Vector2i(bars[i].position)-Vector2i(12,14)
			strip.blit_rect(image,Rect2i(pos,Vector2i(800,80)),Vector2i(0,80*i))
		strip.save_png("res://.godot/hud_bars.png")
	stage.free()
	print("OK neon HUD, meter, timer, stun/dizzy, match/training toggle")
	quit()
