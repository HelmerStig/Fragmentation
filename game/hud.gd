extends Node2D
const ResultTitle = preload("res://result_title.gd")
# Large captions already render at up to 204 px. Avoid doubling each outline atlas.
var result_font = ResultTitle.make_font(1.)

const BAR_SHADER = preload("res://cotton/neon_bar.gdshader")
const SHADOW_SHADER = preload("res://cotton/hud_shadow.gdshader")
const PORTRAIT_SHADER = preload("res://cotton/hud_portrait.gdshader")
const PORTRAITS = {
	"KKK": preload("res://generated/portrait-kkk.png"),
	"Slave": preload("res://generated/portrait-slave.png"),
	"Nazy": preload("res://generated/portrait-nazy.png")
}
const ANNOUNCER_CLIPS = {
	"ROUND 1": "res://generated/announcer-round-1.wav",
	"ROUND 2": "res://generated/announcer-round-2.wav",
	"FINAL ROUND": "res://generated/announcer-final-round.wav",
	"FIGHT!": "res://generated/announcer-fight.wav",
	"K.O.": "res://generated/announcer-ko.wav",
	"PERFECT!": "res://generated/announcer-perfect.wav",
	"DOUBLE K.O.": "res://generated/announcer-double-ko.wav",
	"TIME OVER": "res://generated/announcer-time-over.wav",
	"KKK WINS": "res://generated/announcer-kkk-wins.wav",
	"KKK WINS!": "res://generated/announcer-kkk-wins.wav",
	"SLAVE WINS": "res://generated/announcer-slave-wins.wav",
	"SLAVE WINS!": "res://generated/announcer-slave-wins.wav",
	"DRAW GAME": "res://generated/announcer-draw-game.wav"
}

var sim
var font: SystemFont
var announcer_player: AudioStreamPlayer
var title_hit = AudioStreamPlayer.new()
var title_hit_pending = false
const ROUND_HIT = preload("res://generated/block-low.wav")
const FIGHT_HIT = preload("res://generated/kick-heavy.wav")
const RESULT_HIT = preload("res://generated/punch-heavy.wav")
var announcer_streams = {}
var announcer_queue: Array[String] = []
var announcer_gap = 0.0
var portrait_rects = []
var portrait_shadows = []
var hp_bars = []
var hp_shadows = []
var stun_bars = []
var stun_shadows = []
var super_bars = []
var super_shadows = []
var timer_shadow = ColorRect.new()
var name_labels = []
var stun_labels = []
var lv_labels = []
var timer_label = Label.new()
var mode_label = Label.new()
var banner_label = Label.new()
var sub_banner_label = Label.new()

var hp_trail = [100., 100.]
var hp_hold = [0, 0]
var hp_prev = [100, 100]
var hp_flash = [0., 0.]
var hp_shake = [0., 0.]
var super_flash = [0., 0.]
var super_prev_lv = [3, 3]
var combo_prev_hits = [0, 0]
var combo_pop = [0.0, 0.0]
var callouts = [[], []]
var banner_text = ""
var sub_banner_text = ""
var banner_age = 999.
var banner_color = Color("ffdd44")
var last_round_number = 1
var last_round_phase = 0
var hud_size = Vector2(1280, 720)
var hud_unit = 1.0
var time_s = 0.0

