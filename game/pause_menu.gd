extends Node2D
## Neon arcade 3-panel Pause Menu rendered inside `prepared` (under CRT pass),
## modeled after wedoo-fighters-godot's match_overlay_menu.gd with live
## mini-Fight VFX/shader move previews in the center panel.

const Fight = preload("res://fight.gd")
const VIRTUAL_SIZE := Vector2(1920.0, 1200.0)
const PORTRAITS := {
	"KKK": preload("res://generated/portrait-kkk.png"),
	"Slave": preload("res://generated/portrait-slave.png"),
	"Nazy": preload("res://generated/portrait-nazy.png")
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
	{"id": "preview", "label": "ANTEPRIMA MOSSE"},
	{"id": "restart", "label": "RIAVVIA MATCH"},
	{"id": "mode", "label": "MODALITA"},
	{"id": "swap", "label": "SCAMBIA P1 / P2"},
	{"id": "mute", "label": "AUDIO"},
	{"id": "home", "label": "MENU PRINCIPALE"}
]

const FIGHTER_GUIDES := {
	"KKK": {
		"special": [
			{"name": "Purification", "clip": "Purification", "tokens": ["↓", "↘", "→", "+", "X/Y/RB"], "meta": "PROIETTILE", "meter": 0, "desc": "Lancia una sfera di fuoco che attraversa l'arena. La velocita scala con la forza del pugno."},
			{"name": "Hellfire", "clip": "Hellfire", "tokens": ["↓", "↙", "←", "+", "X/Y/RB"], "meta": "ANTI-AIR", "meter": 0, "desc": "Colonna di fiamme verticale che lancia in aria l'avversario. Ottima come anti-air o chiusura combo."},
			{"name": "Spectral March", "clip": "SpectralMarch", "tokens": ["↓", "↘", "→", "+", "A/B/RT"], "meta": "TELETRASPORTO", "meter": 0, "desc": "Svanisce nel fumo attraversando l'avversario con invulnerabilita temporanea."},
			{"name": "Phantom Kick", "clip": "PhantomKick", "tokens": ["A/B/RT"], "meta": "IN MARCH", "meter": 0, "desc": "Calcio a sorpresa in uscita da Spectral March con forte knockback."}
		],
		"super": [
			{"name": "Inferno", "clip": "Inferno", "tokens": ["↓", "↘", "→", "+", "X", "+", "Y"], "meta": "1 BARRA", "meter": 100, "desc": "Concentra una sfera infuocata e scatena una colonna di fuoco ad alto danno."},
			{"name": "Judgment Day", "clip": "JudgmentDay", "tokens": ["↓", "↘", "→", "+", "A", "+", "B"], "meta": "2 BARRE", "meter": 200, "desc": "Tempesta di colonne infuocate su tutta l'arena con danno potenziato (+35%)."},
			{"name": "Burning Cross", "clip": "BurningCross", "tokens": ["↓", "↘", "→", "+", "Y", "+", "RB"], "meta": "3 BARRE", "meter": 300, "desc": "Super cinematica definitiva da 4 colpi devastanti (richiede barra Super LV3)."}
		],
		"combo": [
			{"name": "Catena Fiamma", "clip": "Combo_KKK_Purif", "tokens": ["X", "SEP", "Y", "SEP", "RB", "SEP", "↓", "↘", "→", "+", "Y"], "meta": "4 HITS", "meter": 0, "desc": "Catena base X › Y › RB cancellata in Purification per 4 colpi puliti."},
			{"name": "Bassa Infernale", "clip": "Combo_KKK_LowHell", "tokens": ["↓", "+", "B", "SEP", "↓", "↙", "←", "+", "Y"], "meta": "2 HITS · LAUNCH", "meter": 0, "desc": "Calcio basso accovacciato cancellato in Hellfire per aprire la guardia bassa e lanciare."},
			{"name": "Fiamma → Inferno", "clip": "Combo_KKK_LV1", "tokens": ["X", "SEP", "Y", "SEP", "RB", "SEP", "↓", "↘", "→", "+", "X", "+", "Y"], "meta": "SUPER LV1", "meter": 100, "desc": "Catena X › Y › RB cancellata direttamente nella Super LV1 Inferno."},
			{"name": "Hellfire → Judgment", "clip": "Combo_KKK_LV2", "tokens": ["↓", "+", "B", "SEP", "↓", "↙", "←", "+", "Y", "SEP", "↓", "↘", "→", "+", "A", "+", "B"], "meta": "SUPER LV2", "meter": 200, "desc": "Calcio basso › Hellfire cancellato in Super LV2 Judgment Day."},
			{"name": "Giudizio Finale", "clip": "Combo_KKK_LV3", "tokens": ["↓", "+", "B", "SEP", "↓", "↙", "←", "+", "Y", "SEP", "↓", "↘", "→", "+", "Y", "+", "RB"], "meta": "SUPER LV3", "meter": 300, "desc": "Calcio basso › Hellfire cancellato nella Super cinematica LV3 Burning Cross."},
			{"name": "Fracture Shatter", "clip": "DriveImpact", "tokens": ["LB", "o", "RB", "+", "RT"], "meta": "ARMOR · 1 CELLA", "meter": 0, "desc": "Colpo corazzato (assorbe 2 colpi). Su guardia infligge GUARD BREAK!"},
			{"name": "Fracture Surge", "clip": "DashForward", "tokens": ["LT", "o", "Y", "+", "B", "SEP", "→", "→"], "meta": "1 / 3 CELLE", "meter": 0, "desc": "Tieni LT o Y+B e premi avanti due volte. Senza Deflect esegui uno scatto normale."},
			{"name": "Deflect / Throw", "clip": "Block", "tokens": ["LT", "o", "Y", "+", "B", "SEP", "X", "+", "A"], "meta": "PARRY · PRESA", "meter": 0, "desc": "LT o Y+B per Deflect. Premi appena prima del colpo per Perfect Deflect. X+A per la presa."}
		]
	},
	"Slave": {
		"special": [
			{"name": "Chain Hook", "clip": "ChainHook", "tokens": ["↓", "↘", "→", "+", "X/Y/RB"], "meta": "AGGANCIAMENTO", "meter": 0, "desc": "Lancia la catena pesante a lunga distanza, agganciando e trascinando l'avversario."},
			{"name": "Chain Uppercut", "clip": "ChainUppercut", "tokens": ["→", "+", "X/Y/RB"], "meta": "SU HOOK", "meter": 0, "desc": "Montante di catena eseguibile dopo l'aggancio di Chain Hook. Lancia in aria per juggle."},
			{"name": "Iron Cyclone", "clip": "IronCyclone", "tokens": ["↓", "↙", "←", "+", "X/Y/RB"], "meta": "LAUNCH", "meter": 0, "desc": "Vortice di catene ravvicinato che respinge e lancia l'avversario."},
			{"name": "Ground Breaker", "clip": "GroundBreaker", "tokens": ["↓", "↘", "→", "+", "A/B/RT"], "meta": "LOW", "meter": 0, "desc": "Schianto a terra con onda d'urto: colpisce basso, va parato accovacciati."}
		],
		"super": [
			{"name": "Iron Barrage", "clip": "IronBarrage", "tokens": ["↓", "↘", "→", "+", "X", "+", "Y"], "meta": "1 BARRA", "meter": 100, "desc": "Raffica velocissima di frustate di catena in avanti con onde d'urto."},
			{"name": "Tempest", "clip": "Tempest", "tokens": ["↓", "↘", "→", "+", "A", "+", "B"], "meta": "2 BARRE", "meter": 200, "desc": "Ciclone potenziato di catene con multi-hit e lancio finale (+35% danno)."},
			{"name": "Unchained", "clip": "Unchained", "tokens": ["↓", "↘", "→", "+", "Y", "+", "RB"], "meta": "3 BARRE", "meter": 300, "desc": "Super cinematica definitiva da 10 colpi devastanti (richiede barra Super LV3)."}
		],
		"combo": [
			{"name": "Gancio & Montante", "clip": "Combo_Slave_Hook", "tokens": ["X", "SEP", "Y", "SEP", "↓", "↘", "→", "+", "RB", "SEP", "X"], "meta": "4 HITS", "meter": 0, "desc": "Catena X › Y cancellata in Chain Hook + Chain Uppercut per 4 colpi."},
			{"name": "Ciclone Basso", "clip": "Combo_Slave_LowCyc", "tokens": ["↓", "+", "Y", "SEP", "↓", "↙", "←", "+", "Y"], "meta": "2 HITS · LAUNCH", "meter": 0, "desc": "Pugno medio accovacciato cancellato in Iron Cyclone con lancio finale."},
			{"name": "Catena → Barrage", "clip": "Combo_Slave_LV1", "tokens": ["X", "SEP", "Y", "SEP", "RB", "SEP", "↓", "↘", "→", "+", "X", "+", "Y"], "meta": "SUPER LV1", "meter": 100, "desc": "Catena X › Y › RB cancellata direttamente nella Super LV1 Iron Barrage."},
			{"name": "Ciclone → Tempest", "clip": "Combo_Slave_LV2", "tokens": ["↓", "+", "Y", "SEP", "↓", "↙", "←", "+", "Y", "SEP", "↓", "↘", "→", "+", "A", "+", "B"], "meta": "SUPER LV2", "meter": 200, "desc": "Pugno medio basso › Iron Cyclone cancellato in Super LV2 Tempest."},
			{"name": "Catene Spezzate", "clip": "Combo_Slave_LV3", "tokens": ["↓", "+", "Y", "SEP", "↓", "↙", "←", "+", "Y", "SEP", "↓", "↘", "→", "+", "Y", "+", "RB"], "meta": "SUPER LV3", "meter": 300, "desc": "Pugno medio basso › Iron Cyclone cancellato nella Super cinematica LV3 Unchained."},
			{"name": "Fracture Shatter", "clip": "DriveImpact", "tokens": ["LB", "o", "RB", "+", "RT"], "meta": "ARMOR · 1 CELLA", "meter": 0, "desc": "Colpo corazzato (assorbe 2 colpi). Su guardia infligge GUARD BREAK!"},
			{"name": "Fracture Surge", "clip": "DashForward", "tokens": ["LT", "o", "Y", "+", "B", "SEP", "→", "→"], "meta": "1 / 3 CELLE", "meter": 0, "desc": "Tieni LT o Y+B e premi avanti due volte. Senza Deflect esegui uno scatto normale."},
			{"name": "Deflect / Throw", "clip": "Throw", "tokens": ["LT", "o", "Y", "+", "B", "SEP", "X", "+", "A"], "meta": "PARRY · PRESA", "meter": 0, "desc": "LT o Y+B per Deflect. Premi appena prima del colpo per Perfect Deflect. X+A per la presa."}
		]
	}
}

