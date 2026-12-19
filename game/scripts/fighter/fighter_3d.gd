class_name Fighter3D
extends Node3D
## 2.5D Fighter controller operating in meters on the X/Y gameplay plane (Z = 0).
## Supports dropping in any Blender .glb character (with AnimationPlayer) OR
## falls back to an articulated 3D prototype mannequin for immediate testing.

signal hit_landed(attacker: Fighter3D, defender: Fighter3D, move_id: String, damage: int, blocked: bool, counter: bool)
signal health_changed(player_index: int, hp: int, max_hp: int)
signal super_changed(player_index: int, meter: int, max_meter: int)

enum State {
	IDLE,
	WALK_FORWARD,
	WALK_BACK,
	CROUCH,
	JUMP,
	ATTACK,
	BLOCK_STAND,
	BLOCK_CROUCH,
	HITSTUN,
	KNOCKDOWN,
	KO,
}

const MAX_HP := 1000
const MAX_SUPER := 200
const WALK_FWD_SPEED := 4.4
const WALK_BACK_SPEED := 3.4
const JUMP_VELOCITY := 9.2
const GRAVITY := 25.0
const PUSHBOX_RADIUS := 0.48

@export var player_index: int = 1
@export var display_name: String = "FIGHTER"
@export var accent_color: Color = Color("#ff2e7e")
@export var model_glb_path: String = ""

var state: State = State.IDLE
var state_frame: int = 0
var facing: int = 1
var hp: int = MAX_HP
var super_meter: int = 0
var velocity_y: float = 0.0
var velocity_x: float = 0.0
var pushback_vel: float = 0.0
var hitstop_frames: int = 0
var stun_frames: int = 0
var combo_hits_taken: int = 0

var current_move_id: String = ""
var current_move_data: Dictionary = {}
var attack_has_hit: bool = false
var attack_is_air: bool = false
var _framedata: Dictionary = {}

var input_buffer := InputBuffer.new()
var timing := CombatTiming.new()

var _visual_root: Node3D
var _anim_player: AnimationPlayer
var _body_pivot: Node3D
var _arm_r: Node3D
var _arm_l: Node3D
var _leg_r: Node3D
var _leg_l: Node3D
var _body_mat: StandardMaterial3D
var _flash_timer: float = 0.0


func _ready() -> void:
	_load_framedata()
	_build_visuals()


func _load_framedata() -> void:
	if FileAccess.file_exists("res://data/framedata.json"):
		var parsed = JSON.parse_string(FileAccess.get_file_as_string("res://data/framedata.json"))
		if parsed is Dictionary:
			_framedata = parsed.get("moves", {})


