extends CanvasLayer

const Fight = preload("res://fight.gd")

const TAB_PAUSE = 0
const TAB_KKK = 1
const TAB_SLAVE = 2

const PAUSE_ACTIONS = [
	{"id": "resume", "label": "RIPRENDI", "hint": "Torna subito al combattimento"},
	{"id": "moves", "label": "ELENCO MOSSE", "hint": "Mosse complete, comandi gamepad e anteprima animata"},
	{"id": "restart", "label": "RIAVVIA MATCH", "hint": "Azzera round, barre e posizioni"},
	{"id": "mode", "label": "MODALITA", "hint": "Alterna tra Training (barre piene) e Match Best-of-3"},
	{"id": "swap", "label": "SCAMBIA P1 / P2", "hint": "Passa il controllo tra KKK e Slave"},
	{"id": "mute", "label": "AUDIO", "hint": "Attiva o disattiva musica, effetti e cronista"}
]

const MOVES = {
	"KKK": [
		{"cat": "SPECIAL", "name": "Purification", "clip": "Purification", "pad": ["↓↘→", "X", "/", "Y", "/", "RB"], "key": "S D + Z / X / V", "tag": "PROIETTILE", "desc": "Lancia una sfera di fuoco che attraversa l'arena. La velocita scala con la forza del pugno (X lento, RB veloce)."},
		{"cat": "SPECIAL", "name": "Hellfire", "clip": "Hellfire", "pad": ["↓↙←", "X", "/", "Y", "/", "RB"], "key": "S A + Z / X / V", "tag": "ANTI-AIR · LAUNCH", "desc": "Colonna di fiamme ravvicinata che lancia in aria l'avversario. Ottima come anti-air o chiusura di combo."},
		{"cat": "SPECIAL", "name": "Spectral March", "clip": "SpectralMarch", "pad": ["↓↘→", "A", "/", "B", "/", "RT"], "key": "S D + 1 / 2 / 3", "tag": "TELETRASPORTO", "desc": "Svanisce nel fumo attraversando l'avversario con invulnerabilita temporanea. Premi un calcio per eseguire Phantom Kick."},
		{"cat": "SPECIAL", "name": "Phantom Kick", "clip": "PhantomKick", "pad": ["A", "/", "B", "/", "RT"], "key": "1 / 2 / 3 (in March)", "tag": "FOLLOW-UP · KNOCKBACK", "desc": "Calcio a sorpresa in uscita da Spectral March. Proietta indietro l'avversario con forte knockback."},
		{"cat": "SUPER ARTS", "name": "Inferno · LV1", "clip": "Inferno", "pad": ["X", "+", "Y"], "key": "Z + X (1 barra)", "tag": "SUPER LV1", "desc": "Concentra una sfera infuocata e scatena una colonna di fuoco ad alto danno. Cancellabile da Special."},
		{"cat": "SUPER ARTS", "name": "Judgment Day · LV2", "clip": "JudgmentDay", "pad": ["A", "+", "B"], "key": "1 + 2 (2 barre)", "tag": "SUPER LV2", "desc": "Tempesta di colonne infuocate che travolge l'arena con danno maggiorato (+35%)."},
		{"cat": "SUPER ARTS", "name": "Burning Cross · LV3", "clip": "Inferno", "pad": ["RB", "+", "RT"], "key": "V + 3 (3 barre)", "tag": "SUPER CINEMATICA", "desc": "Super definitiva cinematica da 4 colpi ad altissimo danno. Richiede barra Super piena (LV3)."},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Shatter", "clip": "DriveImpact", "pad": ["LB"], "key": "Q (1 cella)", "tag": "ARMOR · GUARD BREAK", "desc": "Colpo corazzato che assorbe fino a 2 attacchi. Se colpisce in guardia infligge GUARD BREAK!"},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Deflect", "clip": "Block", "pad": ["Y", "+", "B"], "key": "X + 2", "tag": "PARRY", "desc": "Devia gli attacchi recuperando barra Fracture. Con tempismo perfetto attiva PERFECT DEFLECT!"},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Surge", "clip": "DashForward", "pad": ["→", "→", "+", "LT"], "key": "D D + E (1/3 celle)", "tag": "ESTENSIONE COMBO", "desc": "Scatto rapido con scia per chiudere le distanze o cancellare una normale estendendo la combo."},
		{"cat": "FRACTURE & PRESE", "name": "Front / Back Throw", "clip": "StandingHeavyPunch", "pad": ["X", "+", "A"], "key": "Z + 1 (← per Back)", "tag": "PRESA", "desc": "Presa ravvicinata imparabile. L'avversario puo spezzarla premendo X + A al momento del contatto (THROW BREAK!)."},
		{"cat": "NORMALI CHIAVE", "name": "Crouching Heavy Punch", "clip": "CrouchingHeavyPunch", "pad": ["↓", "+", "RB"], "key": "S + V", "tag": "ANTI-AIR", "desc": "Montante accovacciato con priorita sulla parte alta: ideale per fermare gli attacchi in salto."},
		{"cat": "NORMALI CHIAVE", "name": "Crouching Heavy Kick", "clip": "CrouchingHeavyKick", "pad": ["↓", "+", "RT"], "key": "S + 3", "tag": "LOW · SWEEP", "desc": "Spazzata bassa che manda a terra l'avversario (Knockdown). Va parata accovacciati."},
		{"cat": "NORMALI CHIAVE", "name": "Standing Normals", "clip": "StandingMediumPunch", "pad": ["X", "Y", "RB", "A", "B", "RT"], "key": "Z X V / 1 2 3", "tag": "CATENE BASE", "desc": "Pugni (X/Y/RB) e Calci (A/B/RT) in piedi, accovacciati (↓) o in salto. I colpi leggeri concatenano in medi e pesanti."}
	],
	"Slave": [
		{"cat": "SPECIAL", "name": "Chain Hook", "clip": "ChainHook", "pad": ["↓↘→", "X", "/", "Y", "/", "RB"], "key": "S D + Z / X / V", "tag": "AGGANCIAMENTO", "desc": "Lancia la catena pesante a lunga distanza, agganciando e trascinando l'avversario verso di se."},
		{"cat": "SPECIAL", "name": "Chain Uppercut", "clip": "ChainUppercut", "pad": ["→", "+", "X", "/", "Y", "/", "RB"], "key": "D + Pugno (su Hook)", "tag": "FOLLOW-UP · LAUNCH", "desc": "Montante di catena eseguibile dopo l'aggancio di Chain Hook. Lancia in aria per juggle e Super."},
		{"cat": "SPECIAL", "name": "Iron Cyclone", "clip": "IronCyclone", "pad": ["↓↙←", "X", "/", "Y", "/", "RB"], "key": "S A + Z / X / V", "tag": "VORTICE · LAUNCH", "desc": "Rotazione di catene ad alto impatto che respinge e lancia l'avversario vicino."},
		{"cat": "SPECIAL", "name": "Ground Breaker", "clip": "GroundBreaker", "pad": ["↓↘→", "A", "/", "B", "/", "RT"], "key": "S D + 1 / 2 / 3", "tag": "LOW · ONDA D'URTO", "desc": "Schianto a terra con entrambe le braccia. Colpisce basso e costringe alla guardia accovacciata."},
		{"cat": "SUPER ARTS", "name": "Iron Barrage · LV1", "clip": "IronBarrage", "pad": ["X", "+", "Y"], "key": "Z + X (1 barra)", "tag": "SUPER LV1", "desc": "Raffica velocissima di frustate di catena in avanti. Ottima in cancel da Chain Uppercut o Iron Cyclone."},
		{"cat": "SUPER ARTS", "name": "Tempest · LV2", "clip": "Tempest", "pad": ["A", "+", "B"], "key": "1 + 2 (2 barre)", "tag": "SUPER LV2", "desc": "Ciclone potenziato di catene con multi-hit e lancio finale ad alto danno (+35%)."},
		{"cat": "SUPER ARTS", "name": "Unchained · LV3", "clip": "IronBarrage", "pad": ["RB", "+", "RT"], "key": "V + 3 (3 barre)", "tag": "SUPER CINEMATICA", "desc": "Super definitiva cinematica da 10 colpi devastanti. Richiede barra Super piena (LV3)."},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Shatter", "clip": "DriveImpact", "pad": ["LB"], "key": "Q (1 cella)", "tag": "ARMOR · GUARD BREAK", "desc": "Colpo corazzato che assorbe fino a 2 attacchi. Se colpisce in guardia infligge GUARD BREAK!"},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Deflect", "clip": "Block", "pad": ["Y", "+", "B"], "key": "X + 2", "tag": "PARRY", "desc": "Devia gli attacchi recuperando barra Fracture. Con tempismo perfetto attiva PERFECT DEFLECT!"},
		{"cat": "FRACTURE & PRESE", "name": "Fracture Surge", "clip": "DashForward", "pad": ["→", "→", "+", "LT"], "key": "D D + E (1/3 celle)", "tag": "ESTENSIONE COMBO", "desc": "Scatto rapido con scia per chiudere le distanze o cancellare una normale estendendo la combo."},
		{"cat": "FRACTURE & PRESE", "name": "Skull Crusher / Iron Swing", "clip": "StandingHeavyPunch", "pad": ["X", "+", "A"], "key": "Z + 1 (← per Back)", "tag": "PRESA", "desc": "Presa ravvicinata (testata frontale o lancio rotante all'indietro). Spezzabile con X + A."},
		{"cat": "NORMALI CHIAVE", "name": "Crouching Heavy Punch", "clip": "CrouchingHeavyPunch", "pad": ["↓", "+", "RB"], "key": "S + V", "tag": "ANTI-AIR", "desc": "Frustata di catena verso l'alto: intercetta in modo affidabile gli avversari in salto."},
		{"cat": "NORMALI CHIAVE", "name": "Crouching Heavy Kick", "clip": "CrouchingHeavyKick", "pad": ["↓", "+", "RT"], "key": "S + 3", "tag": "LOW · SWEEP", "desc": "Spazzata bassa che provoca Knockdown. Va parata accovacciati."},
		{"cat": "NORMALI CHIAVE", "name": "Standing Normals", "clip": "StandingMediumPunch", "pad": ["X", "Y", "RB", "A", "B", "RT"], "key": "Z X V / 1 2 3", "tag": "CATENE BASE", "desc": "Pugni (X/Y/RB) e Calci (A/B/RT) in piedi, accovacciati (↓) o in salto. I colpi leggeri concatenano in medi e pesanti."}
	]
}

