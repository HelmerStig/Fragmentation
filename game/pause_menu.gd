extends CanvasLayer
## Neon arcade 3-panel Pause Menu (center options + P1/P2 side move & combo guides),
## modeled after wedoo-fighters-godot's match_overlay_menu.gd with Fragmentation's
## Green (P1) / Red (P2) / Gold (Center) neon palette and white text.

const VIRTUAL_SIZE := Vector2(1920.0, 1200.0)
const PORTRAITS := {
	"KKK": preload("res://generated/portrait-kkk.png"),
	"Slave": preload("res://generated/portrait-slave.png")
}

const COLOR_P1 := Color("#22ff44")
const COLOR_P2 := Color("#ff2233")
const COLOR_CENTER := Color("#ffdd33")
const COLOR_SUPER := Color("#ffbe42")
const COLOR_TITLE := Color("#ffffff")
const COLOR_HINT_A := Color("#22ff44")
const COLOR_HINT_B := Color("#ff3344")

const BUTTONS := {
	"A": Color("#22dd55"),
	"B": Color("#ff3344"),
	"X": Color("#4da6ff"),
	"Y": Color("#ffda47")
}
const MIRROR := {"←": "→", "→": "←", "↙": "↘", "↘": "↙", "↗": "↖", "↖": "↗"}

const PAUSE_OPTIONS := [
	{"id": "resume", "label": "RIPRENDI"},
	{"id": "restart", "label": "RIAVVIA MATCH"},
	{"id": "mode", "label": "MODALITA"},
	{"id": "swap", "label": "SCAMBIA P1 / P2"},
	{"id": "mute", "label": "AUDIO"}
]