func _ready():
	z_index = 5
	announcer_player = AudioStreamPlayer.new()
	announcer_player.volume_db = 2.0
	add_child(announcer_player)
	add_child(title_hit)
	for key in ANNOUNCER_CLIPS:
		var p = ANNOUNCER_CLIPS[key]
		if ResourceLoader.exists(p):
			announcer_streams[key] = load(p)
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Bahnschrift", "Impact", "Segoe UI"])
	font.font_weight = 800
	font.oversampling = 2.0

	var hp_palettes = [
		[Color("009922"), Color("22ff44"), Color("ffe600"), Color("33ff55")],
		[Color("990011"), Color("ff1e2d"), Color("ffe600"), Color("ff2e3b")]
	]
	var sp_palettes = [
		[Color("007722"), Color("66ff33"), Color("ffffff"), Color("33ff55")],
		[Color("880011"), Color("ff3b1f"), Color("ffffff"), Color("ff2e3b")]
	]
	for i in 2:
		var psh = make_shadow(-1.0 if i == 0 else 1.0, 0.22, 0.82)
		add_child(psh)
		portrait_shadows.append(psh)

		var pr = TextureRect.new()
		pr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		pr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var pmat = ShaderMaterial.new()
		pmat.shader = PORTRAIT_SHADER
		pmat.set_shader_parameter("mirror", i == 1)
		pmat.set_shader_parameter("col_frame", hp_palettes[i][3])
		pmat.set_shader_parameter("col_bg", hp_palettes[i][0])
		pr.material = pmat
		add_child(pr)
		portrait_rects.append(pr)

		var hsh = make_shadow(-1.0 if i == 0 else 1.0, 0.18, 0.80)
		add_child(hsh)
		hp_shadows.append(hsh)

		var hp = ColorRect.new()
		hp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hp.color = Color.WHITE
		var hmat = ShaderMaterial.new()
		hmat.shader = BAR_SHADER
		hmat.set_shader_parameter("border_w", 0.008)
		hmat.set_shader_parameter("slant_amt", 0.035)
		hmat.set_shader_parameter("mirror", i == 0)
		hmat.set_shader_parameter("col_low", hp_palettes[i][0])
		hmat.set_shader_parameter("col_high", hp_palettes[i][1])
		hmat.set_shader_parameter("col_trail", hp_palettes[i][2])
		hmat.set_shader_parameter("col_frame", hp_palettes[i][3])
		hp.material = hmat
		add_child(hp)
		hp_bars.append(hp)

		var stsh = make_shadow(-1.0 if i == 0 else 1.0, 0.20, 0.78)
		add_child(stsh)
		stun_shadows.append(stsh)

		var st = ColorRect.new()
		st.mouse_filter = Control.MOUSE_FILTER_IGNORE
		st.color = Color.WHITE
		var stmat = ShaderMaterial.new()
		stmat.shader = BAR_SHADER
		stmat.set_shader_parameter("border_w", 0.010)
		stmat.set_shader_parameter("slant_amt", 0.035)
		stmat.set_shader_parameter("mirror", i == 1)
		stmat.set_shader_parameter("col_low", Color("ff7700"))
		stmat.set_shader_parameter("col_high", Color("ffee22"))
		stmat.set_shader_parameter("col_trail", Color("ffffff"))
		stmat.set_shader_parameter("col_frame", Color("ffdd33"))
		st.material = stmat
		add_child(st)
		stun_bars.append(st)

		var seg_bars = []
		var seg_shadows = []
		for seg in 3:
			var ssh = make_shadow(-1.0 if i == 1 else 1.0, 0.22, 0.80)
			add_child(ssh)
			seg_shadows.append(ssh)

			var sp = ColorRect.new()
			sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
			sp.color = Color.WHITE
			var smat = ShaderMaterial.new()
			smat.shader = BAR_SHADER
			smat.set_shader_parameter("border_w", 0.028)
			smat.set_shader_parameter("slant_amt", 0.095)
			smat.set_shader_parameter("mirror", i == 1)
			smat.set_shader_parameter("col_low", sp_palettes[i][0])
			smat.set_shader_parameter("col_high", sp_palettes[i][1])
			smat.set_shader_parameter("col_trail", sp_palettes[i][2])
			smat.set_shader_parameter("col_frame", sp_palettes[i][3])
			sp.material = smat
			add_child(sp)
			seg_bars.append(sp)
		super_shadows.append(seg_shadows)
		super_bars.append(seg_bars)

		var nl = make_label(HORIZONTAL_ALIGNMENT_LEFT if i == 0 else HORIZONTAL_ALIGNMENT_RIGHT)
		add_child(nl)
		name_labels.append(nl)

		var stl = make_label(HORIZONTAL_ALIGNMENT_LEFT if i == 0 else HORIZONTAL_ALIGNMENT_RIGHT)
		add_child(stl)
		stun_labels.append(stl)

		var ll = make_label(HORIZONTAL_ALIGNMENT_LEFT if i == 0 else HORIZONTAL_ALIGNMENT_RIGHT)
		add_child(ll)
		lv_labels.append(ll)

	timer_shadow = make_shadow(0.0, 0.22, 0.82)
	timer_shadow.z_index = -1
	add_child(timer_shadow)
	timer_label = make_label(HORIZONTAL_ALIGNMENT_CENTER)
	add_child(timer_label)
	mode_label = make_label(HORIZONTAL_ALIGNMENT_CENTER)
	add_child(mode_label)
	banner_label = make_label(HORIZONTAL_ALIGNMENT_CENTER)
	banner_label.visible = false
	add_child(banner_label)
	sub_banner_label = make_label(HORIZONTAL_ALIGNMENT_CENTER)
	sub_banner_label.visible = false
	add_child(sub_banner_label)

func make_shadow(slant_dir: float, blur: float, opacity: float) -> ColorRect:
	var r = ColorRect.new()
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.color = Color.WHITE
	var m = ShaderMaterial.new()
	m.shader = SHADOW_SHADER
	m.set_shader_parameter("slant_dir", slant_dir)
	m.set_shader_parameter("blur", blur)
	m.set_shader_parameter("opacity", opacity)
	r.material = m
	return r

func make_label(align) -> Label:
	var l = Label.new()
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_override("font", font)
	l.add_theme_color_override("font_color", Color.WHITE)
	l.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.95))
	l.add_theme_constant_override("outline_size", 5)
	l.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.85))
	l.add_theme_constant_override("shadow_offset_x", 4)
	l.add_theme_constant_override("shadow_offset_y", 5)
	l.add_theme_constant_override("shadow_outline_size", 12)
	return l

func player_tag(index):
	var slot=1-index if get_window().get_meta("swap_controls",false) else index
	var menu=get_node_or_null("/root/ToolsMenu")
	if menu and menu.cpu_slot==slot: return "CPU"
	return "P"+str(slot+1)

