extends Node2D

const BAR_SHADER = preload("res://cotton/neon_bar.gdshader")

var sim
var font: SystemFont
var hp_bars = []
var super_bars = []
var name_labels = []
var lv_labels = []
var timer_label = Label.new()
var mode_label = Label.new()
var banner_label = Label.new()

var hp_trail = [100., 100.]
var hp_hold = [0, 0]
var hp_prev = [100, 100]
var hp_flash = [0., 0.]
var hp_shake = [0., 0.]
var super_flash = [0., 0.]
var super_prev_lv = [3, 3]
var banner_text = ""
var banner_age = 999.
var banner_color = Color("00f5ff")
var hud_size = Vector2(1280, 720)
var hud_unit = 1.0
var time_s = 0.0

func _ready():
	z_index = 5
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Bahnschrift", "Impact", "Segoe UI"])
	font.font_weight = 800
	font.oversampling = 2.0

	var hp_palettes = [
		[Color("00aaff"), Color("38ffd0"), Color("fff0a8"), Color("48f5ff")],
		[Color("ff8c1a"), Color("ff2e7a"), Color("fff0a8"), Color("ff7ad9")]
	]
	var sp_palettes = [
		[Color("7a2bff"), Color("00f5ff"), Color("ffffff"), Color("55f2ff")],
		[Color("c41cff"), Color("ffcf4d"), Color("ffffff"), Color("ff78f0")]
	]
	for i in 2:
		var hp = ColorRect.new()
		hp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hp.color = Color.WHITE
		var hmat = ShaderMaterial.new()
		hmat.shader = BAR_SHADER
		hmat.set_shader_parameter("segments", 1.0)
		hmat.set_shader_parameter("mirror", i == 0)
		hmat.set_shader_parameter("col_low", hp_palettes[i][0])
		hmat.set_shader_parameter("col_high", hp_palettes[i][1])
		hmat.set_shader_parameter("col_trail", hp_palettes[i][2])
		hmat.set_shader_parameter("col_frame", hp_palettes[i][3])
		hp.material = hmat
		add_child(hp)
		hp_bars.append(hp)

		var sp = ColorRect.new()
		sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sp.color = Color.WHITE
		var smat = ShaderMaterial.new()
		smat.shader = BAR_SHADER
		smat.set_shader_parameter("segments", 3.0)
		smat.set_shader_parameter("mirror", i == 1)
		smat.set_shader_parameter("col_low", sp_palettes[i][0])
		smat.set_shader_parameter("col_high", sp_palettes[i][1])
		smat.set_shader_parameter("col_trail", sp_palettes[i][2])
		smat.set_shader_parameter("col_frame", sp_palettes[i][3])
		sp.material = smat
		add_child(sp)
		super_bars.append(sp)

		var nl = make_label(HORIZONTAL_ALIGNMENT_LEFT if i == 0 else HORIZONTAL_ALIGNMENT_RIGHT, hp_palettes[i][3])
		add_child(nl)
		name_labels.append(nl)

		var ll = make_label(HORIZONTAL_ALIGNMENT_LEFT if i == 0 else HORIZONTAL_ALIGNMENT_RIGHT, sp_palettes[i][3])
		add_child(ll)
		lv_labels.append(ll)

	timer_label = make_label(HORIZONTAL_ALIGNMENT_CENTER, Color("e8fcff"))
	add_child(timer_label)
	mode_label = make_label(HORIZONTAL_ALIGNMENT_CENTER, Color("7ce8ff"))
	add_child(mode_label)
	banner_label = make_label(HORIZONTAL_ALIGNMENT_CENTER, Color("ffffff"))
	banner_label.visible = false
	add_child(banner_label)

func make_label(align, col: Color) -> Label:
	var l = Label.new()
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_override("font", font)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color("070914"))
	l.add_theme_constant_override("outline_size", 6)
	return l

func show_banner(text: String, col: Color = Color("00f5ff")):
	banner_text = text
	banner_color = col
	banner_age = 0.0

func reset_visuals():
	for i in 2:
		var hp_val = float(sim.fighters[i].hp) if sim else 100.0
		hp_trail[i] = hp_val
		hp_prev[i] = int(hp_val)
		hp_hold[i] = 0
		hp_flash[i] = 0.0
		hp_shake[i] = 0.0
		super_flash[i] = 0.0
		super_prev_lv[i] = int(sim.fighters[i].meter / 100.0) if sim else 3
	if sim and sim.match_rules:
		show_banner("ROUND %d" % sim.round_number, Color("38f5ff"))
	else:
		banner_age = 999.0