const FIGHTER_GUIDES := {
	"KKK": {
		"special": [
			{"name": "Purification", "tokens": ["↓", "↘", "→", "+", "X/Y/RB"], "meta": "PROIETTILE", "meter": 0},
			{"name": "Hellfire", "tokens": ["↓", "↙", "←", "+", "X/Y/RB"], "meta": "ANTI-AIR", "meter": 0},
			{"name": "Spectral March", "tokens": ["↓", "↘", "→", "+", "A/B/RT"], "meta": "TELETRASPORTO", "meter": 0},
			{"name": "Phantom Kick", "tokens": ["A/B/RT"], "meta": "IN MARCH", "meter": 0}
		],
		"super": [
			{"name": "Inferno", "tokens": ["X", "+", "Y"], "meta": "1 BARRA", "meter": 100},
			{"name": "Judgment Day", "tokens": ["A", "+", "B"], "meta": "2 BARRE", "meter": 200},
			{"name": "Burning Cross", "tokens": ["RB", "+", "RT"], "meta": "3 BARRE", "meter": 300}
		],
		"combo": [
			{"name": "Catena Base", "tokens": ["X", "SEP", "Y", "SEP", "RB"], "meta": "3 HITS", "meter": 0},
			{"name": "Fiamma Rapida", "tokens": ["Y", "SEP", "↓", "↘", "→", "+", "RB"], "meta": "CANCEL", "meter": 0},
			{"name": "Rogo Infernale", "tokens": ["↓", "↙", "←", "+", "RB", "SEP", "X", "+", "Y"], "meta": "SUPER LV1", "meter": 100},
			{"name": "Anti-Air Punish", "tokens": ["↓", "+", "RB", "SEP", "↓", "↙", "←", "+", "Y"], "meta": "JUGGLE", "meter": 0},
			{"name": "Fracture Shatter", "tokens": ["LB"], "meta": "ARMOR · 1 CELLA", "meter": 0},
			{"name": "Fracture Surge", "tokens": ["→", "→", "+", "LT"], "meta": "1 / 3 CELLE", "meter": 0},
			{"name": "Fracture Deflect", "tokens": ["Y", "+", "B"], "meta": "PARRY", "meter": 0},
			{"name": "Front / Back Throw", "tokens": ["X", "+", "A"], "meta": "← PER BACK", "meter": 0}
		]
	},
	"Slave": {
		"special": [
			{"name": "Chain Hook", "tokens": ["↓", "↘", "→", "+", "X/Y/RB"], "meta": "AGGANCIAMENTO", "meter": 0},
			{"name": "Chain Uppercut", "tokens": ["→", "+", "X/Y/RB"], "meta": "SU HOOK", "meter": 0},
			{"name": "Iron Cyclone", "tokens": ["↓", "↙", "←", "+", "X/Y/RB"], "meta": "LAUNCH", "meter": 0},
			{"name": "Ground Breaker", "tokens": ["↓", "↘", "→", "+", "A/B/RT"], "meta": "LOW", "meter": 0}
		],
		"super": [
			{"name": "Iron Barrage", "tokens": ["X", "+", "Y"], "meta": "1 BARRA", "meter": 100},
			{"name": "Tempest", "tokens": ["A", "+", "B"], "meta": "2 BARRE", "meter": 200},
			{"name": "Unchained", "tokens": ["RB", "+", "RT"], "meta": "3 BARRE", "meter": 300}
		],
		"combo": [
			{"name": "Catena Base", "tokens": ["X", "SEP", "Y", "SEP", "RB"], "meta": "3 HITS", "meter": 0},
			{"name": "Gancio & Montante", "tokens": ["↓", "↘", "→", "+", "Y", "SEP", "→", "+", "RB"], "meta": "LAUNCH", "meter": 0},
			{"name": "Raffica di Ferro", "tokens": ["↓", "↙", "←", "+", "RB", "SEP", "X", "+", "Y"], "meta": "SUPER LV1", "meter": 100},
			{"name": "Spazzata Bassa", "tokens": ["↓", "+", "RT"], "meta": "KNOCKDOWN", "meter": 0},
			{"name": "Fracture Shatter", "tokens": ["LB"], "meta": "ARMOR · 1 CELLA", "meter": 0},
			{"name": "Fracture Surge", "tokens": ["→", "→", "+", "LT"], "meta": "1 / 3 CELLE", "meter": 0},
			{"name": "Fracture Deflect", "tokens": ["Y", "+", "B"], "meta": "PARRY", "meter": 0},
			{"name": "Skull Crusher / Swing", "tokens": ["X", "+", "A"], "meta": "← PER BACK", "meter": 0}
		]
	}
}

var stage
var open := false
var show_combos := false
var selected_idx := 0
var hovered_idx := -1
var fade_alpha := 0.0
var stick_cooldown := 0.0
var guides: Array[Dictionary] = []

var _canvas: Control
var _font_semibold: SystemFont
var _font_extrabold: SystemFont

func _ready() -> void:
	layer = 30
	visible = false

	_font_semibold = SystemFont.new()
	_font_semibold.font_names = PackedStringArray(["Bahnschrift", "Segoe UI", "Arial"])
	_font_semibold.font_weight = 600
	_font_semibold.oversampling = 2.0

	_font_extrabold = SystemFont.new()
	_font_extrabold.font_names = PackedStringArray(["Bahnschrift", "Impact", "Segoe UI"])
	_font_extrabold.font_weight = 800
	_font_extrabold.oversampling = 2.0

	_canvas = Control.new()
	_canvas.name = "PauseOverlayCanvas"
	_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_canvas.mouse_filter = Control.MOUSE_FILTER_STOP
	_canvas.draw.connect(_on_canvas_draw)
	_canvas.gui_input.connect(_on_gui_input)
	add_child(_canvas)

func toggle() -> void:
	if open:
		close_menu()
	else:
		open_menu()