var stage
var open := false
var preview_mode := false
var preview_side := 0
var preview_row := 0
var show_combos := false
var selected_idx := 0
var hovered_idx := -1
var fade_alpha := 0.0
var stick_cooldown := 0.0
var guides: Array[Dictionary] = []
var tutorial := false

var _font_semibold: SystemFont
var _font_extrabold: SystemFont

# Live mini-Fight preview engine (runs inside the center modal, under CRT!)
var preview_clip: Control
var preview_stage: Node2D
var preview_sim
var preview_fx
var preview_sparks
var preview_cinema
var preview_sprites = []
var preview_echoes = []
var preview_rush_frames = []
var preview_queue: Array = []
var preview_accum := 0.0
var preview_tick := 0
var preview_key := ""

func _ready() -> void:
	z_index = 10
	visible = false

	_font_semibold = SystemFont.new()
	_font_semibold.font_names = PackedStringArray(["Bahnschrift", "Segoe UI", "Arial"])
	_font_semibold.font_weight = 600
	_font_semibold.oversampling = 2.0

	_font_extrabold = SystemFont.new()
	_font_extrabold.font_names = PackedStringArray(["Bahnschrift", "Impact", "Segoe UI"])
	_font_extrabold.font_weight = 800
	_font_extrabold.oversampling = 2.0

	preview_clip = Control.new()
	preview_clip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	preview_clip.clip_contents = true
	preview_clip.z_index = 6
	preview_clip.visible = false
	add_child(preview_clip)

	preview_stage = Node2D.new()
	preview_clip.add_child(preview_stage)

func toggle() -> void:
	if open:
		close_menu()
	else:
		open_menu()

func ui_sound(key):
	get_node("/root/AudioDirector").cue(key)

func open_menu() -> void:
	if get_node("/root/ToolsMenu").mode!="guide": ui_sound("pause")
	tutorial = false
	guides.clear()
	show_combos = false
	preview_mode = false
	preview_side = _human_side()
	preview_row = 0
	preview_key = ""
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
	if stage and stage.display and stage.display.material:
		stage.display.material.set_shader_parameter("paused", true)
	queue_redraw()

func close_menu() -> void:
	ui_sound("resume")
	if get_node("/root/ToolsMenu").mode=="guide":
		get_node("/root/ToolsMenu").go_home.call_deferred()
		return
	guides.clear()
	open = false
	visible = false
	preview_mode = false
	preview_clip.visible = false
	hovered_idx = -1
	fade_alpha = 0.0
	if stage and stage.display and stage.display.material:
		stage.display.material.set_shader_parameter("paused", false)
	if stage and stage.fighters:
		stage.fighters.set_physics_process(true)

func ensure_preview_sim() -> void:
	if preview_sim != null:
		return
	preview_sim = Fight.new(256)
	preview_sim.training_mode = true
	preview_fx = preload("res://special_fx.gd").new()
	preview_fx.sim = preview_sim
	preview_fx.z_index = 1
	preview_stage.add_child(preview_fx)
	preview_sparks = preload("res://punch_fx.gd").new()
	preview_sparks.z_index = 2
	preview_stage.add_child(preview_sparks)
	preview_cinema = preload("res://cinema.gd").new()
	preview_cinema.z_index = 3
	preview_clip.add_child(preview_cinema)
	var fighter_shader = preload("res://cotton/fighter.gdshader")
	for i in 2:
		var sp = Sprite2D.new()
		sp.region_enabled = true
		sp.z_index = 0 if i == 0 else -1
		var mat = ShaderMaterial.new()
		mat.shader = fighter_shader
		mat.set_shader_parameter("night", false)
		mat.set_shader_parameter("side", -0.85)
		mat.set_shader_parameter("key", Vector3(0.92, 0.74, 0.48))
		sp.material = mat
		preview_stage.add_child(sp)
		preview_sprites.append(sp)
	var echo_shader = preload("res://cotton/rush_echo.gdshader")
	for j in 3:
		var ec = Sprite2D.new()
		ec.region_enabled = true
		ec.z_index = -3 - j
		var emat = ShaderMaterial.new()
		emat.shader = echo_shader
		ec.material = emat
		ec.visible = false
		preview_stage.add_child(ec)
		preview_echoes.append(ec)