func _build_visuals() -> void:
	_visual_root = Node3D.new()
	_visual_root.name = "VisualRoot"
	add_child(_visual_root)

	if not model_glb_path.is_empty() and ResourceLoader.exists(model_glb_path):
		var packed := ResourceLoader.load(model_glb_path) as PackedScene
		if packed != null:
			var inst := packed.instantiate()
			_visual_root.add_child(inst)
			_anim_player = _find_animation_player(inst)
			return

	# Articulated 3D stylized prototype mannequin (1.80 m tall, feet at Y = 0)
	_body_pivot = Node3D.new()
	_body_pivot.name = "Mannequin"
	_visual_root.add_child(_body_pivot)

	_body_mat = StandardMaterial3D.new()
	_body_mat.albedo_color = accent_color
	_body_mat.roughness = 0.35
	_body_mat.metallic = 0.25

	var dark_mat := StandardMaterial3D.new()
	dark_mat.albedo_color = Color("#1b1929")
	dark_mat.roughness = 0.55

	var visor_mat := StandardMaterial3D.new()
	visor_mat.albedo_color = Color.WHITE
	visor_mat.emission_enabled = true
	visor_mat.emission = accent_color
	visor_mat.emission_energy_multiplier = 2.4

	# Torso
	var torso := _make_box(Vector3(0.42, 0.58, 0.28), _body_mat)
	torso.position = Vector3(0.0, 1.15, 0.0)
	_body_pivot.add_child(torso)

	# Head + glowing forward visor
	var head := _make_box(Vector3(0.26, 0.28, 0.26), dark_mat)
	head.position = Vector3(0.0, 1.62, 0.0)
	_body_pivot.add_child(head)
	var visor := _make_box(Vector3(0.16, 0.07, 0.24), visor_mat)
	visor.position = Vector3(0.10, 1.64, 0.0)
	_body_pivot.add_child(visor)

	# Arms
	_arm_r = Node3D.new()
	_arm_r.position = Vector3(0.06, 1.36, 0.22)
	_body_pivot.add_child(_arm_r)
	var arm_r_mesh := _make_box(Vector3(0.16, 0.52, 0.16), dark_mat)
	arm_r_mesh.position = Vector3(0.10, -0.18, 0.0)
	_arm_r.add_child(arm_r_mesh)

	_arm_l = Node3D.new()
	_arm_l.position = Vector3(0.04, 1.36, -0.22)
	_body_pivot.add_child(_arm_l)
	var arm_l_mesh := _make_box(Vector3(0.16, 0.52, 0.16), dark_mat)
	arm_l_mesh.position = Vector3(0.12, -0.18, 0.0)
	_arm_l.add_child(arm_l_mesh)

	# Legs
	_leg_r = Node3D.new()
	_leg_r.position = Vector3(0.04, 0.84, 0.12)
	_body_pivot.add_child(_leg_r)
	var leg_r_mesh := _make_box(Vector3(0.18, 0.84, 0.18), dark_mat)
	leg_r_mesh.position = Vector3(0.0, -0.42, 0.0)
	_leg_r.add_child(leg_r_mesh)

	_leg_l = Node3D.new()
	_leg_l.position = Vector3(-0.06, 0.84, -0.12)
	_body_pivot.add_child(_leg_l)
	var leg_l_mesh := _make_box(Vector3(0.18, 0.84, 0.18), dark_mat)
	leg_l_mesh.position = Vector3(0.0, -0.42, 0.0)
	_leg_l.add_child(leg_l_mesh)


func _make_box(sz: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = sz
	mi.mesh = mesh
	mi.material_override = mat
	return mi


func _find_animation_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for c in node.get_children():
		var found := _find_animation_player(c)
		if found != null:
			return found
	return null


func reset_for_round(start_x: float, start_facing: int) -> void:
	position = Vector3(start_x, 0.0, 0.0)
	facing = start_facing
	hp = MAX_HP
	velocity_x = 0.0
	velocity_y = 0.0
	pushback_vel = 0.0
	hitstop_frames = 0
	stun_frames = 0
	combo_hits_taken = 0
	current_move_id = ""
	current_move_data = {}
	attack_has_hit = false
	attack_is_air = false
	input_buffer.reset()
	timing.reset()
	_enter_state(State.IDLE)
	health_changed.emit(player_index, hp, MAX_HP)
	super_changed.emit(player_index, super_meter, MAX_SUPER)


func step_fighter(delta: float, opponent: Fighter3D, min_x: float, max_x: float) -> void:
	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)
		if _body_mat != null:
			_body_mat.emission_enabled = _flash_timer > 0.0
			_body_mat.emission = Color.WHITE
			_body_mat.emission_energy_multiplier = 1.5

	if hitstop_frames > 0:
		hitstop_frames -= 1
		_update_visual_pose(delta)
		return

	state_frame += 1

	# Auto-face opponent in neutral grounded states
	if is_grounded() and state in [State.IDLE, State.WALK_FORWARD, State.WALK_BACK, State.CROUCH]:
		if opponent != null and absf(opponent.position.x - position.x) > 0.08:
			facing = 1 if opponent.position.x > position.x else -1

	var inp := _read_input()
	input_buffer.record(int(inp["move_x"]), bool(inp["down"]), bool(inp["up"]), facing)
	var can_guard := is_grounded() and state in [State.IDLE, State.WALK_FORWARD, State.WALK_BACK, State.CROUCH, State.BLOCK_STAND, State.BLOCK_CROUCH]
	timing.track_guard(int(inp["move_x"]), facing, can_guard)

	match state:
		State.IDLE, State.WALK_FORWARD, State.WALK_BACK, State.CROUCH:
			_process_neutral(inp)
		State.JUMP:
			_process_jump(inp)
		State.ATTACK:
			_process_attack(opponent)
		State.BLOCK_STAND, State.BLOCK_CROUCH:
			stun_frames -= 1
			if stun_frames <= 0:
				_enter_state(State.CROUCH if bool(inp["down"]) else State.IDLE)
		State.HITSTUN:
			stun_frames -= 1
			if stun_frames <= 0:
				combo_hits_taken = 0
				_enter_state(State.IDLE)
		State.KNOCKDOWN:
			stun_frames -= 1
			if stun_frames <= 0 and is_grounded():
				combo_hits_taken = 0
				_enter_state(State.IDLE)
		State.KO:
			pass

	# Integrate X/Y physics on Z = 0 plane
	position.x += (velocity_x + pushback_vel) * delta
	pushback_vel = move_toward(pushback_vel, 0.0, 22.0 * delta)
	if not is_grounded() or velocity_y > 0.0:
		position.y += velocity_y * delta
		velocity_y -= GRAVITY * delta
		if position.y <= 0.0:
			position.y = 0.0
			velocity_y = 0.0
			velocity_x = 0.0
			if state in [State.JUMP, State.ATTACK] and attack_is_air or state == State.JUMP:
				attack_is_air = false
				_enter_state(State.IDLE)

	position.x = clampf(position.x, min_x, max_x)
	position.z = 0.0
	_update_visual_pose(delta)


