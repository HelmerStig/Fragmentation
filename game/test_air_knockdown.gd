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

	# 1. Air Hurt + proportional knockback (light < medium < heavy) + no air block + dust + wake-up.
	var air_pushes = []
	for strength in 3:
		var btn = [Fight.PUNCH, Fight.MEDIUM, Fight.HEAVY][strength]
		sim.reset()
		view.sparks.clear()
		var a = sim.fighters[0]
		var b = sim.fighters[1]
		a.x = 560
		b.x = 710
		# Launch b into a jump and strike them in mid-air on descent while b holds back (cannot air-block).
		sim.step(0, Fight.JUMP)
		var wait_ticks = [26, 22, 18][strength]
		for t in wait_ticks:
			sim.step(0, Fight.RIGHT)
		assert(b.y > 0)
		var hit_seen = false
		var dust_seen = false
		var grounded_seen = false
		var wakeup_seen = false
		for t in 180:
			var in_a = btn if t == 0 else 0
			sim.step(in_a, 0 if hit_seen else Fight.RIGHT)
			view.sparks.advance(sim.impacts, sim.dust_events)
			view._process(0.)
			if not sim.impacts.is_empty():
				var h = sim.impacts[0]
				assert(h.target == 1 and h.air_hit and not h.blocked)
				assert(b.action == "AirHurt")
				air_pushes.append(absf(b.push))
				hit_seen = true
			if not sim.dust_events.is_empty():
				dust_seen = true
				assert(not view.sparks.dust.is_empty())
			if b.action == "Grounded":
				grounded_seen = true
			if b.action == "WakeUp":
				wakeup_seen = true
			if wakeup_seen and b.action == "Idle":
				break
		assert(hit_seen, "Expected AirHurt hit for strength " + str(strength))
		assert(dust_seen, "Expected ground dust on AirHurt landing")
		assert(grounded_seen and wakeup_seen and b.action == "Idle", "Expected Grounded -> WakeUp -> Idle")
	assert(air_pushes[0] < air_pushes[1] and air_pushes[1] < air_pushes[2], "Expected proportional knockback: " + str(air_pushes))

	# 2. Anti-air CrouchingHeavyPunch beats a jumping opponent cleanly with stronger launch and hitstop.
	sim.reset()
	view.sparks.clear()
	var a = sim.fighters[0]
	var b = sim.fighters[1]
	a.x = 570
	b.x = 700
	sim.step(0, Fight.JUMP)
	for t in 8:
		sim.step(Fight.DOWN, 0)
	assert(b.y > 0)
	var aa_hit = null
	for t in 40:
		var in_a = Fight.DOWN | Fight.HEAVY if t == 0 else Fight.DOWN
		var in_b = Fight.PUNCH if t == 2 else 0
		sim.step(in_a, in_b)
		view.sparks.advance(sim.impacts, sim.dust_events)
		view._process(0.)
		if not sim.impacts.is_empty():
			for h in sim.impacts:
				assert(h.target == 1, "Anti-air CrouchingHeavyPunch should beat jumping normal")
				aa_hit = h
			break
	assert(aa_hit != null and aa_hit.anti_air and aa_hit.air_hit)
	assert(b.action == "AirHurt" and sim.freeze >= 10)
	assert(absf(b.push) > air_pushes[2], "Anti-air knockback should exceed standard heavy air hit")

	# 3. Counter-hit Heavy attack on grounded attacking opponent triggers HeavyKnockback -> dust -> Grounded -> WakeUp.
	sim.reset()
	view.sparks.clear()
	a = sim.fighters[0]
	b = sim.fighters[1]
	a.x = 560
	b.x = 710
	sim.step(Fight.HEAVY, 0)
	var hk_seen = false
	var hk_dust = false
	var hk_wake = false
	for t in 180:
		var in_b = Fight.HEAVY if t == 2 else 0
		sim.step(0, in_b)
		view.sparks.advance(sim.impacts, sim.dust_events)
		view._process(0.)
		if not sim.impacts.is_empty() and sim.impacts[0].target == 1:
			assert(sim.impacts[0].counter and b.action == "HeavyKnockback")
			hk_seen = true
		if not sim.dust_events.is_empty():
			hk_dust = true
		if b.action == "WakeUp":
			hk_wake = true
		if hk_wake and b.action == "Idle":
			break
	assert(hk_seen and hk_dust and hk_wake and b.action == "Idle")

	# 4. SweepKnockdown emits ground impact dust and transitions through WakeUp.
	sim.reset()
	view.sparks.clear()
	a = sim.fighters[0]
	b = sim.fighters[1]
	a.x = 560
	b.x = 710
	var sw_dust = false
	var sw_wake = false
	for t in 180:
		var in_a = Fight.DOWN | Fight.HEAVY_KICK if t == 0 else 0
		sim.step(in_a, 0)
		view.sparks.advance(sim.impacts, sim.dust_events)
		view._process(0.)
		if not sim.dust_events.is_empty():
			sw_dust = true
		if b.action == "WakeUp":
			sw_wake = true
		if sw_wake and b.action == "Idle":
			break
	assert(sw_dust and sw_wake and b.action == "Idle")

	# 5. Shortcuts F8 (anti-air demo), F9 (heavy knockback demo), F10 (CPU auto-jump).
	var key = InputEventKey.new()
	key.pressed = true
	for side in 2:
		key.keycode = KEY_F8
		stage._unhandled_input(key)
		var hits = 0
		var landings = 0
		var target = sim.fighters[1-side]
		var woke = false
		for t in 180:
			view._physics_process(1./60.)
			for hit in sim.impacts:
				assert(hit.target==1-side and hit.anti_air and target.action=="AirHurt")
				hits += 1
			landings += sim.dust_events.size()
			if target.action=="WakeUp": woke = true
			if woke and target.action=="Idle": break
		assert(hits==1 and landings==1 and woke and target.action=="Idle",target.id)
		key.keycode = KEY_F4
		stage._unhandled_input(key)

	key.keycode = KEY_F9
	stage._unhandled_input(key)
	var f9_kb = false
	for t in 80:
		view._physics_process(1./60.)
		if sim.fighters[1].action == "HeavyKnockback": f9_kb = true
	assert(f9_kb, "F9 demo should trigger HeavyKnockback")

	key.keycode = KEY_F10
	stage._unhandled_input(key)
	assert(view.cpu_jump)
	sim.reset()
	view._physics_process(1./60.)
	assert(sim.fighters[1].action == "Jump")
	stage._unhandled_input(key)
	assert(not view.cpu_jump)

	stage.free()
	print("OK air hurt, knockback, knockdown dust, wake-up, anti-air")
	quit()