const PAD_COLORS = {
	"X": Color("3399ff"),
	"Y": Color("ffcc22"),
	"A": Color("22dd55"),
	"B": Color("ff3344"),
	"LB": Color("ffaa22"),
	"RB": Color("ffaa22"),
	"LT": Color("bbbbcc"),
	"RT": Color("ff6633")
}

var stage
var open := false
var tab := TAB_PAUSE
var pause_idx := 0
var move_idx := [0, 0]
var scroll_off := [0, 0]
var preview_age := 0.0
var preview_accum := 0.0
var preview_tick := 0
var preview_key := ""
var preview_sim
var preview_stage: Node2D
var preview_fx
var preview_sparks
var preview_sprites = []
var preview_echoes = []
var preview_rush_frames = []
var stick_cooldown := 0.0
var font: SystemFont
var canvas: Control
var preview_clip: Control
var preview_sprite: Sprite2D

func _ready():
	layer = 20
	visible = false
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Bahnschrift", "Impact", "Segoe UI"])
	font.font_weight = 800
	font.oversampling = 2.0

	canvas = Control.new()
	canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	canvas.mouse_filter = Control.MOUSE_FILTER_STOP
	canvas.draw.connect(_draw_menu)
	canvas.gui_input.connect(_on_gui_input)
	add_child(canvas)

	preview_clip = Control.new()
	preview_clip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	preview_clip.clip_contents = true
	preview_clip.visible = false
	add_child(preview_clip)

	preview_stage = Node2D.new()
	preview_clip.add_child(preview_stage)

	preview_sprite = Sprite2D.new()
	preview_sprite.visible = false
	preview_stage.add_child(preview_sprite)