func _guide_flat_items(side: int) -> Array:
	if side < 0 or side >= guides.size():
		return []
	var g := guides[side]
	if show_combos:
		return g["combo"]
	var out: Array = []
	for it in g["special"]:
		out.append(it)
	for it in g["super"]:
		out.append(it)
	return out

func _current_preview_item() -> Dictionary:
	var list := _guide_flat_items(preview_side)
	if list.is_empty():
		return {}
	preview_row = clampi(preview_row, 0, list.size() - 1)
	return list[preview_row]

func enter_preview(side: int = -1, row: int = -1) -> void:
	ensure_preview_sim()
	if side >= 0:
		preview_side = clampi(side, 0, 1)
	if row >= 0:
		preview_row = row
	preview_mode = true
	preview_key = ""
	queue_redraw()

func _process(delta: float) -> void:
	if not open:
		return
	fade_alpha = minf(1.0, fade_alpha + delta / 0.16)
	if tutorial:
		queue_redraw()
		return
	stick_cooldown = maxf(0.0, stick_cooldown - delta)
	if stick_cooldown <= 0.0:
		for device in get_node("/root/ToolsMenu").pads.devices:
			if device<0: continue
			var sy = Input.get_joy_axis(device, JOY_AXIS_LEFT_Y)
			var sx = Input.get_joy_axis(device, JOY_AXIS_LEFT_X)
			if absf(sy) > 0.65:
				_move_vertical(1 if sy > 0.0 else -1)
				stick_cooldown = 0.18
			elif absf(sx) > 0.65:
				_move_horizontal(1 if sx > 0.0 else -1)
				stick_cooldown = 0.22
			if stick_cooldown>0: break
	if preview_mode:
		preview_accum += delta
		var steps := 0
		while preview_accum >= 1.0 / 60.0 and steps < 3:
			preview_accum -= 1.0 / 60.0
			step_preview_sim()
			steps += 1
		update_preview_visuals()
	else:
		preview_clip.visible = false
	queue_redraw()

func _move_vertical(dir: int) -> void:
	ui_sound("cursor")
	if preview_mode:
		var list := _guide_flat_items(preview_side)
		if not list.is_empty():
			preview_row = posmod(preview_row + dir, list.size())
			preview_key = ""
	else:
		selected_idx = posmod(selected_idx + dir, PAUSE_OPTIONS.size())
	queue_redraw()

func _move_horizontal(dir: int) -> void:
	ui_sound("cursor")
	if preview_mode:
		preview_side = 1 - preview_side
		var list := _guide_flat_items(preview_side)
		preview_row = clampi(preview_row, 0, maxi(0, list.size() - 1))
		preview_key = ""
	else:
		show_combos = not show_combos
	queue_redraw()

func _viewport_size() -> Vector2:
	var vp := get_viewport()
	return vp.get_visible_rect().size if vp else Vector2(1280.0, 720.0)

func _view_transform() -> Dictionary:
	var view := _viewport_size()
	var zoom := minf(view.x / VIRTUAL_SIZE.x, view.y / VIRTUAL_SIZE.y)
	var origin := (view - VIRTUAL_SIZE * zoom) * 0.5
	return {"zoom": zoom, "origin": origin}

func _to_virtual(screen_pos: Vector2) -> Vector2:
	var win_sz := get_tree().root.get_visible_rect().size if is_inside_tree() else _viewport_size()
	var prep_sz := _viewport_size()
	var mapped := Vector2(screen_pos.x * prep_sz.x / maxf(1.0, win_sz.x), screen_pos.y * prep_sz.y / maxf(1.0, win_sz.y))
	var vt := _view_transform()
	return (mapped - vt.origin) / maxf(0.0001, vt.zoom)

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
	var h := 790.0 if preview_mode else (238.0 + float(PAUSE_OPTIONS.size()) * 76.0)
	return Rect2((VIRTUAL_SIZE.x - w) * 0.5, (VIRTUAL_SIZE.y - h) * 0.5, w, h)

func _option_rect(index: int) -> Rect2:
	var box := _box_rect()
	var top := box.position.y + 158.0
	return Rect2(box.position.x + 54.0, top + float(index) * 76.0, box.size.x - 108.0, 62.0)

func _guide_rect(index: int) -> Rect2:
	return Rect2(40.0 if index == 0 else 1312.0, 124.0, 568.0, 952.0)

func _guide_row_rects(index: int) -> Array:
	var panel := _guide_rect(index)
	var x := panel.position.x + 26.0
	var y := panel.position.y + 128.0
	var rects: Array = []
	var sections := ["combo"] if show_combos else ["special", "super"]
	var g := guides[index]
	for section in sections:
		y += 34.0
		var step := 84.0 if show_combos else 92.0
		for _item in g[section]:
			rects.append(Rect2(x - 6.0, y - 4.0, 527.0, step - 6.0))
			y += step
	return rects

func _option_label(index: int) -> String:
	var opt: Dictionary = PAUSE_OPTIONS[index]
	var id: String = opt["id"]
	if id == "mode" and stage and stage.fighters:
		return "MODALITA: %s" % ("MATCH" if stage.fighters.sim.match_rules else "TRAINING")
	if id == "swap" and stage and stage.fighters:
		return "SCAMBIA P1/P2 (P1: %s)" % stage.fighters.sim.fighters[int(stage.fighters.swapped)].id.to_upper()
	if id == "mute" and stage:
		return "AUDIO: %s" % ("MUTO" if stage.muted else "ATTIVO")
	return opt["label"]

func _human_side() -> int:
	if not stage or not stage.fighters: return 0
	var player=1 if get_node("/root/ToolsMenu").cpu_slot==0 else 0
	return 1-player if stage.fighters.swapped else player

func _execute_option(index: int) -> void:
	var id: String = PAUSE_OPTIONS[index]["id"]
	if id not in ["resume","restart"]: ui_sound("confirm")
	if id == "resume":
		close_menu()
	elif id == "preview":
		enter_preview(_human_side(), 0)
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
		queue_redraw()
	elif id == "swap":
		if stage and stage.fighters:
			stage.fighters.swap_controls()
			stage.update_shortcuts()
		queue_redraw()
	elif id == "home":
		get_node("/root/ToolsMenu").go_home.call_deferred()
	elif id == "mute":
		if stage:
			stage.set_mute(not stage.muted)
		queue_redraw()