func _process_neutral(inp: Dictionary) -> void:
	var move_id := _pick_normal_attack(inp, bool(inp["down"]), false)
	if not move_id.is_empty():
		_start_attack(move_id, false)
		return
	if bool(inp["up"]):
		velocity_y = JUMP_VELOCITY
		velocity_x = float(int(inp["move_x"])) * WALK_FWD_SPEED * 0.9
		_enter_state(State.JUMP)
		return
	if bool(inp["down"]):
		velocity_x = 0.0
		_enter_state(State.CROUCH)
		return
	var mx := int(inp["move_x"])
	if mx != 0:
		var fwd := (mx == facing)
		velocity_x = float(mx) * (WALK_FWD_SPEED if fwd else WALK_BACK_SPEED)
		_enter_state(State.WALK_FORWARD if fwd else State.WALK_BACK)
	else:
		velocity_x = 0.0
		_enter_state(State.IDLE)


func _process_jump(inp: Dictionary) -> void:
	var move_id := _pick_normal_attack(inp, false, true)
	if not move_id.is_empty():
		_start_attack(move_id, true)


func _start_attack(move_id: String, is_air: bool) -> void:
	current_move_id = move_id
	current_move_data = _framedata.get(move_id, {})
	attack_has_hit = false
	attack_is_air = is_air
	if not is_air:
		velocity_x = 0.0
	_enter_state(State.ATTACK)


func _process_attack(opponent: Fighter3D) -> void:
	var startup := int(current_move_data.get("startup", 6))
	var active := int(current_move_data.get("active", 4))
	var recovery := int(current_move_data.get("recovery", 10))
	var total := startup + active + recovery

	if not attack_has_hit and state_frame >= startup and state_frame < startup + active:
		if opponent != null and opponent.state != State.KO and _check_strike_hit(opponent):
			attack_has_hit = true
			opponent.receive_hit(self, current_move_id, current_move_data)

	if state_frame >= total:
		if attack_is_air and not is_grounded():
			_enter_state(State.JUMP)
		else:
			attack_is_air = false
			_enter_state(State.IDLE)


func _check_strike_hit(opponent: Fighter3D) -> bool:
	var dx := (opponent.position.x - position.x) * float(facing)
	var reach := float(current_move_data.get("reach", 1.30))
	var dy := absf(opponent.position.y - position.y)
	return dx >= -0.15 and dx <= reach + PUSHBOX_RADIUS and dy <= 1.45