func open_menu() -> void:
	guides.clear()
	show_combos = false
	selected_idx = 0
	hovered_idx = -1
	fade_alpha = 0.0
	if stage and stage.fighters:
		var sim = stage.fighters.sim
		for i in 2:
			var f = sim.fighters[i]
			var fid: String = f.id
			var gdata: Dictionary = FIGHTER_GUIDES.get(fid, FIGHTER_GUIDES["KKK"])
			guides.append({
				"id": fid,
				"name": fid,
				"portrait": PORTRAITS.get(fid, PORTRAITS["KKK"]),
				"facing": f.face,
				"special": gdata["special"],
				"super": gdata["super"],
				"combo": gdata["combo"]
			})
		stage.fighters.set_physics_process(false)
	open = true
	visible = true
	_canvas.queue_redraw()

func close_menu() -> void:
	guides.clear()
	open = false
	visible = false
	hovered_idx = -1
	fade_alpha = 0.0
	if stage and stage.fighters:
		stage.fighters.set_physics_process(true)

func _process(delta: float) -> void:
	if not open:
		return
	fade_alpha = minf(1.0, fade_alpha + delta / 0.16)
	stick_cooldown = maxf(0.0, stick_cooldown - delta)
	if stick_cooldown <= 0.0:
		var pads = Input.get_connected_joypads()
		if pads.size() > 0:
			var sy = Input.get_joy_axis(pads[0], JOY_AXIS_LEFT_Y)
			var sx = Input.get_joy_axis(pads[0], JOY_AXIS_LEFT_X)
			if absf(sy) > 0.65:
				selected_idx = posmod(selected_idx + (1 if sy > 0.0 else -1), PAUSE_OPTIONS.size())
				stick_cooldown = 0.18
			elif absf(sx) > 0.65:
				show_combos = not show_combos
				stick_cooldown = 0.22
	_canvas.queue_redraw()

func _view_transform() -> Dictionary:
	var view := _canvas.size
	var zoom := minf(view.x / VIRTUAL_SIZE.x, view.y / VIRTUAL_SIZE.y)
	var origin := (view - VIRTUAL_SIZE * zoom) * 0.5
	return {"zoom": zoom, "origin": origin}

func _to_virtual(screen_pos: Vector2) -> Vector2:
	var vt := _view_transform()
	return (screen_pos - vt.origin) / maxf(0.0001, vt.zoom)

func _chamfer_polygon(rect: Rect2, cut_x: float, cut_y: float) -> PackedVector2Array:
	var x0 := rect.position.x
	var y0 := rect.position.y
	var x1 := rect.end.x
	var y1 := rect.end.y
	return PackedVector2Array([
		Vector2(x0 + cut_x, y0), Vector2(x1 - cut_x, y0),
		Vector2(x1, y0 + cut_y), Vector2(x1, y1 - cut_y),
		Vector2(x1 - cut_x, y1), Vector2(x0 + cut_x, y1),
		Vector2(x0, y1 - cut_y), Vector2(x0, y0 + cut_y)
	])

func _box_rect() -> Rect2:
	var w := 640.0
	var rows_h := float(PAUSE_OPTIONS.size()) * 78.0
	var h := 238.0 + rows_h
	return Rect2((VIRTUAL_SIZE.x - w) * 0.5, (VIRTUAL_SIZE.y - h) * 0.5, w, h)

func _option_rect(index: int) -> Rect2:
	var box := _box_rect()
	var top := box.position.y + 160.0
	return Rect2(box.position.x + 54.0, top + float(index) * 78.0, box.size.x - 108.0, 62.0)

func _guide_rect(index: int) -> Rect2:
	return Rect2(40.0 if index == 0 else 1312.0, 124.0, 568.0, 952.0)

func _option_label(index: int) -> String:
	var opt: Dictionary = PAUSE_OPTIONS[index]
	var id: String = opt["id"]
	if id == "mode" and stage and stage.fighters:
		return "MODALITA: %s" % ("MATCH" if stage.fighters.sim.match_rules else "TRAINING")
	if id == "swap" and stage and stage.fighters:
		return "SCAMBIA P1/P2 (P1: %s)" % ("SLAVE" if stage.fighters.swapped else "KKK")
	if id == "mute" and stage:
		return "AUDIO: %s" % ("MUTO" if stage.muted else "ATTIVO")
	return opt["label"]