func handle_input(event: InputEvent) -> bool:
	if not open:
		return false
	if event.is_pressed() and not event.is_echo():
		var toggle: bool = (event is InputEventKey and event.keycode==KEY_T) or (event is InputEventJoypadButton and event.button_index==JOY_BUTTON_RIGHT_STICK)
		if toggle or (tutorial and (event is InputEventKey or event is InputEventJoypadButton or event is InputEventMouseButton)):
			ui_sound("back" if tutorial else "confirm")
			tutorial = not tutorial
			preview_clip.visible = false
			queue_redraw()
			return true
	if tutorial: return true
	if event is InputEventMouseMotion:
		var pt := _to_virtual(event.position)
		hovered_idx = -1
		if not preview_mode:
			for i in PAUSE_OPTIONS.size():
				if _option_rect(i).has_point(pt):
					hovered_idx = i
					selected_idx = i
					queue_redraw()
					break
		return true
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and preview_mode:
			_move_vertical(-1)
			return true
		if event.button_index == MOUSE_BUTTON_WHEEL_DOWN and preview_mode:
			_move_vertical(1)
			return true
		if event.button_index == MOUSE_BUTTON_LEFT:
			var pt := _to_virtual(event.position)
			for i in guides.size():
				var panel := _guide_rect(i)
				if panel.has_point(pt):
					if pt.y >= panel.position.y + 885.0:
						show_combos = not show_combos
						preview_row = 0
						preview_key = ""
						queue_redraw()
						return true
					var rows := _guide_row_rects(i)
					for r_idx in rows.size():
						if rows[r_idx].has_point(pt):
							enter_preview(i, r_idx)
							return true
			if not preview_mode:
				for i in PAUSE_OPTIONS.size():
					if _option_rect(i).has_point(pt):
						selected_idx = i
						_execute_option(i)
						return true
			elif _box_rect().has_point(pt):
				preview_key = ""
				return true
		return true

	if not event.is_pressed() or event.is_echo():
		return true

	var v_dir := 0
	var h_dir := 0
	var accept := false
	var back := false
	var start_close := false
	var toggle_combos := false

	if event is InputEventKey:
		match event.keycode:
			KEY_UP, KEY_W: v_dir = -1
			KEY_DOWN, KEY_S: v_dir = 1
			KEY_LEFT, KEY_A: h_dir = -1
			KEY_RIGHT, KEY_D: h_dir = 1
			KEY_TAB, KEY_Q, KEY_E: toggle_combos = true
			KEY_ENTER, KEY_KP_ENTER, KEY_SPACE: accept = true
			KEY_ESCAPE, KEY_BACKSPACE: back = true
	elif event is InputEventJoypadButton:
		match event.button_index:
			JOY_BUTTON_DPAD_UP: v_dir = -1
			JOY_BUTTON_DPAD_DOWN: v_dir = 1
			JOY_BUTTON_DPAD_LEFT: h_dir = -1
			JOY_BUTTON_DPAD_RIGHT: h_dir = 1
			JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER, JOY_BUTTON_X: toggle_combos = true
			JOY_BUTTON_Y:
				if not preview_mode:
					enter_preview()
				else:
					toggle_combos = true
				return true
			JOY_BUTTON_A: accept = true
			JOY_BUTTON_B: back = true
			JOY_BUTTON_START: start_close = true

	if start_close:
		close_menu()
		return true
	if toggle_combos:
		ui_sound("cursor")
		show_combos = not show_combos
		preview_row = 0
		preview_key = ""
		queue_redraw()
		return true
	if back:
		if get_node("/root/ToolsMenu").mode=="guide":
			close_menu()
		elif preview_mode:
			ui_sound("back")
			preview_mode = false
			preview_clip.visible = false
			queue_redraw()
		else:
			close_menu()
		return true
	if v_dir != 0:
		_move_vertical(v_dir)
		return true
	if h_dir != 0:
		_move_horizontal(h_dir)
		return true
	if accept:
		if preview_mode:
			ui_sound("confirm")
			preview_key = ""
		else:
			_execute_option(selected_idx)
		return true
	return true

# ── Live Mini-Fight Preview Engine ────────────────────────────────────────────

func reset_preview_for_move(fid: String, mv: Dictionary) -> void:
	ensure_preview_sim()
	preview_sim.match_rules = false
	preview_sim.reset()
	preview_sparks.clear()
	preview_fx.shockwaves.clear()
	preview_fx.barrage_slashes.clear()
	preview_fx.embers.clear()
	preview_fx.last_tick = -1
	preview_rush_frames.clear()
	preview_queue.clear()
	preview_tick = 0
	preview_accum = 0.0

	var ai := 0 if fid == "KKK" else 1
	var di := 1 - ai
	var atk = preview_sim.fighters[ai]
	var def = preview_sim.fighters[di]
	var clip_name: String = mv.get("clip", "Idle")
	var close_moves := ["Hellfire", "IronCyclone", "DriveImpact", "Block", "CrouchingHeavyPunch", "CrouchingHeavyKick", "StandingMediumPunch", "Throw", "BurningCross", "Unchained"]
	var dist := 148 if (clip_name in close_moves or clip_name.begins_with("Combo_")) else (290 if clip_name in ["Purification", "ChainHook", "ChainUppercut"] else 235)
	if clip_name == "Throw":
		dist = 138
	elif clip_name in ["BurningCross", "Unchained"]:
		dist = 165
	elif clip_name.begins_with("Combo_"):
		dist = 118
	atk.x = 640 - dist / 2
	def.x = 640 + dist / 2
	atk.face = 1
	def.face = -1
	atk.meter = 300.0
	atk.drive = Fight.Drive.MAXIMUM
	def.drive = Fight.Drive.MAXIMUM

func preview_inputs(fid: String, mv: Dictionary, t: int) -> Array:
	var ai := 0 if fid == "KKK" else 1
	var a := 0
	var d := 0
	var clip_name: String = mv.get("clip", "Idle")
	if clip_name == "Throw":
		if t == 2: a = Fight.PUNCH | Fight.LIGHT_KICK
	elif clip_name == "Block":
		if t == 1: d = Fight.HEAVY
		if t >= 12 and t <= 28: a = Fight.PARRY
	elif clip_name == "DriveImpact":
		if t == 2: a = Fight.DRIVE
	elif clip_name == "DashForward":
		if t == 1 or t == 4: a = Fight.RIGHT
		if t <= 4: a |= Fight.DEFLECT
	elif clip_name == "CrouchingHeavyPunch":
		if t == 1: d = Fight.JUMP
		if t >= 8 and t <= 24: a = Fight.DOWN
		if t == 12: a |= Fight.HEAVY
	elif clip_name == "CrouchingHeavyKick":
		if t >= 2 and t <= 12: a = Fight.DOWN
		if t == 3: a |= Fight.HEAVY_KICK
	elif clip_name == "StandingMediumPunch":
		if t == 2: a = Fight.PUNCH
		elif t == 11: a = Fight.MEDIUM
		elif t == 22: a = Fight.HEAVY
	elif clip_name == "Purification":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.MEDIUM
	elif clip_name == "Hellfire":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.LEFT
		elif t == 3: a = Fight.LEFT | Fight.HEAVY
	elif clip_name == "SpectralMarch":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.MEDIUM_KICK
	elif clip_name == "PhantomKick":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.MEDIUM_KICK
		elif t == 22: a = Fight.HEAVY_KICK
	elif clip_name == "ChainHook":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.MEDIUM
	elif clip_name == "ChainUppercut":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.MEDIUM
		elif t >= 26 and t <= 36: a = Fight.RIGHT | Fight.HEAVY
	elif clip_name == "IronCyclone":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.LEFT
		elif t == 3: a = Fight.LEFT | Fight.HEAVY
	elif clip_name == "GroundBreaker":
		if t == 1: a = Fight.DOWN
		elif t == 2: a = Fight.DOWN | Fight.RIGHT
		elif t == 3: a = Fight.RIGHT | Fight.HEAVY_KICK
	elif clip_name in Fight.RULES[fid].SUPER_NAMES and t>=1 and t<=3:
		var level = Fight.RULES[fid].SUPER_NAMES.find(clip_name)
		a = Fight.super_sequence(1,Fight.SUPER_CHORDS[level])[t-1]
	return [a, d] if ai == 0 else [d, a]