func toggle(start_tab := -1):
	if open:
		close_menu()
	else:
		open_menu(start_tab)

func open_menu(start_tab := -1):
	open = true
	visible = true
	if start_tab >= 0:
		tab = start_tab
	else:
		tab = TAB_PAUSE
	pause_idx = 0
	preview_age = 0.0
	preview_key = ""
	ensure_preview_sim()
	if stage and stage.fighters:
		stage.fighters.set_physics_process(false)
	canvas.queue_redraw()

func ensure_preview_sim():
	if preview_sim != null: return
	preview_sim = Fight.new(256)
	preview_fx = preload("res://special_fx.gd").new()
	preview_fx.sim = preview_sim
	preview_fx.z_index = 1
	preview_stage.add_child(preview_fx)
	preview_sparks = preload("res://punch_fx.gd").new()
	preview_sparks.z_index = 2
	preview_stage.add_child(preview_sparks)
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
	preview_sprite = preview_sprites[0]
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

func close_menu():
	open = false
	visible = false
	preview_clip.visible = false
	if stage and stage.fighters:
		stage.fighters.set_physics_process(true)

func current_fighter_id() -> String:
	return "KKK" if tab == TAB_KKK else "Slave"

func current_moves() -> Array:
	return MOVES[current_fighter_id()]

func _process(delta):
	if not open: return
	stick_cooldown = maxf(0.0, stick_cooldown - delta)
	if stick_cooldown <= 0.0:
		var pads = Input.get_connected_joypads()
		if pads.size() > 0:
			var sy = Input.get_joy_axis(pads[0], JOY_AXIS_LEFT_Y)
			if absf(sy) > 0.65:
				move_selection(1 if sy > 0.0 else -1)
				stick_cooldown = 0.18
	if tab != TAB_PAUSE:
		preview_accum += delta
		var steps = 0
		while preview_accum >= 1.0 / 60.0 and steps < 3:
			preview_accum -= 1.0 / 60.0
			step_preview_sim()
			steps += 1
	update_preview_sprite()
	canvas.queue_redraw()