func show_banner(text: String, col: Color = Color("ffdd44"), sub: String = ""):
	banner_text = text
	sub_banner_text = sub
	banner_color = col
	banner_age = 0.0
	title_hit_pending = true
	if announcer_streams.has(text):
		var is_followup = text.ends_with("WINS") or text.ends_with("WINS!") or text == "DRAW GAME"
		if is_followup and (announcer_player.playing or announcer_queue.size() > 0):
			announcer_queue.append(text)
		else:
			announcer_queue.clear()
			announcer_gap = 0.0
			play_announcer(text)
			if text == "K.O." and "PERFECT!" in sub:
				announcer_queue.append("PERFECT!")

func play_announcer(key: String):
	if announcer_player == null or get_window().get_meta("stage_muted", false): return
	if announcer_streams.has(key):
		announcer_player.stream = announcer_streams[key]
		announcer_player.play()

func round_title() -> String:
	if sim and sim.wins[0] == sim.WINS_TO_MATCH - 1 and sim.wins[1] == sim.WINS_TO_MATCH - 1:
		return "FINAL ROUND"
	return "ROUND %d" % (sim.round_number if sim else 1)

func reset_visuals():
	title_hit_pending = false
	title_hit.stop()
	for i in 2:
		var hp_val = float(sim.fighters[i].hp) if sim else 100.0
		hp_trail[i] = hp_val
		hp_prev[i] = int(hp_val)
		hp_hold[i] = 0
		hp_flash[i] = 0.0
		hp_shake[i] = 0.0
		super_flash[i] = 0.0
		super_prev_lv[i] = int(sim.fighters[i].meter / 100.0) if sim else 3
		combo_prev_hits[i] = 0
		combo_pop[i] = 0.0
		callouts[i].clear()
	last_round_number = sim.round_number if sim else 1
	last_round_phase = 0
	if sim and sim.match_rules:
		show_banner(round_title(), Color("ffdd44"))
	else:
		banner_age = 999.0
		sub_banner_text = ""

func push_callout(side: int, text: String, col: Color, dur: float = 1.05):
	if side < 0 or side > 1: return
	var list = callouts[side]
	for item in list:
		if item.text == text and item.age < 0.25:
			item.age = 0.0
			return
	list.push_front({"text": text, "col": col, "age": 0.0, "dur": dur})
	if list.size() > 2:
		list.pop_back()

func record_combat(s):
	if s == null: return
	for ev in s.events:
		if ev=="wall-crush":
			var attacker = 1-s.wall_burst.slot
			push_callout(attacker,"WALL CRUSH!",Color("ff7824" if s.wall_burst.boost else "ffe486"),1.15)
		if ev.begins_with("overload-") or ev.begins_with("restored-"):
			var empty = ev.begins_with("overload-")
			push_callout(0 if ev.ends_with(s.fighters[0].id) else 1,"OVERLOAD" if empty else "FRACTURE READY",Color("ff713d" if empty else "57f7d1"),1.15)
		if ev == "throw-break":
			push_callout(0, "THROW BREAK!", Color("ffdd33"), 1.0)
			push_callout(1, "THROW BREAK!", Color("ffdd33"), 1.0)
		elif ev.begins_with("rush-"):
			var id = ev.substr(5)
			var side = 0 if s.fighters[0].id == id else 1
			push_callout(side, "SURGE!", Color("22ff44") if side == 0 else Color("ff2233"), 0.95)
	for hit in s.impacts:
		var def = hit.target
		var atk = 1 - def
		if hit.get("parried", false):
			var ptext = "PERFECT DEFLECT!" if hit.get("perfect", false) else "DEFLECT!"
			push_callout(def, ptext, Color("ffdd33") if hit.get("perfect", false) else (Color("22ff44") if def == 0 else Color("ff2233")), 1.05)
			continue
		if hit.get("armored", false):
			push_callout(def, "ARMOR!", Color("ffdd33"), 0.9)
			continue
		var sp = hit.get("special", "")
		if sp == "DriveImpact":
			if hit.get("break_guard", false):
				push_callout(atk, "GUARD BREAK!", Color("ffaa22"), 1.2)
			else:
				push_callout(atk, "SHATTER!", Color("ffdd33"), 1.1)
			continue
		if sp == "Throw":
			push_callout(atk, "THROW!", Color("22ff44") if atk == 0 else Color("ff2233"), 0.95)
			continue
		if hit.get("blocked", false):
			continue
		if hit.get("anti_air", false):
			push_callout(atk, "ANTI-AIR!", Color("ffaa22"), 1.05)
		elif hit.get("counter", false):
			push_callout(atk, "COUNTER!", Color("ffdd33"), 1.05)

