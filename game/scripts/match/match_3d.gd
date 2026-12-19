extends Node3D
## Milestone 0 playable 2.5D prototype arena for Fragmentation.

const STAGE_HALF_WIDTH := 7.0

var p1: Fighter3D
var p2: Fighter3D
var cam: Camera25D
var hud: FightHud3D
var round_timer: float = 99.0


func _ready() -> void:
	_build_environment()
	_build_proto_stage()

	cam = Camera25D.new()
	cam.stage_half_width = STAGE_HALF_WIDTH
	cam.position = Vector3(0.0, 1.8, 6.2)
	add_child(cam)
	cam.make_current()

	p1 = Fighter3D.new()
	p1.name = "P1"
	p1.player_index = 1
	p1.display_name = "PROTO P1"
	p1.accent_color = Color("#ff2e7e")
	add_child(p1)

	p2 = Fighter3D.new()
	p2.name = "P2"
	p2.player_index = 2
	p2.display_name = "PROTO P2"
	p2.accent_color = Color("#22d3ee")
	add_child(p2)

	hud = FightHud3D.new()
	hud.p1_name = p1.display_name
	hud.p2_name = p2.display_name
	add_child(hud)

	p1.health_changed.connect(_on_health_changed)
	p2.health_changed.connect(_on_health_changed)
	p1.super_changed.connect(_on_super_changed)
	p2.super_changed.connect(_on_super_changed)
	p1.hit_landed.connect(_on_hit_landed)
	p2.hit_landed.connect(_on_hit_landed)

	_reset_round()


func _build_environment() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("#090714")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#2a2248")
	env.ambient_light_energy = 0.85
	env.glow_enabled = true
	env.glow_intensity = 0.65
	env.glow_bloom = 0.18
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.light_energy = 1.65
	sun.shadow_enabled = true
	sun.rotation_degrees = Vector3(-42.0, 28.0, 0.0)
	add_child(sun)

	var rim := DirectionalLight3D.new()
	rim.light_color = Color("#a855f7")
	rim.light_energy = 0.85
	rim.rotation_degrees = Vector3(-18.0, -145.0, 0.0)
	add_child(rim)


func _build_proto_stage() -> void:
	# Main combat floor (16m x 6m)
	var floor_mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(16.0, 0.2, 6.0)
	floor_mesh.mesh = box
	floor_mesh.position = Vector3(0.0, -0.1, 0.0)
	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_color = Color("#131022")
	floor_mat.roughness = 0.28
	floor_mat.metallic = 0.35
	floor_mesh.material_override = floor_mat
	add_child(floor_mesh)

	# Neon center line & stage boundary markers
	var line_mat := StandardMaterial3D.new()
	line_mat.albedo_color = Color("#38bdf8")
	line_mat.emission_enabled = true
	line_mat.emission = Color("#38bdf8")
	line_mat.emission_energy_multiplier = 2.0
	for x in [-STAGE_HALF_WIDTH, 0.0, STAGE_HALF_WIDTH]:
		var strip := MeshInstance3D.new()
		var sm := BoxMesh.new()
		sm.size = Vector3(0.08, 0.02, 5.6)
		strip.mesh = sm
		strip.position = Vector3(x, 0.01, 0.0)
		strip.material_override = line_mat
		add_child(strip)

	# Stylized 3D backdrop pillars for depth parallax
	var pillar_mat := StandardMaterial3D.new()
	pillar_mat.albedo_color = Color("#1b1630")
	pillar_mat.roughness = 0.45
	for i in range(-4, 5):
		var pillar := MeshInstance3D.new()
		var pm := BoxMesh.new()
		pm.size = Vector3(0.85, 5.5, 0.85)
		pillar.mesh = pm
		pillar.position = Vector3(float(i) * 2.4, 2.75, -3.6)
		pillar.material_override = pillar_mat
		add_child(pillar)


func _reset_round() -> void:
	round_timer = 99.0
	p1.reset_for_round(-1.6, 1)
	p2.reset_for_round(1.6, -1)
	hud.timer_value = 99
	hud.show_banner("FIGHT!", 0.9)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
		_reset_round()


func _physics_process(delta: float) -> void:
	p1.step_fighter(delta, p2, -STAGE_HALF_WIDTH, STAGE_HALF_WIDTH)
	p2.step_fighter(delta, p1, -STAGE_HALF_WIDTH, STAGE_HALF_WIDTH)
	_resolve_pushboxes()

	if p1.state != Fighter3D.State.KO and p2.state != Fighter3D.State.KO:
		round_timer = maxf(0.0, round_timer - delta)
		hud.timer_value = int(ceil(round_timer))

	cam.track(p1, p2, delta)


func _resolve_pushboxes() -> void:
	if absf(p1.position.y - p2.position.y) > 1.1:
		return
	var min_dist := Fighter3D.PUSHBOX_RADIUS * 2.0
	var dx := p2.position.x - p1.position.x
	var dist := absf(dx)
	if dist < min_dist:
		var dir := 1.0 if dx >= 0.0 else -1.0
		var push := (min_dist - dist) * 0.5
		p1.position.x = clampf(p1.position.x - dir * push, -STAGE_HALF_WIDTH, STAGE_HALF_WIDTH)
		p2.position.x = clampf(p2.position.x + dir * push, -STAGE_HALF_WIDTH, STAGE_HALF_WIDTH)


func _on_health_changed(idx: int, hp_val: int, max_hp_val: int) -> void:
	var ratio := float(hp_val) / float(maxi(1, max_hp_val))
	if idx == 1:
		hud.p1_hp = ratio
	else:
		hud.p2_hp = ratio
	if hp_val <= 0:
		hud.show_banner("K.O.!", 2.0)


func _on_super_changed(idx: int, meter: int, max_meter: int) -> void:
	var ratio := float(meter) / float(maxi(1, max_meter))
	if idx == 1:
		hud.p1_super = ratio
	else:
		hud.p2_super = ratio


func _on_hit_landed(_attacker: Fighter3D, _defender: Fighter3D, _move_id: String, damage: int, blocked: bool, counter: bool) -> void:
	if not blocked:
		cam.trigger_shake(0.14 if damage >= 90 else 0.07, 0.14)
		if counter:
			hud.show_banner("COUNTER!", 0.65)