func _execute_option(index: int) -> void:
	var id: String = PAUSE_OPTIONS[index]["id"]
	if id == "resume":
		close_menu()
	elif id == "restart":
		if stage and stage.fighters:
			stage.fighters.intro.stop()
			stage.fighters.demo_mode = ""
			stage.fighters.cpu_jump = false
			stage.fighters.motion_audio.reset()
			stage.fighters.sparks.clear()
			stage.fighters.sim.reset_match()
			stage.fighters.hud.reset_visuals()
			stage.update_shortcuts()
		close_menu()
	elif id == "mode":
		if stage and stage.fighters:
			stage.fighters.sim.match_rules = not stage.fighters.sim.match_rules
			stage.fighters.intro.stop()
			stage.fighters.motion_audio.reset()
			stage.fighters.sparks.clear()
			stage.fighters.sim.reset_match()
			stage.fighters.hud.reset_visuals()
			stage.update_shortcuts()
		_canvas.queue_redraw()
	elif id == "swap":
		if stage and stage.fighters:
			stage.fighters.swap_controls()
			stage.update_shortcuts()
		_canvas.queue_redraw()
	elif id == "mute":
		if stage:
			stage.set_mute(not stage.muted)
		_canvas.queue_redraw()

func handle_input(event: InputEvent) -> bool:
	if not open:
		return false
	if not event.is_pressed() or event.is_echo():
		return true

	var direction := 0
	var accept := false
	var back := false
	var change_page := false

	if event is InputEventKey:
		match event.keycode:
			KEY_UP, KEY_W: direction = -1
			KEY_DOWN, KEY_S: direction = 1
			KEY_LEFT, KEY_RIGHT, KEY_A, KEY_D, KEY_Q, KEY_E, KEY_TAB: change_page = true
			KEY_ENTER, KEY_KP_ENTER, KEY_SPACE: accept = true
			KEY_ESCAPE, KEY_BACKSPACE: back = true
	elif event is InputEventJoypadButton:
		match event.button_index:
			JOY_BUTTON_DPAD_UP: direction = -1
			JOY_BUTTON_DPAD_DOWN: direction = 1
			JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER: change_page = true
			JOY_BUTTON_A: accept = true
			JOY_BUTTON_B, JOY_BUTTON_START: back = true

	if change_page:
		show_combos = not show_combos
		_canvas.queue_redraw()
		return true
	if back:
		close_menu()
		return true
	if direction != 0:
		selected_idx = posmod(selected_idx + direction, PAUSE_OPTIONS.size())
		_canvas.queue_redraw()
		return true
	if accept:
		_execute_option(selected_idx)
		return true
	return true

func _on_gui_input(event: InputEvent) -> void:
	if not open:
		return
	if event is InputEventMouseMotion:
		var pt := _to_virtual(event.position)
		hovered_idx = -1
		for i in PAUSE_OPTIONS.size():
			if _option_rect(i).has_point(pt):
				hovered_idx = i
				selected_idx = i
				_canvas.queue_redraw()
				break
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var pt := _to_virtual(event.position)
		for i in guides.size():
			if _guide_rect(i).has_point(pt):
				show_combos = not show_combos
				_canvas.queue_redraw()
				return
		for i in PAUSE_OPTIONS.size():
			if _option_rect(i).has_point(pt):
				selected_idx = i
				_execute_option(i)
				return

func _draw_text_shadow(font: Font, pos: Vector2, text: String, px: int, col: Color, align := HORIZONTAL_ALIGNMENT_LEFT, width := -1.0) -> void:
	_canvas.draw_string_outline(font, pos + Vector2(3.0, 4.0), text, align, width, px, maxi(4, roundi(px * 0.28)), Color(0.0, 0.0, 0.0, 0.65 * col.a))
	_canvas.draw_string_outline(font, pos, text, align, width, px, maxi(2, roundi(px * 0.14)), Color(0.0, 0.0, 0.0, 0.92 * col.a))
	_canvas.draw_string(font, pos, text, align, width, px, col)