func update_hud(delta: float, screen_size: Vector2, unit: float):
	if sim == null: return
	time_s += delta
	hud_size = screen_size
	hud_unit = unit

	# Auto-detect next round transition (Round 2 / Final Round)
	if sim.match_rules and sim.round_number != last_round_number:
		reset_visuals()

	# Banner progression (ROUND X / FINAL ROUND -> FIGHT!, and 2-beat end-of-round K.O. -> WINNER / PERFECT!)
	if sim.match_rules and sim.round_over != "":
		var phase = 1 if sim.round_over_ticks < 60 else 2
		if phase != last_round_phase:
			last_round_phase = phase
			if phase == 1:
				var col = Color("ff1e2d") if "K.O." in sim.round_over else Color("ffbe42")
				show_banner(sim.round_over, col, "PERFECT!" if sim.round_perfect else "")
			else:
				if sim.match_winner >= 0:
					var wname = sim.fighters[sim.match_winner].id.to_upper()
					var wcol = Color("22ff44") if sim.match_winner == 0 else Color("ff2233")
					var sub = ("PERFECT!   " if sim.round_perfect else "") + "R / START   NUOVO MATCH     F4 / Y   SCAMBIA"
					show_banner("%s WINS!" % wname, wcol, sub)
				elif sim.round_winner >= 0:
					var wname = sim.fighters[sim.round_winner].id.to_upper()
					var wcol = Color("22ff44") if sim.round_winner == 0 else Color("ff2233")
					show_banner("%s WINS" % wname, wcol, "PERFECT!" if sim.round_perfect else "")
				else:
					show_banner("DRAW GAME", Color("ffbe42"))
	else:
		last_round_phase = 0
	if announcer_queue.size() > 0 and announcer_player != null and not announcer_player.playing:
		announcer_gap -= delta
		if announcer_gap <= 0.0:
			var next_clip = announcer_queue.pop_front()
			play_announcer(next_clip)
			announcer_gap = 0.08
	if banner_age < 900.0:
		banner_age += delta
		var round_wait = 1.50 if banner_text == "FINAL ROUND" else 1.20
		if (banner_text.begins_with("ROUND") or banner_text == "FINAL ROUND") and banner_age >= round_wait:
			show_banner("FIGHT!", Color("ffdd44"))

	var pad_x = 34.0 * unit
	var top_y = 24.0 * unit
	var port_s = 64.0 * unit
	var port_gap = 10.0 * unit
	var timer_w = 104.0 * unit
	var bar_h = 26.0 * unit
	var bar_w = maxf(120.0, (screen_size.x - (pad_x + port_s + port_gap) * 2.0 - timer_w - 24.0 * unit) * 0.5)
	var cx = screen_size.x * 0.5

	# Timer + blurred dark shadow (always shows 99..00 countdown; loops in Training)
	var secs = ceili(sim.round_ticks / 60.0)
	timer_shadow.size = Vector2(timer_w * 1.45, 92.0 * unit)
	timer_shadow.position = Vector2(cx - timer_shadow.size.x * 0.5 + 5.0 * unit, top_y - 14.0 * unit + 8.0 * unit)
	timer_label.text = "%02d" % secs
	timer_label.add_theme_font_size_override("font_size", roundi(36.0 * unit))
	timer_label.add_theme_color_override("font_color", Color.WHITE)
	timer_label.size = Vector2(timer_w, 42.0 * unit)
	timer_label.position = Vector2(cx - timer_w * 0.5, top_y + 1.0 * unit)

	mode_label.text = ("FINAL" if (sim.match_rules and sim.wins[0] == sim.WINS_TO_MATCH - 1 and sim.wins[1] == sim.WINS_TO_MATCH - 1) else ("ROUND %d" % sim.round_number)) if sim.match_rules else "TRAINING"
	mode_label.add_theme_font_size_override("font_size", roundi(12.0 * unit))
	mode_label.add_theme_color_override("font_color", Color.WHITE)
	mode_label.size = Vector2(timer_w, 16.0 * unit)
	mode_label.position = Vector2(cx - timer_w * 0.5, top_y + 34.0 * unit)

	# Bottom Super bars (keep clear of the 52px bottom help bar)
	var sp_y = screen_size.y - 90.0 * unit
	var sp_h = 18.0 * unit
	var sp_w = 310.0 * unit

	for i in 2:
		var f = sim.fighters[i]
		if f.display_hits > combo_prev_hits[i] and f.display_hits >= 2:
			combo_pop[i] = 1.0
		combo_prev_hits[i] = f.display_hits if f.display_until > sim.tick else 0
		combo_pop[i] = move_toward(combo_pop[i], 0.0, delta * 5.2)
		var kept = []
		for item in callouts[i]:
			item.age += delta
			if item.age < item.dur:
				kept.append(item)
		callouts[i] = kept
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

		# Portrait with blurred dark shadow & live combat reactions
		var px = pad_x if i == 0 else (screen_size.x - pad_x - port_s)
		var pr = portrait_rects[i]
		pr.texture = PORTRAITS.get(f.id, PORTRAITS["KKK"])
		pr.size = Vector2(port_s, port_s)
		pr.position = Vector2(px, top_y - 4.0 * unit) + shake_off * 0.8
		var p_pad = Vector2(14.0, 14.0) * unit
		portrait_shadows[i].size = pr.size + p_pad * 2.0
		portrait_shadows[i].position = pr.position - p_pad + Vector2(5.0, 8.0) * unit
		var is_super_act = sim.charging == i or f.action in sim.RULES[f.id].SUPER_NAMES
		var pmat = pr.material
		pmat.set_shader_parameter("time_s", time_s)
		pmat.set_shader_parameter("flash", hp_flash[i])
		pmat.set_shader_parameter("super_glow", 1.0 if is_super_act else 0.0)
		pmat.set_shader_parameter("dizzy", 1.0 if f.action == "Dizzy" else 0.0)
		pmat.set_shader_parameter("ko", 1.0 if f.hp == 0 else 0.0)

		var bx = ((pad_x + port_s + port_gap) if i == 0 else (cx + timer_w * 0.5 + 12.0 * unit))
		var hp_rect = hp_bars[i]
		hp_rect.size = Vector2(bar_w, bar_h)
		hp_rect.position = Vector2(bx, top_y + 8.0 * unit) + shake_off
		var pad_sh = Vector2(22.0, 18.0) * unit
		hp_shadows[i].size = hp_rect.size + pad_sh * 2.0
		hp_shadows[i].position = hp_rect.position - pad_sh + Vector2(6.0, 9.0) * unit
		var hmat = hp_rect.material
		hmat.set_shader_parameter("fill", clampf(f.hp / 100.0, 0.0, 1.0))
		hmat.set_shader_parameter("trail", clampf(hp_trail[i] / 100.0, 0.0, 1.0))
		hmat.set_shader_parameter("time_s", time_s)
		hmat.set_shader_parameter("danger", 1.0 if f.hp <= 25 and f.hp > 0 else 0.0)
		hmat.set_shader_parameter("flash", hp_flash[i])
		hmat.set_shader_parameter("ready_glow", 0.0)

		var nl = name_labels[i]
		nl.text = f.id.to_upper()+"  "+player_tag(i)
		nl.add_theme_font_size_override("font_size", roundi(17.0 * unit))
		nl.size = Vector2(180.0 * unit, 22.0 * unit)
		nl.position = Vector2(bx if i == 0 else (bx + bar_w - 180.0 * unit), top_y - 16.0 * unit)

		# Stun / Dizzy bar under HP bar (clear of the 2 round diamonds near center)
		var stun_w = maxf(80.0, bar_w - 64.0 * unit)
		var stun_h = 9.0 * unit
		var st_x = bx if i == 0 else (bx + bar_w - stun_w)
		var st_y = top_y + 40.0 * unit
		var st_rect = stun_bars[i]
		st_rect.size = Vector2(stun_w, stun_h)
		st_rect.position = Vector2(st_x, st_y) + shake_off * 0.5
		var st_pad = Vector2(14.0, 10.0) * unit
		stun_shadows[i].size = st_rect.size + st_pad * 2.0
		stun_shadows[i].position = st_rect.position - st_pad + Vector2(4.0, 6.0) * unit
		var dizzy = f.action == "Dizzy"
		var st_fill = (float(f.dizzy_ticks) / float(sim.DIZZY_TICKS)) if dizzy else clampf(f.stun_meter / sim.MAX_STUN, 0.0, 1.0)
		var stmat = st_rect.material
		stmat.set_shader_parameter("fill", st_fill)
		stmat.set_shader_parameter("trail", st_fill)
		stmat.set_shader_parameter("time_s", time_s)
		stmat.set_shader_parameter("danger", 1.0 if (dizzy or st_fill >= 0.75) else 0.0)
		stmat.set_shader_parameter("flash", hp_flash[i] * 0.6)
		stmat.set_shader_parameter("ready_glow", 1.0 if dizzy else 0.0)

		var stl = stun_labels[i]
		stl.text = "DIZZY!" if dizzy else "STUN"
		stl.add_theme_font_size_override("font_size", roundi((13.0 if dizzy else 10.0) * unit))
		stl.size = Vector2(90.0 * unit, 16.0 * unit)
		stl.position = Vector2(st_x if i == 0 else (st_x + stun_w - 90.0 * unit), st_y + 11.0 * unit)

		# Super meter (3 distinct blocks with real gap)
		var lv = int(f.meter / 100.0)
		if lv > super_prev_lv[i]:
			super_flash[i] = 1.0
		super_prev_lv[i] = lv
		super_flash[i] = move_toward(super_flash[i], 0.0, delta * 4.0)

		var sx = pad_x if i == 0 else (screen_size.x - pad_x - sp_w)
		var gap = 8.0 * unit
		var block_w = (sp_w - gap * 2.0) / 3.0
		var sp_pad = Vector2(12.0, 12.0) * unit
		for seg in 3:
			var slot = seg if i == 0 else (2 - seg)
			var bx_seg = sx + slot * (block_w + gap)
			var seg_fill = clampf((f.meter - seg * 100.0) / 100.0, 0.0, 1.0)
			var sp_rect = super_bars[i][seg]
			sp_rect.size = Vector2(block_w, sp_h)
			sp_rect.position = Vector2(bx_seg, sp_y)
			super_shadows[i][seg].size = sp_rect.size + sp_pad * 2.0
			super_shadows[i][seg].position = sp_rect.position - sp_pad + Vector2(4.0, 7.0) * unit
			var smat = sp_rect.material
			smat.set_shader_parameter("fill", seg_fill)
			smat.set_shader_parameter("trail", seg_fill)
			smat.set_shader_parameter("time_s", time_s)
			smat.set_shader_parameter("danger", 0.0)
			smat.set_shader_parameter("flash", super_flash[i] if seg == lv - 1 else 0.0)
			smat.set_shader_parameter("ready_glow", 1.0 if seg_fill >= 0.999 else 0.0)

		var ll = lv_labels[i]
		ll.text = "MAX · LV3" if lv >= 3 else ("SUPER · LV%d" % lv if lv > 0 else "SUPER")
		ll.add_theme_font_size_override("font_size", roundi(14.0 * unit))
		ll.size = Vector2(160.0 * unit, 20.0 * unit)
		ll.position = Vector2(sx if i == 0 else (sx + sp_w - 160.0 * unit), sp_y - 20.0 * unit)

	# Center 2.5D Neon Banner + Subtitle (PERFECT! / PREMI R · NUOVO MATCH)
	var is_round_call = banner_text.begins_with("ROUND") or banner_text == "FINAL ROUND"
	var banner_dur = 1.8 if (sim.match_rules and sim.round_over != "") else (1.50 if banner_text == "FINAL ROUND" else (1.20 if is_round_call else 0.95))
	var show_b = banner_age < banner_dur or (sim.match_rules and sim.round_over != "")
	if show_b and title_hit_pending:
		var elapsed = banner_age if sim.round_over=="" else ResultTitle.phase_age(sim)
		var landing = ResultTitle.ROUND_TIME if is_round_call else ResultTitle.SLAM_TIME
		if elapsed>=landing:
			title_hit_pending = false
			if not get_window().get_meta("stage_muted",false) and elapsed<landing+.15:
				var heavy = banner_text=="FIGHT!" or "K.O." in banner_text
				title_hit.stream = ROUND_HIT if is_round_call else (FIGHT_HIT if heavy else RESULT_HIT)
				title_hit.volume_db = -6. if heavy else -10.
				title_hit.pitch_scale = .81 if heavy else .93
				title_hit.play()
	banner_label.visible = show_b
	sub_banner_label.visible = show_b and sub_banner_text != ""
	if show_b:
		# ResultTitle draws the lettering. Keep the labels for HUD state and tests.
		banner_label.text = banner_text
		sub_banner_label.text = sub_banner_text
		banner_label.self_modulate.a = 0.
		sub_banner_label.self_modulate.a = 0.
		banner_label.modulate.a = 1. if sim.round_over!="" else 1.-smoothstep(banner_dur-.22,banner_dur,banner_age)

	queue_redraw()