func step_preview_sim() -> void:
	if not open or not preview_mode or stage == null or stage.fighters == null:
		return
	var mv := _current_preview_item()
	if mv.is_empty():
		return
	var fid: String = guides[preview_side]["id"]
	var key := fid + "/" + str(mv.name)
	if key != preview_key:
		preview_key = key
		reset_preview_for_move(fid, mv)
	var ins := preview_inputs(fid, mv, preview_tick)
	var clip_n: String = mv.get("clip", "")
	var ai := 0 if fid == "KKK" else 1
	if clip_n.begins_with("Combo_"):
		var btn := 0
		if preview_tick == 2:
			if clip_n in ["Combo_KKK_LowHell", "Combo_KKK_LV2", "Combo_KKK_LV3"]:
				btn = Fight.DOWN | Fight.MEDIUM_KICK
			elif clip_n in ["Combo_Slave_LowCyc", "Combo_Slave_LV2", "Combo_Slave_LV3"]:
				btn = Fight.DOWN | Fight.MEDIUM
			else:
				btn = Fight.PUNCH
		elif not preview_queue.is_empty():
			btn = preview_queue.pop_front()
		ins = [btn, 0] if ai == 0 else [0, btn]
	preview_sim.step(ins[0], ins[1])
	if clip_n.begins_with("Combo_") and not preview_sim.impacts.is_empty():
		var atk_f = preview_sim.fighters[ai]
		var h: int = atk_f.hits
		match clip_n:
			"Combo_KKK_Purif":
				if h == 1: preview_queue = [Fight.MEDIUM]
				elif h == 2: preview_queue = [Fight.HEAVY]
				elif h == 3: preview_queue = [Fight.DOWN, Fight.RIGHT | Fight.MEDIUM]
			"Combo_KKK_LowHell":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
			"Combo_KKK_LV1":
				if h == 1: preview_queue = [Fight.MEDIUM]
				elif h == 2: preview_queue = [Fight.HEAVY]
				elif h == 3: preview_queue = Fight.super_sequence(1,Fight.SUPER_ONE)
			"Combo_KKK_LV2":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
				elif h == 2: preview_queue = Fight.super_sequence(1,Fight.SUPER_TWO)
			"Combo_KKK_LV3":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
				elif h == 2: preview_queue = Fight.super_sequence(1,Fight.SUPER_THREE)
			"Combo_Slave_Hook":
				if h == 1: preview_queue = [Fight.MEDIUM]
				elif h == 2: preview_queue = [Fight.DOWN, Fight.RIGHT | Fight.HEAVY]
				elif h == 3: preview_queue = [Fight.PUNCH]
			"Combo_Slave_LowCyc":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
			"Combo_Slave_LV1":
				if h == 1: preview_queue = [Fight.MEDIUM]
				elif h == 2: preview_queue = [Fight.HEAVY]
				elif h == 3: preview_queue = Fight.super_sequence(1,Fight.SUPER_ONE)
			"Combo_Slave_LV2":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
				elif h == 2: preview_queue = Fight.super_sequence(1,Fight.SUPER_TWO)
			"Combo_Slave_LV3":
				if h == 1: preview_queue = [Fight.DOWN, Fight.LEFT | Fight.MEDIUM]
				elif h == 2: preview_queue = Fight.super_sequence(1,Fight.SUPER_THREE)
	if preview_sim.charge > 6:
		preview_sim.charge = 6
	preview_fx.record_super_impacts(preview_sim.impacts)
	preview_sparks.advance(preview_sim.impacts, preview_sim.dust_events)
	var atk = preview_sim.fighters[ai]
	if atk.rush:
		var r = preview_sim.boxes.pose(preview_sim.clip(atk), atk.age).region
		preview_rush_frames.append({"age": atk.age, "x": atk.x, "texture": preview_sim.clip(atk).texture, "rect": Rect2(r[0], r[1], r[2], r[3])})
		if preview_rush_frames.size() > 7:
			preview_rush_frames.pop_front()
	else:
		preview_rush_frames.clear()
	preview_tick += 1
	var max_ticks := 340 if (clip_n in ["BurningCross", "Unchained", "Combo_KKK_LV3", "Combo_Slave_LV3"]) else (165 if int(mv.get("meter", 0)) > 0 else 115)
	if preview_tick >= max_ticks:
		reset_preview_for_move(fid, mv)

func update_preview_visuals() -> void:
	if not open or not preview_mode or stage == null or stage.fighters == null:
		preview_clip.visible = false
		return
	var mv := _current_preview_item()
	if mv.is_empty():
		preview_clip.visible = false
		return
	var fid: String = guides[preview_side]["id"]
	var key := fid + "/" + str(mv.name)
	if key != preview_key:
		preview_key = key
		reset_preview_for_move(fid, mv)
		for _k in 4:
			step_preview_sim()

	var vt := _view_transform()
	var box := _box_rect()
	var v_rect := Rect2(box.position.x + 30.0, box.position.y + 150.0, box.size.x - 60.0, 340.0)
	preview_clip.position = vt.origin + v_rect.position * vt.zoom
	preview_clip.size = v_rect.size * vt.zoom
	preview_clip.visible = true

	var sc := (preview_clip.size.y * 0.86) / 380.0
	preview_stage.position = Vector2(preview_clip.size.x * 0.5, preview_clip.size.y - 24.0 * vt.zoom)
	preview_stage.scale = Vector2(sc, sc)

	var flame = preview_fx.update_fire()
	var ai := 0 if fid == "KKK" else 1
	for i in 2:
		var f = preview_sim.fighters[i]
		var sp = preview_sprites[i]
		var clip = preview_sim.clip(f)
		var frame = preview_sim.boxes.pose(clip, f.age)
		if preview_sim.throws.owner < 0 and f.throw_tick >= 0:
			if i == 0 or f.throw_landed:
				frame = preview_sim.throws.pose(preview_sim, i)
		if preview_sim.throws.owner >= 0:
			frame = preview_sim.throws.pose(preview_sim, i)
		var path = frame.get("texture", clip.texture)
		if not stage.fighters.sheets.has(path):
			path = clip.texture
		if not stage.fighters.sheets.has(path):
			sp.visible = false
			continue
		var r = frame.region
		var src = Rect2(r[0], r[1], r[2], r[3])
		var frame_y = frame.get("offset_y", 0.0) * (2.0 / 3.0)
		var prone := 0.0
		match f.action:
			"SweepKnockdown": prone = smoothstep(21.0, 33.0, frame.frame)
			"AirHurt": prone = smoothstep(22.0, 32.0, frame.frame) if f.y == 0 else 0.0
			"HeavyKnockback": prone = smoothstep(28.0, 40.0, frame.frame)
			"Grounded": prone = 1.0
		var off_y = frame_y + (prone * 33.0 if f.id == "Slave" else 0.0)
		var facing = f.face
		if frame.get("texture", "") in [preview_sim.throws.BACK_SHEET, preview_sim.throws.SWING]:
			if preview_sim.throws.owner >= 0: facing = preview_sim.throws.direction
			elif f.throw_landed: facing = -f.face
		sp.texture = stage.fighters.sheets[path]
		var cut = preview_fx.hook_cut(f, frame.frame)
		sp.offset.x = (cut - 768.0) / 3.0
		if cut < 768: src.size.x = cut
		sp.region_rect = Rect2(src.position * (2.0 / 3.0), src.size * (2.0 / 3.0))
		sp.position = Vector2(f.x - 640.0, -(f.y + (156.0 - off_y) * 1.11))
		sp.scale = Vector2(facing, 1.0) * 1.11
		sp.z_index = 0 if i == ai else -1
		var alpha_def := 0.72 if i != ai else 1.0
		sp.modulate = Color(1.0, 1.0, 1.0, (1.0 - 0.91 * f.veil) * alpha_def * fade_alpha)
		sp.material.set_shader_parameter("frame_y", frame_y)
		sp.material.set_shader_parameter("facing", float(facing))
		sp.material.set_shader_parameter("grounded", f.y == 0)
		sp.material.set_shader_parameter("flame", flame)
		var energy = Fight.Drive.surge_energy(preview_sim, f) if i == ai and preview_rush_frames.size() > 0 else 0.0
		sp.material.set_shader_parameter("rush", energy)
		sp.visible = true

	var atk = preview_sim.fighters[ai]
	var e_energy = Fight.Drive.surge_energy(preview_sim, atk) if preview_rush_frames.size() > 0 else 0.0
	for j in 3:
		var ec = preview_echoes[j]
		var idx = preview_rush_frames.size() - 3 - 2 * j
		ec.visible = e_energy > 0.0 and idx >= 0
		if ec.visible:
			var past = preview_rush_frames[idx]
			ec.texture = stage.fighters.sheets[past.texture]
			ec.region_rect = Rect2(past.rect.position * (2.0 / 3.0), past.rect.size * (2.0 / 3.0))
			ec.scale = preview_sprites[ai].scale
			var dx = past.x - atk.x
			ec.position = preview_sprites[ai].position + Vector2(dx, 0.0)
			ec.modulate.a = e_energy * (0.58 - 0.15 * j) * fade_alpha

	preview_fx.update_chain(preview_sim.fighters[1], preview_sprites[1].material)
	preview_fx.queue_redraw()
	update_preview_cinema()