func receive_hit(attacker: Fighter3D, move_id: String, move_data: Dictionary) -> void:
	var damage := int(move_data.get("damage", 50))
	var chip := int(move_data.get("chip", 5))
	var hit_level := str(move_data.get("hitLevel", "mid"))
	var pushback := float(move_data.get("pushback", 3.0))
	var meter_gain := int(move_data.get("meterGain", 10))
	var knockdown := bool(move_data.get("knockdown", false))
	var push_dir := 1.0 if position.x >= attacker.position.x else -1.0

	var inp := _read_input()
	var holding_back := (int(inp["move_x"]) == -facing)
	var can_block := is_grounded() and state in [State.IDLE, State.WALK_BACK, State.CROUCH, State.BLOCK_STAND, State.BLOCK_CROUCH]
	var crouch_block := bool(inp["down"]) or state == State.BLOCK_CROUCH
	var blocked := false
	if can_block and holding_back:
		if hit_level == "low":
			blocked = crouch_block
		elif hit_level == "overhead":
			blocked = not crouch_block
		else:
			blocked = true

	if blocked:
		var perfect := timing.perfect_available()
		var taken := 0 if perfect else chip
		hp = maxi(1, hp - taken)
		stun_frames = int(round(float(move_data.get("blockstun", 10)) * (CombatTiming.GUARD_STUN if perfect else 1.0)))
		hitstop_frames = 5 + (CombatTiming.GUARD_STOP if perfect else 0)
		attacker.hitstop_frames = hitstop_frames
		pushback_vel = push_dir * pushback * (CombatTiming.GUARD_PUSH if perfect else 1.0)
		if perfect:
			add_super(CombatTiming.GUARD_METER)
		_enter_state(State.BLOCK_CROUCH if crouch_block else State.BLOCK_STAND)
		health_changed.emit(player_index, hp, MAX_HP)
		hit_landed.emit(attacker, self, move_id, taken, true, false)
		return

	var counter := state == State.ATTACK and not attack_has_hit
	var final_dmg := int(round(float(damage) * (CombatTiming.COUNTER_DAMAGE if counter else 1.0)))
	hp = maxi(0, hp - final_dmg)
	combo_hits_taken += 1
	stun_frames = int(move_data.get("hitstun", 16)) + (CombatTiming.COUNTER_STUN if counter else 0)
	hitstop_frames = (8 if damage >= 90 else 5) + (CombatTiming.COUNTER_STOP if counter else 0)
	attacker.hitstop_frames = hitstop_frames
	pushback_vel = push_dir * pushback
	_flash_timer = 0.12
	attacker.add_super(meter_gain + (CombatTiming.COUNTER_METER if counter else 0))
	add_super(maxi(3, meter_gain / 2))

	if hp <= 0:
		velocity_y = 4.5
		_enter_state(State.KO)
	elif knockdown or not is_grounded():
		velocity_y = 4.2
		stun_frames = maxi(stun_frames, 32)
		_enter_state(State.KNOCKDOWN)
	else:
		_enter_state(State.HITSTUN)

	health_changed.emit(player_index, hp, MAX_HP)
	hit_landed.emit(attacker, self, move_id, final_dmg, false, counter)


func add_super(amount: int) -> void:
	super_meter = clampi(super_meter + amount, 0, MAX_SUPER)
	super_changed.emit(player_index, super_meter, MAX_SUPER)


func is_grounded() -> bool:
	return position.y <= 0.001


func _enter_state(next: State) -> void:
	if state == next and state in [State.IDLE, State.WALK_FORWARD, State.WALK_BACK, State.CROUCH]:
		return
	state = next
	state_frame = 0
	if _anim_player != null:
		var anim_name: String = current_move_id if state == State.ATTACK else str(State.keys()[state]).to_lower()
		if _anim_player.has_animation(anim_name):
			_anim_player.play(anim_name)