func move_selection(delta_idx: int):
	if tab == TAB_PAUSE:
		pause_idx = posmod(pause_idx + delta_idx, PAUSE_ACTIONS.size())
	else:
		var slot = 0 if tab == TAB_KKK else 1
		var list = current_moves()
		move_idx[slot] = clampi(move_idx[slot] + delta_idx, 0, list.size() - 1)
		preview_age = 0.0
		var vis = 8
		if move_idx[slot] < scroll_off[slot]:
			scroll_off[slot] = move_idx[slot]
		elif move_idx[slot] >= scroll_off[slot] + vis:
			scroll_off[slot] = move_idx[slot] - vis + 1
	canvas.queue_redraw()

func switch_tab(delta_tab: int):
	tab = posmod(tab + delta_tab, 3)
	preview_age = 0.0
	canvas.queue_redraw()

func activate_current():
	if tab != TAB_PAUSE:
		preview_key = ""
		return
	var act = PAUSE_ACTIONS[pause_idx].id
	if act == "resume":
		close_menu()
	elif act == "moves":
		var p1_slave = stage and stage.fighters and stage.fighters.swapped
		tab = TAB_SLAVE if p1_slave else TAB_KKK
		preview_age = 0.0
		canvas.queue_redraw()
	elif act == "restart":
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
	elif act == "mode":
		if stage and stage.fighters:
			stage.fighters.sim.match_rules = not stage.fighters.sim.match_rules
			stage.fighters.intro.stop()
			stage.fighters.motion_audio.reset()
			stage.fighters.sparks.clear()
			stage.fighters.sim.reset_match()
			stage.fighters.hud.reset_visuals()
			stage.update_shortcuts()
		canvas.queue_redraw()
	elif act == "swap":
		if stage and stage.fighters:
			stage.fighters.swap_controls()
			stage.update_shortcuts()
		canvas.queue_redraw()
	elif act == "mute":
		if stage:
			stage.set_mute(not stage.muted)
		canvas.queue_redraw()

func handle_input(event) -> bool:
	if not open: return false
	if not event.is_pressed() or event.is_echo():
		return true
	if event is InputEventKey:
		match event.keycode:
			KEY_ESCAPE, KEY_BACKSPACE:
				if tab != TAB_PAUSE:
					tab = TAB_PAUSE
					canvas.queue_redraw()
				else:
					close_menu()
			KEY_UP, KEY_W:
				move_selection(-1)
			KEY_DOWN, KEY_S:
				move_selection(1)
			KEY_LEFT, KEY_A, KEY_Q:
				switch_tab(-1)
			KEY_RIGHT, KEY_D, KEY_E, KEY_TAB:
				switch_tab(1)
			KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
				activate_current()
		return true
	if event is InputEventJoypadButton:
		match event.button_index:
			JOY_BUTTON_START:
				close_menu()
			JOY_BUTTON_B:
				if tab != TAB_PAUSE:
					tab = TAB_PAUSE
					canvas.queue_redraw()
				else:
					close_menu()
			JOY_BUTTON_A:
				activate_current()
			JOY_BUTTON_DPAD_UP:
				move_selection(-1)
			JOY_BUTTON_DPAD_DOWN:
				move_selection(1)
			JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_LEFT_SHOULDER:
				switch_tab(-1)
			JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_RIGHT_SHOULDER:
				switch_tab(1)
		return true
	return false

func _on_gui_input(event):
	if not open: return
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and tab != TAB_PAUSE:
			move_selection(-1)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and tab != TAB_PAUSE:
			move_selection(1)
		elif event.button_index == MOUSE_BUTTON_LEFT:
			handle_click(event.position)