func update_preview_cinema() -> void:
	if preview_cinema == null:
		return
	var f = preview_cinema.active(preview_sim)
	var unchained_open = preview_sim.fighters[1].action == "Unchained" and preview_sim.fighters[1].age >= 18 and preview_sim.fighters[1].age < 37
	var show_cin = f != null or unchained_open
	preview_cinema.visible = show_cin
	if not show_cin:
		preview_cinema.cut = false
		preview_sparks.visible = true
		return
	if f == null:
		f = preview_sim.fighters[1]
	var actor := 0 if f.id == "KKK" else 1
	var other = preview_sim.fighters[1 - actor]
	var t_age = f.age
	var is_fire := (actor == 0)
	var start_t := 30 if is_fire else 40
	var end_t := 268 if is_fire else 286
	preview_cinema.t = t_age
	preview_cinema.fire = is_fire
	preview_cinema.end_hit = 228 if is_fire else 264
	preview_cinema.cut = (f.super_contact and t_age >= start_t and t_age < end_t)
	for sp in preview_sprites:
		sp.visible = not preview_cinema.cut
	preview_sparks.visible = not preview_cinema.cut
	preview_cinema.flip = f.direction
	preview_cinema.glow = preview_fx.dust_sprite
	var c_unit := minf(preview_clip.size.x / 1280.0, preview_clip.size.y / 720.0)
	preview_cinema.position = preview_clip.size * 0.5
	preview_cinema.scale = Vector2(c_unit * preview_cinema.flip, c_unit)
	preview_cinema.opener = Vector2(640.0 + preview_cinema.flip * (f.x - 640.0), 612.0)
	preview_cinema.rival = Vector2(640.0 + preview_cinema.flip * (other.x - 640.0), 612.0 - other.y)
	if not is_fire and t_age >= preview_cinema.end_hit:
		preview_cinema.wall_age = preview_sim.tick - other.get("wall_tick", -100)
		preview_cinema.floor_age = preview_sim.tick - other.get("land_tick", -100)
		preview_cinema.wall_pos = Vector2(640.0 + preview_cinema.flip * (other.get("wall", 0) - 640.0), 406.0 - other.get("wall_y", 0))
		preview_cinema.floor_pos = Vector2(640.0 + preview_cinema.flip * (other.get("land_x", 0) - 640.0), 612.0)
	preview_cinema.frame_key = f.action + str(int(preview_sim.boxes.pose(preview_sim.clip(f), t_age).frame))
	preview_cinema.hit_time = 1000
	for hit in preview_sim.clip(f).hits:
		if hit.at_tick <= t_age:
			preview_cinema.hit_time = t_age - int(hit.at_tick)
	var stop := 21 if t_age == preview_cinema.end_hit else (6 if t_age <= 126 else 2)
	preview_cinema.timer = preview_cinema.hit_time + (0.45 * maxi(0, stop - preview_sim.freeze) if preview_cinema.hit_time == 0 else 0.45 * stop)
	preview_cinema.power = exp(-preview_cinema.timer * 0.18) if f.super_contact else 0.0
	preview_cinema.shade = Color(1.0, 0.79, 0.65) if is_fire else Color(0.98, 0.94, 0.88)
	preview_cinema.queue_redraw()

# ── Drawing ───────────────────────────────────────────────────────────────────

func _draw_text_shadow(font: Font, pos: Vector2, text: String, px: int, col: Color, align := HORIZONTAL_ALIGNMENT_LEFT, width := -1.0) -> void:
	draw_string_outline(font, pos + Vector2(3.0, 4.0), text, align, width, px, maxi(4, roundi(px * 0.28)), Color(0.0, 0.0, 0.0, 0.65 * col.a))
	draw_string_outline(font, pos, text, align, width, px, maxi(2, roundi(px * 0.14)), Color(0.0, 0.0, 0.0, 0.92 * col.a))
	draw_string(font, pos, text, align, width, px, col)