func _draw():
	if sim == null: return
	var unit = hud_unit
	var cx = hud_size.x * 0.5
	var top_y = 24.0 * unit
	var tw = 104.0 * unit
	var secs = ceili(sim.round_ticks / 60.0)
	var low_time = secs <= 10
	var pulse = 0.85 + 0.15 * sin(time_s * (14.0 if low_time else 4.5))
	var frame_col = Color(1.0, 0.08, 0.14, pulse) if low_time else Color(1.0, 0.82, 0.24, pulse)

	# Chamfered dark-glass neon timer pod
	var pod = PackedVector2Array([
		Vector2(cx - tw * 0.44, top_y - 6.0 * unit),
		Vector2(cx + tw * 0.44, top_y - 6.0 * unit),
		Vector2(cx + tw * 0.52, top_y + 18.0 * unit),
		Vector2(cx + tw * 0.40, top_y + 58.0 * unit),
		Vector2(cx - tw * 0.40, top_y + 58.0 * unit),
		Vector2(cx - tw * 0.52, top_y + 18.0 * unit)
	])
	draw_colored_polygon(pod, Color(0.02, 0.03, 0.08, 0.90))
	var outline = pod.duplicate()
	outline.append(pod[0])
	draw_polyline(outline, Color(frame_col.r, frame_col.g, frame_col.b, 0.28), 7.0 * unit, true)
	draw_polyline(outline, frame_col, 2.2 * unit, true)

	# Round win neon diamonds under each HP bar + soft multi-pass blurred dark shadow
	for i in 2:
		draw_drive(i,unit)
		var base_x = (cx - tw * 0.5 - 24.0 * unit) if i == 0 else (cx + tw * 0.5 + 24.0 * unit)
		var dir = -1.0 if i == 0 else 1.0
		var col = Color("22ff44") if i == 0 else Color("ff2233")
		for r in 2:
			var dp = Vector2(base_x + dir * (r * 22.0 * unit), top_y + 46.0 * unit)
			var s = 6.5 * unit
			for k in 4:
				var ks = s + (4.2 - k * 1.15) * unit
				var sp_c = dp + Vector2(3.5, 4.5) * unit
				var d_sh = PackedVector2Array([sp_c + Vector2(0, -ks), sp_c + Vector2(ks, 0), sp_c + Vector2(0, ks), sp_c + Vector2(-ks, 0)])
				draw_colored_polygon(d_sh, Color(0.0, 0.0, 0.0, 0.14 + k * 0.04))
			var dia = PackedVector2Array([dp + Vector2(0, -s), dp + Vector2(s, 0), dp + Vector2(0, s), dp + Vector2(-s, 0)])
			var won = sim.wins[i] > r
			draw_colored_polygon(dia, col if won else Color(0.05, 0.07, 0.14, 0.88))
			var d_out = dia.duplicate()
			d_out.append(dia[0])
			draw_polyline(d_out, col if won else Color(col.r, col.g, col.b, 0.45), 1.8 * unit, true)

	if sim.round_over == "":
		for i in 2:
			draw_combo_and_callouts(i, unit)

	if banner_label.visible:
		if sim.round_over=="": ResultTitle.opening(self)
		else: ResultTitle.paint(self)