func handle_click(pos: Vector2):
	var sz = canvas.get_viewport_rect().size
	var u = minf(sz.x / 1280.0, sz.y / 720.0)
	var pw = 1040.0 * u
	var ph = 590.0 * u
	var px = (sz.x - pw) * 0.5
	var py = (sz.y - ph) * 0.5
	# Top tab bar click
	var tab_y = py + 58.0 * u
	var tab_h = 38.0 * u
	if pos.y >= tab_y and pos.y <= tab_y + tab_h:
		var tab_w = 200.0 * u
		for t in 3:
			var tx = px + 26.0 * u + t * (tab_w + 12.0 * u)
			if pos.x >= tx and pos.x <= tx + tab_w:
				tab = t
				preview_age = 0.0
				canvas.queue_redraw()
				return
	if tab == TAB_PAUSE:
		var list_y = py + 128.0 * u
		var row_h = 62.0 * u
		for i in PAUSE_ACTIONS.size():
			var ry = list_y + i * row_h
			if pos.x >= px + 36.0 * u and pos.x <= px + pw - 36.0 * u and pos.y >= ry and pos.y <= ry + row_h - 8.0 * u:
				pause_idx = i
				activate_current()
				return
	else:
		var slot = 0 if tab == TAB_KKK else 1
		var list = current_moves()
		var list_y = py + 124.0 * u
		var row_h = 50.0 * u
		var list_w = 530.0 * u
		for row in 8:
			var idx = scroll_off[slot] + row
			if idx >= list.size(): break
			var ry = list_y + row * row_h
			if pos.x >= px + 26.0 * u and pos.x <= px + 26.0 * u + list_w and pos.y >= ry and pos.y <= ry + row_h - 6.0 * u:
				move_idx[slot] = idx
				preview_age = 0.0
				canvas.queue_redraw()
				return

func reset_preview_for_move(fid: String, mv: Dictionary):
	ensure_preview_sim()
	preview_sim.match_rules = false
	preview_sim.reset()
	preview_sparks.clear()
	preview_fx.shockwaves.clear()
	preview_fx.barrage_slashes.clear()
	preview_fx.embers.clear()
	preview_fx.last_tick = -1
	preview_rush_frames.clear()
	preview_tick = 0
	preview_age = 0.0
	preview_accum = 0.0

	var ai = 0 if fid == "KKK" else 1
	var di = 1 - ai
	var atk = preview_sim.fighters[ai]
	var def = preview_sim.fighters[di]
	var clip_name = mv.clip
	var close_moves = ["Hellfire", "IronCyclone", "DriveImpact", "Block", "CrouchingHeavyPunch", "CrouchingHeavyKick", "StandingMediumPunch", "StandingHeavyPunch"]
	var dist = 148 if clip_name in close_moves else (290 if clip_name in ["Purification", "ChainHook", "ChainUppercut"] else 235)
	if mv.name.find("Throw") >= 0 or mv.name.find("Skull Crusher") >= 0:
		dist = 138
	atk.x = 640 - dist / 2
	def.x = 640 + dist / 2
	atk.face = 1
	def.face = -1
	atk.meter = 300.0
	atk.drive = Fight.Drive.MAXIMUM
	def.drive = Fight.Drive.MAXIMUM
	preview_sprite = preview_sprites[ai]

func preview_inputs(fid: String, mv: Dictionary, t: int) -> Array:
	var ai = 0 if fid == "KKK" else 1
	var di = 1 - ai
	var a = 0
	var d = 0
	var clip_name = mv.clip
	if mv.name.find("Throw") >= 0 or mv.name.find("Skull Crusher") >= 0:
		if t == 2: a = Fight.PUNCH | Fight.LIGHT_KICK
	elif clip_name == "Block":
		# Opponent throws a heavy punch; fighter performs Perfect Deflect!
		if t == 1: d = Fight.HEAVY
		if t >= 12 and t <= 28: a = Fight.PARRY
	elif clip_name == "DriveImpact":
		if t == 2: a = Fight.DRIVE
	elif clip_name == "DashForward":
		if t == 1 or t == 4: a = Fight.RIGHT
		if t == 4 or t == 5: a |= Fight.DASH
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
		elif t == 18: a = Fight.HEAVY_KICK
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
	elif clip_name == "Inferno" or clip_name == "IronBarrage":
		if t == 2: a = Fight.SUPER_ONE
	elif clip_name == "JudgmentDay" or clip_name == "Tempest":
		if t == 2: a = Fight.SUPER_TWO
	return [a, d] if ai == 0 else [d, a]

func step_preview_sim():
	if not open or tab == TAB_PAUSE or stage == null or stage.fighters == null: return
	var fid = current_fighter_id()
	var slot = 0 if tab == TAB_KKK else 1
	var mv = current_moves()[move_idx[slot]]
	var key = fid + "/" + mv.name
	if key != preview_key:
		preview_key = key
		reset_preview_for_move(fid, mv)
	var ins = preview_inputs(fid, mv, preview_tick)
	preview_sim.step(ins[0], ins[1])
	# Skip long super freeze/charge delay so preview plays snappily
	if preview_sim.charge > 6:
		preview_sim.charge = 6
	preview_fx.record_super_impacts(preview_sim.impacts)
	preview_sparks.advance(preview_sim.impacts, preview_sim.dust_events)
	var ai = 0 if fid == "KKK" else 1
	var atk = preview_sim.fighters[ai]
	if atk.rush:
		var r = preview_sim.boxes.pose(preview_sim.clip(atk), atk.age).region
		preview_rush_frames.append({"age": atk.age, "x": atk.x, "texture": preview_sim.clip(atk).texture, "rect": Rect2(r[0], r[1], r[2], r[3])})
		if preview_rush_frames.size() > 7: preview_rush_frames.pop_front()
	else:
		preview_rush_frames.clear()
	preview_tick += 1
	var max_ticks = 135 if mv.cat == "SUPER ARTS" else 100
	if preview_tick >= max_ticks:
		reset_preview_for_move(fid, mv)