func update_hud(delta: float, screen_size: Vector2, unit: float):
	if sim == null: return
	time_s += delta
	hud_size = screen_size
	hud_unit = unit

	# Banner progression (ROUND X -> FIGHT!, or K.O. / TIME OVER)
	if sim.match_rules and sim.round_over != "" and banner_text != sim.round_over:
		show_banner(sim.round_over, Color("ff325a") if "K.O." in sim.round_over else Color("ffbe42"))
	if banner_age < 900.0:
		banner_age += delta
		if banner_text.begins_with("ROUND") and banner_age >= 0.85:
			show_banner("FIGHT!", Color("ffea5c"))

	var pad_x = 42.0 * unit
	var top_y = 24.0 * unit
	var timer_w = 104.0 * unit
	var bar_h = 26.0 * unit
	var bar_w = maxf(120.0, (screen_size.x - pad_x * 2.0 - timer_w - 24.0 * unit) * 0.5)
	var cx = screen_size.x * 0.5

	# Timer
	var secs = ceili(sim.round_ticks / 60.0) if sim.match_rules else 99
	var low_time = sim.match_rules and secs <= 10
	timer_label.text = ("%02d" % secs) if sim.match_rules else "∞"
	timer_label.add_theme_font_size_override("font_size", roundi(42.0 * unit))
	timer_label.add_theme_color_override("font_color", Color("ff3b5c") if low_time else Color("ecfcff"))
	timer_label.size = Vector2(timer_w, 46.0 * unit)
	timer_label.position = Vector2(cx - timer_w * 0.5, top_y - 4.0 * unit)

	mode_label.text = ("ROUND %d" % sim.round_number) if sim.match_rules else "TRAINING"
	mode_label.add_theme_font_size_override("font_size", roundi(12.0 * unit))
	mode_label.add_theme_color_override("font_color", Color("ff6b9d") if low_time else Color("66e8ff"))
	mode_label.size = Vector2(timer_w, 18.0 * unit)
	mode_label.position = Vector2(cx - timer_w * 0.5, top_y + 40.0 * unit)

	# Bottom Super bars (keep clear of the 52px bottom help bar)
	var sp_y = screen_size.y - 90.0 * unit
	var sp_h = 18.0 * unit
	var sp_w = 310.0 * unit

	for i in 2:
		var f = sim.fighters[i]
		if f.hp < hp_prev[i]:
			hp_hold[i] = 16
			hp_flash[i] = 1.0
			hp_shake[i] = 1.0
		elif f.hp > hp_prev[i]:
			hp_trail[i] = float(f.hp)
		hp_prev[i] = f.hp
		if hp_hold[i] > 0:
			hp_hold[i] -= 1
		else:
			hp_trail[i] = move_toward(hp_trail[i], float(f.hp), delta * 68.0)
		hp_flash[i] = move_toward(hp_flash[i], 0.0, delta * 5.5)
		hp_shake[i] = move_toward(hp_shake[i], 0.0, delta * 6.0)

		var shake_off = Vector2(sin(time_s * 95.0 + i) * 5.0, cos(time_s * 120.0) * 3.0) * hp_shake[i] * unit
		var bx = (pad_x if i == 0 else (cx + timer_w * 0.5 + 12.0 * unit))
		var hp_rect = hp_bars[i]
		hp_rect.size = Vector2(bar_w, bar_h)
		hp_rect.position = Vector2(bx, top_y + 8.0 * unit) + shake_off
		var hmat = hp_rect.material
		hmat.set_shader_parameter("fill", clampf(f.hp / 100.0, 0.0, 1.0))
		hmat.set_shader_parameter("trail", clampf(hp_trail[i] / 100.0, 0.0, 1.0))
		hmat.set_shader_parameter("time_s", time_s)
		hmat.set_shader_parameter("danger", 1.0 if f.hp <= 25 and f.hp > 0 else 0.0)
		hmat.set_shader_parameter("flash", hp_flash[i])
		hmat.set_shader_parameter("ready_glow", 0.0)

		var nl = name_labels[i]
		nl.text = f.id.to_upper()
		nl.add_theme_font_size_override("font_size", roundi(17.0 * unit))
		nl.size = Vector2(180.0 * unit, 22.0 * unit)
		nl.position = Vector2(bx if i == 0 else (bx + bar_w - 180.0 * unit), top_y - 16.0 * unit)

		# Super meter (0..300)
		var lv = int(f.meter / 100.0)
		if lv > super_prev_lv[i]:
			super_flash[i] = 1.0
		super_prev_lv[i] = lv
		super_flash[i] = move_toward(super_flash[i], 0.0, delta * 4.0)

		var sx = pad_x if i == 0 else (screen_size.x - pad_x - sp_w)
		var sp_rect = super_bars[i]
		sp_rect.size = Vector2(sp_w, sp_h)
		sp_rect.position = Vector2(sx, sp_y)
		var smat = sp_rect.material
		smat.set_shader_parameter("fill", clampf(f.meter / sim.MAX_METER, 0.0, 1.0))
		smat.set_shader_parameter("trail", clampf(f.meter / sim.MAX_METER, 0.0, 1.0))
		smat.set_shader_parameter("time_s", time_s)
		smat.set_shader_parameter("danger", 0.0)
		smat.set_shader_parameter("flash", super_flash[i])
		smat.set_shader_parameter("ready_glow", 1.0 if lv >= 1 else 0.0)

		var ll = lv_labels[i]
		ll.text = "MAX · LV3" if lv >= 3 else ("SUPER · LV%d" % lv if lv > 0 else "SUPER")
		ll.add_theme_font_size_override("font_size", roundi(14.0 * unit))
		ll.size = Vector2(160.0 * unit, 20.0 * unit)
		ll.position = Vector2(sx if i == 0 else (sx + sp_w - 160.0 * unit), sp_y - 20.0 * unit)

	# Center 2.5D Neon Banner
	var banner_dur = 1.8 if (sim.match_rules and sim.round_over != "") else 0.85
	var show_b = banner_age < banner_dur or (sim.match_rules and sim.round_over != "")
	banner_label.visible = show_b
	if show_b:
		var p = clampf(banner_age / 0.16, 0.0, 1.0)
		var fade = 1.0 if (sim.match_rules and sim.round_over != "") else (1.0 - smoothstep(0.62, 0.85, banner_age))
		var sc = lerpf(1.75, 1.0, 1.0 - pow(1.0 - p, 3.0))
		banner_label.text = banner_text
		banner_label.add_theme_font_size_override("font_size", roundi(68.0 * unit))
		banner_label.add_theme_color_override("font_color", banner_color)
		banner_label.modulate.a = fade
		banner_label.size = Vector2(screen_size.x, 90.0 * unit)
		banner_label.pivot_offset = banner_label.size * 0.5
		banner_label.scale = Vector2(sc, sc)
		banner_label.position = Vector2(0, screen_size.y * 0.36 - 45.0 * unit)

	queue_redraw()