func _guide_text(label: String, x: float, y: float, width: float, px: int, color: Color, align := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	var font := _font_extrabold if px >= 21 else _font_semibold
	var needed := font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
	if needed > width:
		px = maxi(12, floori(px * width / needed))
	_draw_text_shadow(font, Vector2(x, y), label, px, Color(color, fade_alpha), align, width)

func _guide_commands(tokens: Array, x: float, y: float, facing: int, compact: bool, max_w: float = 514.0) -> float:
	var widths: Array[float] = []
	var total := 0.0
	for token in tokens:
		var w := 20.0 if token in ["+", "SEP"] else maxf(34.0, _font_extrabold.get_string_size(token, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 16.0)
		widths.append(w)
		total += w + 5.0
	var scale_factor := minf(1.0, max_w / total) if compact and total > 0.0 else 1.0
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
			draw_style_box(style, Rect2(x, y, width, 34.0))
		_guide_text(key, x, y + 24.0, width, roundi(19.0 * scale_factor), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
		x += width + 5.0 * scale_factor
	return x

func _draw_wrapped(pos: Vector2, max_w: float, text: String, px: int, line_h: float, a: float) -> void:
	var words := text.split(" ")
	var line := ""
	var y := pos.y
	for w in words:
		var cand := w if line == "" else (line + " " + w)
		if _font_semibold.get_string_size(cand, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x > max_w and line != "":
			_draw_text_shadow(_font_semibold, Vector2(pos.x, y), line, px, Color(1.0, 1.0, 1.0, 0.92 * a))
			y += line_h
			line = w
		else:
			line = cand
	if line != "":
		_draw_text_shadow(_font_semibold, Vector2(pos.x, y), line, px, Color(1.0, 1.0, 1.0, 0.92 * a))

func _draw_hint_badge(pos: Vector2, letter: String, col: Color, text: String, a: float) -> void:
	var r := 13.0
	var center := Vector2(pos.x + r, pos.y - 6.0)
	draw_circle(center + Vector2(2.0, 3.0), r + 2.0, Color(0.0, 0.0, 0.0, 0.55 * a))
	draw_circle(center, r, Color(col, a))
	var l_sz := _font_extrabold.get_string_size(letter, HORIZONTAL_ALIGNMENT_LEFT, -1, 14)
	draw_string(_font_extrabold, Vector2(center.x - l_sz.x * 0.5, center.y + 5.0), letter, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#09070f", a))
	_draw_text_shadow(_font_semibold, Vector2(pos.x + r * 2.0 + 8.0, center.y + 5.5), text, 17, Color(1.0, 1.0, 1.0, 0.90 * a))

func _draw_guide(index: int, guide: Dictionary) -> void:
	var panel := _guide_rect(index)
	var accent := COLOR_P1 if stage.fighters.player_slot(index) == 0 else COLOR_P2
	var x := panel.position.x + 26.0
	var top := panel.position.y
	var a := fade_alpha

	for k in 4:
		var pad := 16.0 - k * 3.5
		draw_colored_polygon(_chamfer_polygon(panel.grow(pad), 18.0 + pad * 0.35, 18.0 + pad * 0.35), Color(0.0, 0.0, 0.0, (0.12 + k * 0.05) * a))

	draw_colored_polygon(_chamfer_polygon(panel, 18.0, 18.0), Color(accent, 0.88 * a))
	draw_colored_polygon(_chamfer_polygon(panel.grow(-3.0), 16.0, 16.0), Color(0.03, 0.04, 0.08, 0.96 * a))
	draw_colored_polygon(_chamfer_polygon(Rect2(x - 16.0, top + 10.0, 548.0, 102.0), 10.0, 10.0), Color(accent, 0.16 * a))

	var portrait: Texture2D = guide.portrait
	if portrait:
		var side := minf(portrait.get_width(), portrait.get_height())
		var source := Rect2((portrait.get_width() - side) * 0.5, 0.0, side, side)
		var pr := Rect2(x, top + 16.0, 90.0, 90.0)
		draw_rect(pr.grow(2.0), Color(accent, 0.85 * a), false, 2.0)
		draw_texture_rect_region(portrait, pr, source, Color(Color.WHITE, a))

	_guide_text("%s   /   GUIDA MOSSE" % stage.fighters.hud.player_tag(index), x + 108.0, top + 46.0, 400.0, 18, Color.WHITE)
	_guide_text(str(guide.name).to_upper(), x + 108.0, top + 89.0, 400.0, 34, COLOR_TITLE)

	var y := top + 128.0
	var sections := ["combo"] if show_combos else ["special", "super"]
	var flat_idx := 0
	for section in sections:
		var tint := COLOR_SUPER if section == "super" else accent
		var heading: String = "COMBO & SISTEMA" if section == "combo" else str(section).to_upper()
		_guide_text(heading, x, y + 22.0, 220.0, 20, Color.WHITE)
		draw_rect(Rect2(x + (198.0 if section == "combo" else 112.0), y + 14.0, 515.0 - (198.0 if section == "combo" else 112.0), 2.0), Color(tint, 0.55 * a))
		y += 34.0
		var step := 84.0 if show_combos else 92.0
		for item in guide[section]:
			var is_active := preview_mode and preview_side == index and preview_row == flat_idx
			if is_active:
				var hi := Rect2(x - 8.0, y - 4.0, 531.0, step - 6.0)
				draw_rect(hi, Color(accent, 0.22 * a), true)
				draw_rect(hi, Color(accent, 0.95 * a), false, 2.5)
			var tag := str(item.meta)
			var label_width := 340.0 if not tag.is_empty() else 515.0
			_guide_text(item.name, x, y + 22.0, label_width, 21, COLOR_TITLE)
			if not tag.is_empty():
				_guide_text(tag, x + label_width, y + 22.0, 515.0 - label_width, 15, Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT)
			_guide_commands(item.tokens, x, y + 32.0, guide.facing, true)
			y += step
			draw_rect(Rect2(x, y - 8.0, 515.0, 1.0), Color(Color.WHITE, 0.12 * a))
			flat_idx += 1

	if not show_combos:
		_guide_text("Pugni  X / Y / RB      Calci  A / B / RT", x, top + 860.0, 515.0, 18, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	draw_rect(Rect2(x, top + 885.0, 515.0, 1.5), Color(accent, 0.55 * a))
	_guide_text("←    MOSTRA MOSSE    →" if show_combos else "←    MOSTRA COMBO    →", x, top + 926.0, 515.0, 21, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)

func draw_tutorial():
	var box = Rect2(150,90,1620,1010)
	draw_rect(box,Color("09091bf9"))
	for width in [18,9,3]:
		draw_rect(box,Color("42eaff",3./width),false,width)
	_guide_text("TUTORIAL   /   SUPER E FRACTURE",220,145,1480,43,Color("42eaff"))
	_guide_text("Guardi a destra? Esegui ↓ ↘ →. Se guardi a sinistra, usa ↓ ↙ ←. Completa il movimento anche nelle combo.",220,224,1480,24,Color.WHITE)
	var rows = [
		["MOSSA","PAD","TASTIERA P1","TASTIERA P2"],
		["Super 1","↓ ↘ → + X + Y","S · SD · D + Z + X","↓ · ↘ · → + U + O"],
		["Super 2","↓ ↘ → + A + B","S · SD · D + 1 + 2","↓ · ↘ · → + 7 + 8"],
		["Super 3","↓ ↘ → + Y + RB","S · SD · D + X + V","↓ · ↘ · → + O + P"],
		["Shatter","LB o RB + RT","Q o V + 3","L o P + 9"],
		["Deflect","LT o Y + B","E o X + 2","K o O + 8"],
		["Surge","Tieni Deflect e → →","Tieni Deflect e D D","Tieni Deflect e → →"],
		["Scatto","→ → o ← ←","D D o A A","→ → o ← ←"]
	]
	for r in rows.size():
		var y=292+r*67
		if r%2==1: draw_rect(Rect2(204,y-12,1512,60),Color("231d3d"))
		for c in 4:
			_guide_text(rows[r][c],[220,506,949,1350][c],y,[278,435,390,365][c],25,COLOR_CENTER if r==0 else (Color("42eaff") if c==0 else Color.WHITE))
	_guide_text("Super  •  Premi i due pulsanti insieme o entro 3 frame. Servono 1, 2 o 3 barre in Match.",220,852,1470,25,COLOR_CENTER)
	_guide_text("Perfect Deflect  •  Attiva Deflect appena prima dell’impatto. Per Surge mantienilo mentre premi avanti due volte.",220,908,1480,23,Color.WHITE)
	_guide_text("Premi un tasto o un pulsante per tornare alla guida",220,1006,1480,23,Color("ff69ab"),HORIZONTAL_ALIGNMENT_CENTER)

func _draw() -> void:
	if not open:
		return
	var view := _viewport_size()
	if view.x <= 0.0 or view.y <= 0.0:
		return

	var a := fade_alpha
	draw_rect(Rect2(Vector2.ZERO, view), Color(0.015, 0.02, 0.045, 0.72 * a))

	var vt := _view_transform()
	draw_set_transform(vt.origin, 0.0, Vector2.ONE * vt.zoom)
	if tutorial:
		draw_tutorial()
		draw_set_transform(Vector2.ZERO)
		return
	_guide_text("T / R3    TUTORIAL      •      TAB / X    MOSSE E COMBO",360,1114,1200,24,Color("42eaff"),HORIZONTAL_ALIGNMENT_CENTER)

	var box := _box_rect()
	var cut := 20.0
	var center_accent := (COLOR_P1 if stage.fighters.player_slot(preview_side) == 0 else COLOR_P2) if preview_mode else COLOR_CENTER

	for k in 4:
		var pad := 18.0 - k * 4.0
		draw_colored_polygon(_chamfer_polygon(box.grow(pad), cut + pad * 0.4, cut + pad * 0.4), Color(0.0, 0.0, 0.0, (0.14 + k * 0.05) * a))
	for pair in [[14.0, 0.12], [6.0, 0.22]]:
		draw_colored_polygon(_chamfer_polygon(box.grow(pair[0]), cut + pair[0] * 0.4, cut + pair[0] * 0.4), Color(center_accent, pair[1] * a))

	draw_colored_polygon(_chamfer_polygon(box, cut, cut), Color(center_accent, 0.90 * a))
	var inner := box.grow(-3.0)
	draw_colored_polygon(_chamfer_polygon(inner, cut - 2.0, cut - 2.0), Color(0.03, 0.04, 0.08, 0.95 * a))

	var cx := VIRTUAL_SIZE.x * 0.5
	if preview_mode:
		var mv := _current_preview_item()
		var fid: String = guides[preview_side]["name"].to_upper() if preview_side < guides.size() else ""
		var title := str(mv.get("name", "ANTEPRIMA")).to_upper()
		var t_px := 42
		var t_w := _font_extrabold.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, t_px).x
		draw_string_outline(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 74.0), title, HORIZONTAL_ALIGNMENT_LEFT, -1, t_px, 10, Color(center_accent, 0.35 * a))
		_draw_text_shadow(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 74.0), title, t_px, Color(COLOR_TITLE, a))

		var sub := "%s   ·   %s" % [fid, str(mv.get("meta", ""))]
		var sub_sz := _font_semibold.get_string_size(sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 19)
		_draw_text_shadow(_font_semibold, Vector2(cx - sub_sz.x * 0.5, box.position.y + 114.0), sub, 19, Color(1.0, 1.0, 1.0, 0.90 * a))
		draw_rect(Rect2(box.position.x + 36.0, box.position.y + 128.0, box.size.x - 72.0, 2.0), Color(center_accent, 0.45 * a))

		# Live preview arena frame (preview_clip renders on top of this backdrop)
		var ar := Rect2(box.position.x + 30.0, box.position.y + 150.0, box.size.x - 60.0, 340.0)
		draw_rect(ar, Color(0.015, 0.02, 0.04, 0.94 * a), true)
		draw_rect(ar, Color(center_accent, 0.85 * a), false, 2.5)
		draw_line(Vector2(ar.position.x + 18.0, ar.end.y - 24.0), Vector2(ar.end.x - 18.0, ar.end.y - 24.0), Color(center_accent, 0.55 * a), 2.0)

		# Commands + Description below preview arena
		var info_y := ar.end.y + 22.0
		var facing := int(guides[preview_side]["facing"]) if preview_side < guides.size() else 1
		_guide_commands(mv.get("tokens", []), box.position.x + 36.0, info_y, facing, true, box.size.x - 72.0)
		_draw_wrapped(Vector2(box.position.x + 36.0, info_y + 74.0), box.size.x - 72.0, str(mv.get("desc", "")), 20, 28.0, a)

		var hint_y := box.end.y - 26.0
		_draw_hint_badge(Vector2(box.position.x + 36.0, hint_y), "A", COLOR_HINT_A, "Rivedi", a)
		_draw_hint_badge(Vector2(box.position.x + 170.0, hint_y), "B", COLOR_HINT_B, "Indietro", a)
		_draw_text_shadow(_font_semibold, Vector2(box.position.x + 312.0, hint_y - 0.5), "↑↓ Mosse  ·  ←→ P1/P2", 17, Color(1.0, 1.0, 1.0, 0.88 * a))
	else:
		var t_px := 54
		var t_w := _font_extrabold.get_string_size("PAUSA", HORIZONTAL_ALIGNMENT_LEFT, -1, t_px).x
		draw_string_outline(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 84.0), "PAUSA", HORIZONTAL_ALIGNMENT_LEFT, -1, t_px, 12, Color(COLOR_CENTER, 0.35 * a))
		_draw_text_shadow(_font_extrabold, Vector2(cx - t_w * 0.5, box.position.y + 84.0), "PAUSA", t_px, Color(COLOR_TITLE, a))

		var sub := "TRAINING"
		if stage and stage.fighters:
			var s = stage.fighters.sim
			if s.match_rules:
				sub = "KKK  %d - %d  SLAVE" % [s.wins[0], s.wins[1]]
			else:
				sub = "TRAINING  ·  P1: %s" % stage.fighters.sim.fighters[int(stage.fighters.swapped)].id.to_upper()
		var sub_sz := _font_semibold.get_string_size(sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 20)
		_draw_text_shadow(_font_semibold, Vector2(cx - sub_sz.x * 0.5, box.position.y + 124.0), sub, 20, Color(1.0, 1.0, 1.0, 0.90 * a))
		draw_rect(Rect2(box.position.x + 54.0, box.position.y + 138.0, box.size.x - 108.0, 2.0), Color(COLOR_CENTER, 0.45 * a))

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
			draw_style_box(st, r)

			var lbl := _option_label(i)
			var lbl_sz := _font_extrabold.get_string_size(lbl, HORIZONTAL_ALIGNMENT_LEFT, -1, 22)
			_draw_text_shadow(_font_extrabold, Vector2(r.position.x + (r.size.x - lbl_sz.x) * 0.5, r.position.y + r.size.y * 0.5 + 8.0), lbl, 22, Color(1.0, 1.0, 1.0, (1.0 if is_sel or is_hov else 0.84) * a))

		var hint_y := box.end.y - 26.0
		var hint_x := box.position.x + 48.0
		_draw_hint_badge(Vector2(hint_x, hint_y), "A", COLOR_HINT_A, "Conferma", a)
		_draw_hint_badge(Vector2(hint_x + 170.0, hint_y), "B", COLOR_HINT_B, "Riprendi", a)
		_draw_text_shadow(_font_semibold, Vector2(hint_x + 332.0, hint_y - 0.5), "← → Combo / Mosse", 17, Color(1.0, 1.0, 1.0, 0.85 * a))

	for i in guides.size():
		_draw_guide(i, guides[i])

	draw_set_transform(Vector2.ZERO)