func _guide_text(label: String, x: float, y: float, width: float, px: int, color: Color, align := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	var font := _font_extrabold if px >= 21 else _font_semibold
	var needed := font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
	if needed > width:
		px = maxi(12, floori(px * width / needed))
	_draw_text_shadow(font, Vector2(x, y), label, px, Color(color, fade_alpha), align, width)

func _guide_commands(tokens: Array, x: float, y: float, facing: int, compact: bool) -> float:
	var widths: Array[float] = []
	var total := 0.0
	for token in tokens:
		var w := 20.0 if token in ["+", "SEP"] else maxf(34.0, _font_extrabold.get_string_size(token, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 16.0)
		widths.append(w)
		total += w + 5.0
	var scale_factor := minf(1.0, 514.0 / total) if compact and total > 0.0 else 1.0
	for i in tokens.size():
		var key: String = tokens[i]
		if facing < 0:
			key = MIRROR.get(key, key)
		var width := widths[i] * scale_factor
		var bcol: Color = BUTTONS.get(key, Color.WHITE)
		if key in ["+", "SEP"]:
			if key == "SEP": key = "›"
		else:
			var style := StyleBoxFlat.new()
			style.set_corner_radius_all(17 if BUTTONS.has(key) else 5)
			style.set_border_width_all(2)
			style.border_color = Color(bcol, fade_alpha * (0.95 if BUTTONS.has(key) else 0.45))
			style.bg_color = Color(0.08, 0.09, 0.15, fade_alpha * 0.96)
			_canvas.draw_style_box(style, Rect2(x, y, width, 34.0))
		_guide_text(key, x, y + 24.0, width, roundi(19.0 * scale_factor), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
		x += width + 5.0 * scale_factor
	return x

func _draw_hint_badge(pos: Vector2, letter: String, col: Color, text: String, a: float) -> void:
	var r := 13.0
	var center := Vector2(pos.x + r, pos.y - 6.0)
	_canvas.draw_circle(center + Vector2(2.0, 3.0), r + 2.0, Color(0.0, 0.0, 0.0, 0.55 * a))
	_canvas.draw_circle(center, r, Color(col, a))
	var l_sz := _font_extrabold.get_string_size(letter, HORIZONTAL_ALIGNMENT_LEFT, -1, 14)
	_canvas.draw_string(_font_extrabold, Vector2(center.x - l_sz.x * 0.5, center.y + 5.0), letter, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#09070f", a))
	_draw_text_shadow(_font_semibold, Vector2(pos.x + r * 2.0 + 8.0, center.y + 5.5), text, 17, Color(1.0, 1.0, 1.0, 0.90 * a))

func _draw_guide(index: int, guide: Dictionary) -> void:
	var panel := _guide_rect(index)
	var accent := COLOR_P1 if index == 0 else COLOR_P2
	var x := panel.position.x + 26.0
	var top := panel.position.y
	var a := fade_alpha

	# Soft blurred dark drop shadow behind panel
	for k in 4:
		var pad := 16.0 - k * 3.5
		_canvas.draw_colored_polygon(_chamfer_polygon(panel.grow(pad), 18.0 + pad * 0.35, 18.0 + pad * 0.35), Color(0.0, 0.0, 0.0, (0.12 + k * 0.05) * a))

	_canvas.draw_colored_polygon(_chamfer_polygon(panel, 18.0, 18.0), Color(accent, 0.88 * a))
	_canvas.draw_colored_polygon(_chamfer_polygon(panel.grow(-3.0), 16.0, 16.0), Color(0.03, 0.04, 0.08, 0.96 * a))
	_canvas.draw_colored_polygon(_chamfer_polygon(Rect2(x - 16.0, top + 10.0, 548.0, 102.0), 10.0, 10.0), Color(accent, 0.16 * a))

	var portrait: Texture2D = guide.portrait
	if portrait:
		var side := minf(portrait.get_width(), portrait.get_height())
		var source := Rect2((portrait.get_width() - side) * 0.5, 0.0, side, side)
		var pr := Rect2(x, top + 16.0, 90.0, 90.0)
		_canvas.draw_rect(pr.grow(2.0), Color(accent, 0.85 * a), false, 2.0)
		_canvas.draw_texture_rect_region(portrait, pr, source, Color(Color.WHITE, a))

	_guide_text("P%d   /   GUIDA MOSSE" % (index + 1), x + 108.0, top + 46.0, 400.0, 18, Color.WHITE)
	_guide_text(str(guide.name).to_upper(), x + 108.0, top + 89.0, 400.0, 34, COLOR_TITLE)

	var y := top + 128.0
	var sections := ["combo"] if show_combos else ["special", "super"]
	for section in sections:
		var tint := COLOR_SUPER if section == "super" else accent
		var heading: String = "COMBO & SISTEMA" if section == "combo" else section.to_upper()
		_guide_text(heading, x, y + 22.0, 220.0, 20, Color.WHITE)
		_canvas.draw_rect(Rect2(x + (198.0 if section == "combo" else 112.0), y + 14.0, 515.0 - (198.0 if section == "combo" else 112.0), 2.0), Color(tint, 0.55 * a))
		y += 34.0
		for item in guide[section]:
			var tag := str(item.meta)
			var label_width := 340.0 if not tag.is_empty() else 515.0
			_guide_text(item.name, x, y + 22.0, label_width, 21, COLOR_TITLE)
			if not tag.is_empty():
				_guide_text(tag, x + label_width, y + 22.0, 515.0 - label_width, 15, Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT)
			_guide_commands(item.tokens, x, y + 32.0, guide.facing, true)
			y += 84.0 if show_combos else 92.0
			_canvas.draw_rect(Rect2(x, y - 8.0, 515.0, 1.0), Color(Color.WHITE, 0.12 * a))

	if not show_combos:
		_guide_text("Pugni  X / Y / RB      Calci  A / B / RT", x, top + 860.0, 515.0, 18, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_canvas.draw_rect(Rect2(x, top + 885.0, 515.0, 1.5), Color(accent, 0.55 * a))
	_guide_text("←    MOSTRA MOSSE    →" if show_combos else "←    MOSTRA COMBO    →", x, top + 926.0, 515.0, 21, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)

func _on_canvas_draw() -> void:
	if not open:
		return
	var view := _canvas.size
	if view.x <= 0.0 or view.y <= 0.0:
		return

	var a := fade_alpha
	# Dark atmospheric scrim over frozen arena
	_canvas.draw_rect(Rect2(Vector2.ZERO, view), Color(0.015, 0.02, 0.045, 0.72 * a))

	var vt := _view_transform()
	_canvas.draw_set_transform(vt.origin, 0.0, Vector2.ONE * vt.zoom)

	var box := _box_rect()
	var cut := 20.0
	# Soft dark drop shadow + outer neon glow
	for k in 4:
		var pad := 18.0 - k * 4.0
		_canvas.draw_colored_polygon(_chamfer_polygon(box.grow(pad), cut + pad * 0.4, cut + pad * 0.4), Color(0.0, 0.0, 0.0, (0.14 + k * 0.05) * a))
	for pair in [[14.0, 0.12], [6.0, 0.22]]:
		_canvas.draw_colored_polygon(_chamfer_polygon(box.grow(pair[0]), cut + pair[0] * 0.4, cut + pair[0] * 0.4), Color(COLOR_CENTER, pair[1] * a))

	# Chamfered border + dark body
	_canvas.draw_colored_polygon(_chamfer_polygon(box, cut, cut), Color(COLOR_CENTER, 0.90 * a))
	var inner := box.grow(-3.0)
	_canvas.draw_colored_polygon(_chamfer_polygon(inner, cut - 2.0, cut - 2.0), Color(0.03, 0.04, 0.08, 0.95 * a))

	# Center title
	var cx := VIRTUAL_SIZE.x * 0.5
	var t_px := 54
	var t_w := _font_extrabold.get_string_size("PAUSA", HORIZONTAL_ALIGNMENT_LEFT, -1, t_px).x
	_canvas.draw_string_outline(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 84.0), "PAUSA", HORIZONTAL_ALIGNMENT_LEFT, -1, t_px, 12, Color(COLOR_CENTER, 0.35 * a))
	_draw_text_shadow(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 84.0), "PAUSA", t_px, Color(COLOR_TITLE, a))

	# Subtitle (score & mode)
	var sub := "TRAINING"
	if stage and stage.fighters:
		var s = stage.fighters.sim
		if s.match_rules:
			sub = "KKK  %d - %d  SLAVE" % [s.wins[0], s.wins[1]]
		else:
			sub = "TRAINING  ·  P1: %s" % ("SLAVE" if stage.fighters.swapped else "KKK")
	var sub_sz := _font_semibold.get_string_size(sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 20)
	_draw_text_shadow(_font_semibold, Vector2(cx - sub_sz.x * 0.5, box.position.y + 124.0), sub, 20, Color(1.0, 1.0, 1.0, 0.90 * a))

	# Accent divider
	_canvas.draw_rect(Rect2(box.position.x + 54.0, box.position.y + 138.0, box.size.x - 108.0, 2.0), Color(COLOR_CENTER, 0.45 * a))

	# Menu option rows
	for i in PAUSE_OPTIONS.size():
		var r := _option_rect(i)
		var is_sel := (i == selected_idx)
		var is_hov := (i == hovered_idx)
		var st := StyleBoxFlat.new()
		st.set_corner_radius_all(6)
		st.set_border_width_all(2 if is_sel else 1)
		if is_sel:
			st.bg_color = Color(COLOR_CENTER, 0.24 * a)
			st.border_color = Color(COLOR_CENTER, 0.96 * a)
			st.shadow_color = Color(COLOR_CENTER, 0.35 * a)
			st.shadow_size = 12
		else:
			st.bg_color = Color(0.06, 0.08, 0.14, (0.92 if is_hov else 0.78) * a)
			st.border_color = Color(1.0, 1.0, 1.0, (0.38 if is_hov else 0.16) * a)
		_canvas.draw_style_box(st, r)

		var lbl := _option_label(i)
		var lbl_sz := _font_extrabold.get_string_size(lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 22)
		_draw_text_shadow(_font_extrabold, Vector2(r.position.x + (r.size.x - lbl_sz.x) * 0.5, r.position.y + r.size.y * 0.5 + 8.0), lbl, 22, Color(1.0, 1.0, 1.0, (1.0 if is_sel or is_hov else 0.84) * a))

	# Footer hints inside center modal
	var hint_y := box.end.y - 26.0
	var hint_x := box.position.x + 54.0
	_draw_hint_badge(Vector2(hint_x, hint_y), "A", COLOR_HINT_A, "Conferma", a)
	_draw_hint_badge(Vector2(hint_x + 178.0, hint_y), "B", COLOR_HINT_B, "Riprendi", a)
	_draw_text_shadow(_font_semibold, Vector2(hint_x + 345.0, hint_y - 0.5), "← → Combo / Mosse", 17, Color(1.0, 1.0, 1.0, 0.85 * a))

	# Side P1 (left, Green) and P2 (right, Red) Move & Combo Guides
	for i in guides.size():
		_draw_guide(i, guides[i])

	_canvas.draw_set_transform(Vector2.ZERO)