func _draw():
	if sim == null: return
	var unit = hud_unit
	var cx = hud_size.x * 0.5
	var top_y = 24.0 * unit
	var tw = 104.0 * unit
	var secs = ceili(sim.round_ticks / 60.0) if sim.match_rules else 99
	var low_time = sim.match_rules and secs <= 10
	var pulse = 0.78 + 0.22 * sin(time_s * (14.0 if low_time else 4.5))
	var frame_col = Color(1.0, 0.24, 0.38, pulse) if low_time else Color(0.28, 0.92, 1.0, pulse)

	# Chamfered dark-glass neon timer pod
	var pod = PackedVector2Array([
		Vector2(cx - tw * 0.44, top_y - 6.0 * unit),
		Vector2(cx + tw * 0.44, top_y - 6.0 * unit),
		Vector2(cx + tw * 0.52, top_y + 18.0 * unit),
		Vector2(cx + tw * 0.40, top_y + 58.0 * unit),
		Vector2(cx - tw * 0.40, top_y + 58.0 * unit),
		Vector2(cx - tw * 0.52, top_y + 18.0 * unit)
	])
	draw_colored_polygon(pod, Color(0.03, 0.04, 0.10, 0.86))
	var outline = pod.duplicate()
	outline.append(pod[0])
	draw_polyline(outline, Color(frame_col.r, frame_col.g, frame_col.b, 0.28), 7.0 * unit, true)
	draw_polyline(outline, frame_col, 2.2 * unit, true)

	# Round win neon diamonds under each HP bar
	var pad_x = 42.0 * unit
	for i in 2:
		var base_x = (cx - tw * 0.5 - 24.0 * unit) if i == 0 else (cx + tw * 0.5 + 24.0 * unit)
		var dir = -1.0 if i == 0 else 1.0
		var col = Color("38f5ff") if i == 0 else Color("ff62b8")
		for r in 2:
			var dp = Vector2(base_x + dir * (r * 22.0 * unit), top_y + 46.0 * unit)
			var s = 6.5 * unit
			var dia = PackedVector2Array([dp + Vector2(0, -s), dp + Vector2(s, 0), dp + Vector2(0, s), dp + Vector2(-s, 0)])
			var won = sim.wins[i] > r
			draw_colored_polygon(dia, col if won else Color(0.06, 0.08, 0.16, 0.8))
			var d_out = dia.duplicate()
			d_out.append(dia[0])
			draw_polyline(d_out, col if won else Color(col.r, col.g, col.b, 0.45), 1.8 * unit, true)

	# Neon horizontal laser bars behind active center banner
	if banner_label.visible:
		var a = banner_label.modulate.a
		var by = hud_size.y * 0.36
		draw_rect(Rect2(0, by - 36.0 * unit, hud_size.x, 72.0 * unit), Color(0.02, 0.03, 0.08, 0.68 * a))
		draw_line(Vector2(0, by - 36.0 * unit), Vector2(hud_size.x, by - 36.0 * unit), Color(banner_color.r, banner_color.g, banner_color.b, 0.9 * a), 2.5 * unit, true)
		draw_line(Vector2(0, by + 36.0 * unit), Vector2(hud_size.x, by + 36.0 * unit), Color(banner_color.r, banner_color.g, banner_color.b, 0.9 * a), 2.5 * unit, true)