func update_preview_sprite():
	if not open or tab == TAB_PAUSE or stage == null or stage.fighters == null:
		preview_clip.visible = false
		return
	var fid = current_fighter_id()
	var slot = 0 if tab == TAB_KKK else 1
	var mv = current_moves()[move_idx[slot]]
	var key = fid + "/" + mv.name
	if key != preview_key:
		preview_key = key
		reset_preview_for_move(fid, mv)
		for _k in 4:
			step_preview_sim()

	var sz = canvas.get_viewport_rect().size
	var u = minf(sz.x / 1280.0, sz.y / 720.0)
	var pw = 1040.0 * u
	var ph = 590.0 * u
	var px = (sz.x - pw) * 0.5
	var py = (sz.y - ph) * 0.5
	var box_x = px + 578.0 * u
	var box_y = py + 124.0 * u
	var box_w = pw - 604.0 * u
	var box_h = 248.0 * u

	preview_clip.position = Vector2(box_x + 8.0 * u, box_y + 4.0 * u)
	preview_clip.size = Vector2(box_w - 16.0 * u, box_h - 8.0 * u)
	preview_clip.visible = true

	var sc = (box_h * 0.86) / 380.0
	preview_stage.position = Vector2(preview_clip.size.x * 0.5, preview_clip.size.y - 22.0 * u)
	preview_stage.scale = Vector2(sc, sc)

	var flame = preview_fx.update_fire()
	var ai = 0 if fid == "KKK" else 1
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
		var prone = 0.0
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
		var alpha_def = 0.72 if i != ai else 1.0
		sp.modulate = Color(1.0, 1.0, 1.0, (1.0 - 0.91 * f.veil) * alpha_def)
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
			ec.modulate.a = e_energy * (0.58 - 0.15 * j)

	preview_fx.update_chain(preview_sim.fighters[1], preview_sprites[1].material)
	preview_fx.queue_redraw()

func draw_neon_rect(rect: Rect2, col: Color, fill_alpha: float = 0.88, slant: float = 10.0):
	var x = rect.position.x
	var y = rect.position.y
	var w = rect.size.x
	var h = rect.size.y
	var poly = PackedVector2Array([
		Vector2(x + slant, y),
		Vector2(x + w, y),
		Vector2(x + w - slant, y + h),
		Vector2(x, y + h)
	])
	canvas.draw_colored_polygon(poly, Color(0.03, 0.04, 0.08, fill_alpha))
	var out = poly.duplicate()
	out.append(poly[0])
	canvas.draw_polyline(out, Color(col.r, col.g, col.b, 0.30), 6.0, true)
	canvas.draw_polyline(out, Color(col.r, col.g, col.b, 0.95), 2.0, true)

