extends SceneTree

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
	sim.step(Fight.SUPER_ONE, 0)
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

	# 4. Super spends 100 meter in Match mode; KO ends round cleanly.
	for t in 30:
		sim.step(0, 0)
	sim.fighters[0].meter = 150.0
	sim.step(Fight.SUPER_ONE, 0)
	assert(sim.charging == 0 and is_equal_approx(sim.fighters[0].meter, 50.0))
	sim.charge = 0
	sim.charging = -1
	sim.fighters[1].hp = 0
	sim.step(0, 0)
	assert(sim.round_over == "K.O." and sim.round_winner == 0 and sim.wins[0] == 1)
	view._process(1./60.)
	assert(hud.banner_label.visible and hud.banner_label.text == "K.O.")

	# 5. F2 switches back to Training mode cleanly.
	stage._unhandled_input(key)
	assert(not sim.match_rules and is_equal_approx(sim.fighters[0].meter, 300.0))

	stage.free()
	print("OK neon HUD, meter, timer, match/training toggle")
	quit()