# The drive meter spends one of six cells. Stun above it stays independent.
func draw_drive(i,unit):
	var bar = stun_bars[i]
	var dir = 1 if i==0 else -1
	var start = bar.position+Vector2(0 if i==0 else bar.size.x,19.*unit)
	var width = (bar.size.x-129.*unit)/6.
	if width<4.: return
	var ink = Color("57f7d1") if sim.fighters[i].drive>=100 else Color("ff7558")
	var empty = sim.fighters[i].overload
	if empty: ink = Color("ff5026").lerp(Color("ffdf8a"),.5+.5*sin(time_s*10.))
	for j in 6:
		var p = start+Vector2(dir*(111.*unit+j*width),0)
		var fill = clampf(sim.fighters[i].drive*.01-j,0.,1.)
		draw_line(p,p+Vector2(dir*(width-2.*unit),0),Color("111520"),10.*unit)
		if fill>0.:
			var end = p+Vector2(dir*(width-3.*unit)*fill,0)
			draw_line(p,end,Color(ink,.3),9.*unit)
			draw_line(p,end,ink,5.*unit)
	var x = 45. if i==0 else -104.
	draw_string(ThemeDB.fallback_font,start+Vector2(x,4)*unit,"OVERLOAD" if empty else "FRACTURE",HORIZONTAL_ALIGNMENT_LEFT,-1,maxi(8,roundi(10*unit)),ink)