func draw_white_text(pos: Vector2, text: String, px: int, alpha: float = 1.0):
	canvas.draw_string_outline(font, pos + Vector2(2.0, 3.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, maxi(2, roundi(px * 0.30)), Color(0.0, 0.0, 0.0, 0.65 * alpha))
	canvas.draw_string_outline(font, pos, text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, maxi(2, roundi(px * 0.14)), Color(0.0, 0.0, 0.0, 0.95 * alpha))
	canvas.draw_string(font, pos, text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, Color(1.0, 1.0, 1.0, alpha))

func draw_pad_tokens(start: Vector2, tokens: Array, u: float):
	var cx = start.x
	var cy = start.y
	var px = maxi(10, roundi(14.0 * u))
	for tok in tokens:
		var tw = font.get_string_size(tok, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
		if PAD_COLORS.has(tok):
			var bw = maxf(24.0 * u, tw + 14.0 * u)
			var bh = 22.0 * u
			var col: Color = PAD_COLORS[tok]
			var r = Rect2(cx, cy - bh * 0.72, bw, bh)
			canvas.draw_rect(r, Color(col.r * 0.25, col.g * 0.25, col.b * 0.25, 0.92), true)
			canvas.draw_rect(r, col, false, 2.0)
			draw_white_text(Vector2(cx + (bw - tw) * 0.5, cy), tok, px)
			cx += bw + 6.0 * u
		else:
			draw_white_text(Vector2(cx, cy), tok, px, 0.92)
			cx += tw + 6.0 * u

func draw_wrapped(pos: Vector2, max_w: float, text: String, px: int, line_h: float):
	var words = text.split(" ")
	var line = ""
	var y = pos.y
	for w in words:
		var cand = w if line == "" else (line + " " + w)
		if font.get_string_size(cand, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x > max_w and line != "":
			draw_white_text(Vector2(pos.x, y), line, px, 0.92)
			y += line_h
			line = w
		else:
			line = cand
	if line != "":
		draw_white_text(Vector2(pos.x, y), line, px, 0.92)

func _draw_menu():
	if not open: return
	var sz = canvas.get_viewport_rect().size
	var u = minf(sz.x / 1280.0, sz.y / 720.0)
	# Dark blurred backdrop
	canvas.draw_rect(Rect2(Vector2.ZERO, sz), Color(0.01, 0.015, 0.03, 0.80), true)

	var pw = 1040.0 * u
	var ph = 590.0 * u
	var px = (sz.x - pw) * 0.5
	var py = (sz.y - ph) * 0.5
	var accent = Color("ffdd33") if tab == TAB_PAUSE else (Color("22ff44") if tab == TAB_KKK else Color("ff2233"))

	# Outer soft dark shadow
	for k in 4:
		var pad = (16.0 - k * 3.5) * u
		canvas.draw_rect(Rect2(px - pad + 6.0 * u, py - pad + 10.0 * u, pw + pad * 2.0, ph + pad * 2.0), Color(0.0, 0.0, 0.0, 0.14 + k * 0.05), true)
	draw_neon_rect(Rect2(px, py, pw, ph), accent, 0.94, 14.0 * u)

	# Header
	draw_white_text(Vector2(px + 30.0 * u, py + 40.0 * u), "FRAGMENTATION  ·  MENU DI PAUSA", maxi(16, roundi(24.0 * u)))
	var status_str = ""
	if stage and stage.fighters:
		var mode_s = "MATCH" if stage.fighters.sim.match_rules else "TRAINING"
		var p1_s = "SLAVE" if stage.fighters.swapped else "KKK"
		status_str = "P1: %s  ·  %s" % [p1_s, mode_s]
	var st_px = maxi(11, roundi(14.0 * u))
	var st_w = font.get_string_size(status_str, HORIZONTAL_ALIGNMENT_LEFT, -1, st_px).x
	draw_white_text(Vector2(px + pw - 34.0 * u - st_w, py + 38.0 * u), status_str, st_px, 0.85)

	# Top tabs
	var tab_names = ["PAUSA", "MOSSE · KKK", "MOSSE · SLAVE"]
	var tab_cols = [Color("ffdd33"), Color("22ff44"), Color("ff2233")]
	var tab_y = py + 58.0 * u
	var tab_h = 38.0 * u
	var tab_w = 200.0 * u
	for t in 3:
		var tx = px + 26.0 * u + t * (tab_w + 12.0 * u)
		var sel = (t == tab)
		var col = tab_cols[t] if sel else Color(0.35, 0.38, 0.48, 0.55)
		draw_neon_rect(Rect2(tx, tab_y, tab_w, tab_h), col, 0.92 if sel else 0.65, 8.0 * u)
		var t_px = maxi(12, roundi(16.0 * u))
		var tw = font.get_string_size(tab_names[t], HORIZONTAL_ALIGNMENT_LEFT, -1, t_px).x
		draw_white_text(Vector2(tx + (tab_w - tw) * 0.5, tab_y + 25.0 * u), tab_names[t], t_px, 1.0 if sel else 0.72)

	if tab == TAB_PAUSE:
		draw_pause_tab(px, py, pw, ph, u)
	else:
		draw_moves_tab(px, py, pw, ph, u)

	# Bottom navigation legend
	var foot = "LB / RB (← →) Schede   ·   ↑ ↓ Naviga   ·   A / Invio Conferma   ·   B / Esc / Start Chiudi"
	var f_px = maxi(10, roundi(13.0 * u))
	var fw = font.get_string_size(foot, HORIZONTAL_ALIGNMENT_LEFT, -1, f_px).x
	draw_white_text(Vector2(px + (pw - fw) * 0.5, py + ph - 18.0 * u), foot, f_px, 0.82)

func draw_pause_tab(px: float, py: float, pw: float, _ph: float, u: float):
	var list_y = py + 128.0 * u
	var row_h = 62.0 * u
	for i in PAUSE_ACTIONS.size():
		var item = PAUSE_ACTIONS[i]
		var sel = (i == pause_idx)
		var ry = list_y + i * row_h
		var r = Rect2(px + 36.0 * u, ry, pw - 72.0 * u, row_h - 10.0 * u)
		var col = Color("ffdd33") if sel else Color(0.28, 0.32, 0.42, 0.50)
		draw_neon_rect(r, col, 0.90 if sel else 0.55, 10.0 * u)

		var label = item.label
		if item.id == "mode" and stage and stage.fighters:
			label = "MODALITA:  %s" % ("MATCH (BEST OF 3)" if stage.fighters.sim.match_rules else "TRAINING")
		elif item.id == "swap" and stage and stage.fighters:
			label = "SCAMBIA P1 / P2  (P1: %s)" % ("SLAVE" if stage.fighters.swapped else "KKK")
		elif item.id == "mute" and stage:
			label = "AUDIO:  %s" % ("DISATTIVATO" if stage.muted else "ATTIVO")

		draw_white_text(Vector2(r.position.x + 24.0 * u, ry + 26.0 * u), label, maxi(14, roundi(20.0 * u)), 1.0 if sel else 0.82)
		draw_white_text(Vector2(r.position.x + 24.0 * u, ry + 44.0 * u), item.hint, maxi(10, roundi(13.0 * u)), 0.78 if sel else 0.55)

func draw_moves_tab(px: float, py: float, pw: float, ph: float, u: float):
	var slot = 0 if tab == TAB_KKK else 1
	var list = current_moves()
	var accent = Color("22ff44") if tab == TAB_KKK else Color("ff2233")
	var list_x = px + 26.0 * u
	var list_y = py + 124.0 * u
	var list_w = 530.0 * u
	var row_h = 50.0 * u
	var vis = 8

	for row in vis:
		var idx = scroll_off[slot] + row
		if idx >= list.size(): break
		var mv = list[idx]
		var sel = (idx == move_idx[slot])
		var ry = list_y + row * row_h
		var r = Rect2(list_x, ry, list_w, row_h - 6.0 * u)
		var col = accent if sel else Color(0.25, 0.28, 0.38, 0.45)
		draw_neon_rect(r, col, 0.90 if sel else 0.55, 8.0 * u)

		draw_white_text(Vector2(list_x + 16.0 * u, ry + 20.0 * u), mv.name, maxi(12, roundi(16.0 * u)), 1.0 if sel else 0.84)
		draw_white_text(Vector2(list_x + 16.0 * u, ry + 36.0 * u), mv.cat + "  ·  " + mv.tag, maxi(9, roundi(11.0 * u)), 0.72)
		draw_pad_tokens(Vector2(list_x + 275.0 * u, ry + 28.0 * u), mv.pad, u)

	# Scroll indicator
	var ind = "%d / %d" % [move_idx[slot] + 1, list.size()]
	draw_white_text(Vector2(list_x + 12.0 * u, py + ph - 44.0 * u), ind, maxi(10, roundi(13.0 * u)), 0.75)

	# Right panel: Animated Sprite Preview + Detailed Explanation
	var box_x = px + 578.0 * u
	var box_y = py + 124.0 * u
	var box_w = pw - 604.0 * u
	var box_h = 248.0 * u
	draw_neon_rect(Rect2(box_x, box_y, box_w, box_h), accent, 0.86, 10.0 * u)
	# Subtle ground line inside preview box
	canvas.draw_line(Vector2(box_x + 18.0 * u, box_y + box_h - 22.0 * u), Vector2(box_x + box_w - 18.0 * u, box_y + box_h - 22.0 * u), Color(accent.r, accent.g, accent.b, 0.55), 2.0)
	draw_white_text(Vector2(box_x + 16.0 * u, box_y + 24.0 * u), "ANTEPRIMA LIVE", maxi(10, roundi(12.0 * u)), 0.75)

	var sel_mv = list[move_idx[slot]]
	var info_y = box_y + box_h + 14.0 * u
	var info_h = ph - (info_y - py) - 44.0 * u
	draw_neon_rect(Rect2(box_x, info_y, box_w, info_h), Color("ffdd33"), 0.86, 10.0 * u)
	draw_white_text(Vector2(box_x + 18.0 * u, info_y + 28.0 * u), sel_mv.name.to_upper(), maxi(14, roundi(19.0 * u)))
	draw_pad_tokens(Vector2(box_x + 18.0 * u, info_y + 58.0 * u), sel_mv.pad, u)
	draw_white_text(Vector2(box_x + 18.0 * u, info_y + 82.0 * u), "Tastiera P1:  " + sel_mv.key, maxi(10, roundi(13.0 * u)), 0.82)
	draw_wrapped(Vector2(box_x + 18.0 * u, info_y + 108.0 * u), box_w - 36.0 * u, sel_mv.desc, maxi(11, roundi(14.0 * u)), 19.0 * u)