func _update_visual_pose(_delta: float) -> void:
	if _visual_root == null:
		return
	_visual_root.rotation.y = 0.0 if facing >= 0 else PI
	if _body_pivot == null:
		return

	# Procedural pose feedback on the prototype 3D mannequin
	var t := float(state_frame) / 60.0
	_body_pivot.position = Vector3.ZERO
	_body_pivot.rotation = Vector3.ZERO
	_arm_r.rotation = Vector3(0.0, 0.0, 0.35)
	_arm_l.rotation = Vector3(0.0, 0.0, 0.55)
	_leg_r.rotation = Vector3.ZERO
	_leg_l.rotation = Vector3.ZERO

	match state:
		State.IDLE:
			_body_pivot.position.y = sin(t * 5.0) * 0.03
		State.WALK_FORWARD, State.WALK_BACK:
			var stride := sin(t * 12.0) * 0.45
			_leg_r.rotation.z = stride
			_leg_l.rotation.z = -stride
			_arm_r.rotation.z = 0.4 - stride * 0.4
		State.CROUCH:
			_body_pivot.position.y = -0.35
			_body_pivot.scale = Vector3(1.0, 0.72, 1.0)
		State.BLOCK_STAND:
			_arm_r.rotation.z = 1.25
			_arm_l.rotation.z = 1.35
		State.BLOCK_CROUCH:
			_body_pivot.position.y = -0.35
			_arm_r.rotation.z = 1.25
			_arm_l.rotation.z = 1.35
		State.ATTACK:
			var startup := int(current_move_data.get("startup", 6))
			var active := int(current_move_data.get("active", 4))
			var ext := 1.0 if (state_frame >= startup and state_frame < startup + active + 3) else 0.35
			if current_move_id.ends_with("-low") or current_move_id.ends_with("-sweep"):
				_body_pivot.position.y = -0.32
			if str(current_move_data.get("limb", "hand_r")) == "foot_r":
				_leg_r.rotation.z = 1.45 * ext
				_body_pivot.rotation.z = 0.18 * ext
			else:
				_arm_r.rotation.z = 1.55 * ext
				_body_pivot.rotation.z = -0.15 * ext
		State.HITSTUN:
			_body_pivot.rotation.z = 0.32
		State.KNOCKDOWN, State.KO:
			_body_pivot.position.y = 0.18
			_body_pivot.rotation.z = 1.45
	if state != State.CROUCH:
		_body_pivot.scale = Vector3.ONE


func _pick_normal_attack(inp: Dictionary, crouching: bool, airborne: bool) -> String:
	var suffix := "-jump" if airborne else ("-low" if crouching else "")
	if bool(inp["hp"]): return "strong-punch" + suffix
	if bool(inp["mp"]): return "medium-punch" + suffix
	if bool(inp["lp"]): return "light-punch" + suffix
	if bool(inp["hk"]):
		if crouching and not airborne: return "heavy-kick-low-sweep"
		return "strong-kick" + suffix
	if bool(inp["mk"]): return "medium-kick" + suffix
	if bool(inp["lk"]): return "light-kick" + suffix
	return ""


func _read_input() -> Dictionary:
	var p := "p1_" if player_index == 1 else "p2_"
	var mx := 0
	if Input.is_action_pressed(p + "left"): mx -= 1
	if Input.is_action_pressed(p + "right"): mx += 1
	return {
		"move_x": mx,
		"up": Input.is_action_pressed(p + "up"),
		"down": Input.is_action_pressed(p + "down"),
		"lp": Input.is_action_just_pressed(p + "lp"),
		"mp": Input.is_action_just_pressed(p + "mp"),
		"hp": Input.is_action_just_pressed(p + "hp"),
		"lk": Input.is_action_just_pressed(p + "lk"),
		"mk": Input.is_action_just_pressed(p + "mk"),
		"hk": Input.is_action_just_pressed(p + "hk"),
		"lp_held": Input.is_action_pressed(p + "lp"),
		"mp_held": Input.is_action_pressed(p + "mp"),
		"lk_held": Input.is_action_pressed(p + "lk"),
		"mk_held": Input.is_action_pressed(p + "mk"),
		"special": Input.is_action_just_pressed(p + "special"),
		"super": Input.is_action_just_pressed(p + "super"),
	}