func draw_combo_and_callouts(i: int, unit: float):
	var f = sim.fighters[i]
	var right_side = (i == 1)
	var base_x = (hud_size.x - 36.0 * unit) if right_side else (36.0 * unit)
	var y_cursor = 148.0 * unit
	var neon = Color("ff2233") if right_side else Color("22ff44")

	# 1. Neon Combo Counter (2+ hits) with live damage, scaling, and decaying bar
	var remaining = f.display_until - sim.tick
	if f.display_hits >= 2 and remaining > 0:
		var alpha = clampf(remaining / 12.0, 0.0, 1.0)
		var pop = 1.0 + 0.34 * pow(combo_pop[i], 2.0)
		var num_str = "%d" % f.display_hits
		var tag_str = "HITS"
		var scale_pct = sim.SCALE[mini(f.display_hits - 1, sim.SCALE.size() - 1)]
		var sub_str = "%d DMG  ·  %d%%" % [f.display_damage, scale_pct]

		var num_px = maxi(18, roundi(52.0 * unit * pop))
		var tag_px = maxi(12, roundi(20.0 * unit))
		var sub_px = maxi(10, roundi(14.0 * unit))
		var num_w = font.get_string_size(num_str, HORIZONTAL_ALIGNMENT_LEFT, -1, num_px).x
		var tag_w = font.get_string_size(tag_str, HORIZONTAL_ALIGNMENT_LEFT, -1, tag_px).x
		var sub_w = font.get_string_size(sub_str, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_px).x
		var block_w = maxf(num_w + tag_w + 10.0 * unit, maxf(sub_w + 8.0 * unit, 132.0 * unit))
		var lx = (base_x - block_w) if right_side else base_x
		var num_x = (base_x - tag_w - 8.0 * unit - num_w) if right_side else lx
		var tag_x = (base_x - tag_w) if right_side else (lx + num_w + 8.0 * unit)
		var num_y = y_cursor + 42.0 * unit

		# Soft blurred dark drop shadow + neon glow behind hit number
		draw_string_outline(font, Vector2(num_x + 4.0 * unit, num_y + 5.0 * unit), num_str, HORIZONTAL_ALIGNMENT_LEFT, -1, num_px, maxi(4, roundi(14.0 * unit)), Color(0.0, 0.0, 0.0, 0.65 * alpha))
		draw_string_outline(font, Vector2(num_x, num_y), num_str, HORIZONTAL_ALIGNMENT_LEFT, -1, num_px, maxi(3, roundi(10.0 * unit)), Color(neon.r, neon.g, neon.b, 0.45 * alpha))
		draw_string_outline(font, Vector2(num_x, num_y), num_str, HORIZONTAL_ALIGNMENT_LEFT, -1, num_px, maxi(2, roundi(4.0 * unit)), Color(0.0, 0.0, 0.0, 0.92 * alpha))
		draw_string(font, Vector2(num_x, num_y), num_str, HORIZONTAL_ALIGNMENT_LEFT, -1, num_px, Color(1.0, 1.0, 1.0, alpha))

		# HITS label
		draw_string_outline(font, Vector2(tag_x + 3.0 * unit, num_y + 3.0 * unit), tag_str, HORIZONTAL_ALIGNMENT_LEFT, -1, tag_px, maxi(3, roundi(10.0 * unit)), Color(0.0, 0.0, 0.0, 0.60 * alpha))
		draw_string_outline(font, Vector2(tag_x, num_y), tag_str, HORIZONTAL_ALIGNMENT_LEFT, -1, tag_px, maxi(2, roundi(5.0 * unit)), Color(neon.r, neon.g, neon.b, 0.55 * alpha))
		draw_string(font, Vector2(tag_x, num_y), tag_str, HORIZONTAL_ALIGNMENT_LEFT, -1, tag_px, Color(1.0, 1.0, 1.0, alpha))

		# Decaying neon accent bar
		var bar_y = num_y + 8.0 * unit
		var frac = clampf(float(remaining) / 65.0, 0.0, 1.0)
		draw_rect(Rect2(lx + 3.0 * unit, bar_y + 3.0 * unit, block_w, 5.0 * unit), Color(0.0, 0.0, 0.0, 0.55 * alpha))
		draw_rect(Rect2(lx, bar_y, block_w, 4.0 * unit), Color(0.04, 0.05, 0.09, 0.85 * alpha))
		var fill_w = block_w * frac
		var fill_x = (lx + block_w - fill_w) if right_side else lx
		draw_rect(Rect2(fill_x, bar_y - 1.5 * unit, fill_w, 7.0 * unit), Color(neon.r, neon.g, neon.b, 0.30 * alpha))
		draw_rect(Rect2(fill_x, bar_y, fill_w, 4.0 * unit), Color(neon.r, neon.g, neon.b, 0.95 * alpha))

		# Damage & scaling readout (pure white text)
		var sub_x = (base_x - sub_w) if right_side else lx
		var sub_y = bar_y + 20.0 * unit
		draw_string_outline(font, Vector2(sub_x + 2.5 * unit, sub_y + 3.0 * unit), sub_str, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_px, maxi(3, roundi(8.0 * unit)), Color(0.0, 0.0, 0.0, 0.65 * alpha))
		draw_string_outline(font, Vector2(sub_x, sub_y), sub_str, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_px, maxi(2, roundi(3.5 * unit)), Color(0.0, 0.0, 0.0, 0.92 * alpha))
		draw_string(font, Vector2(sub_x, sub_y), sub_str, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_px, Color(1.0, 1.0, 1.0, alpha))

		y_cursor = sub_y + 18.0 * unit

	# 2. Live Combat Callout Badges (COUNTER!, ANTI-AIR!, FRACTURE IMPACT!, THROW BREAK!, etc.)
	for idx in callouts[i].size():
		var item = callouts[i][idx]
		var t = item.age
		var fade = 1.0 - smoothstep(item.dur - 0.22, item.dur, t)
		var enter = clampf(t / 0.10, 0.0, 1.0)
		var slide = pow(1.0 - enter, 3.0) * 28.0 * unit * (1.0 if right_side else -1.0)
		var px = maxi(11, roundi(16.0 * unit))
		var tw = font.get_string_size(item.text, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
		var pill_w = tw + 26.0 * unit
		var pill_h = 26.0 * unit
		var slant = 8.0 * unit
		var bx = ((base_x - pill_w) if right_side else base_x) + slide
		var by = y_cursor + idx * (pill_h + 7.0 * unit)
		var col: Color = item.col

		# Soft multi-pass blurred dark shadow matching parallelogram shape
		for k in 3:
			var pad = (5.0 - k * 1.5) * unit
			var sh = PackedVector2Array([
				Vector2(bx + slant - pad + 4.0 * unit, by - pad + 5.0 * unit),
				Vector2(bx + pill_w + pad + 4.0 * unit, by - pad + 5.0 * unit),
				Vector2(bx + pill_w - slant + pad + 4.0 * unit, by + pill_h + pad + 5.0 * unit),
				Vector2(bx - pad + 4.0 * unit, by + pill_h + pad + 5.0 * unit)
			])
			draw_colored_polygon(sh, Color(0.0, 0.0, 0.0, (0.14 + k * 0.06) * fade))

		var pill = PackedVector2Array([
			Vector2(bx + slant, by),
			Vector2(bx + pill_w, by),
			Vector2(bx + pill_w - slant, by + pill_h),
			Vector2(bx, by + pill_h)
		])
		draw_colored_polygon(pill, Color(0.03, 0.04, 0.09, 0.88 * fade))
		var p_out = pill.duplicate()
		p_out.append(pill[0])
		draw_polyline(p_out, Color(col.r, col.g, col.b, 0.32 * fade), 6.0 * unit, true)
		draw_polyline(p_out, Color(col.r, col.g, col.b, 0.96 * fade), 2.0 * unit, true)

		var tx = bx + (pill_w - tw) * 0.5
		var ty = by + pill_h * 0.5 + px * 0.35
		draw_string_outline(font, Vector2(tx + 2.0 * unit, ty + 2.5 * unit), item.text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, maxi(2, roundi(6.0 * unit)), Color(0.0, 0.0, 0.0, 0.65 * fade))
		draw_string_outline(font, Vector2(tx, ty), item.text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, maxi(2, roundi(3.0 * unit)), Color(0.0, 0.0, 0.0, 0.92 * fade))
		draw_string(font, Vector2(tx, ty), item.text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, Color(1.0, 1.0, 1.0, fade))
