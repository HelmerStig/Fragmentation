class_name Camera25D
extends Camera3D
## Dynamic 2.5D arcade fighting camera tracking P1 & P2 on the X/Y plane.

@export var min_z: float = 5.2
@export var max_z: float = 8.4
@export var base_y: float = 1.65
@export var stage_half_width: float = 7.0
@export var follow_speed: float = 9.0

var _shake_time: float = 0.0
var _shake_strength: float = 0.0
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	_rng.randomize()
	fov = 38.0


func trigger_shake(intensity: float = 0.12, duration: float = 0.14) -> void:
	_shake_strength = maxf(_shake_strength, intensity)
	_shake_time = maxf(_shake_time, duration)


func track(p1: Node3D, p2: Node3D, delta: float) -> void:
	if p1 == null or p2 == null:
		return
	var mid_x := (p1.position.x + p2.position.x) * 0.5
	var mid_y := base_y + maxf(p1.position.y, p2.position.y) * 0.35
	var dist := absf(p1.position.x - p2.position.x)
	var target_z := clampf(4.6 + dist * 0.62, min_z, max_z)
	var clamped_x := clampf(mid_x, -stage_half_width + 2.8, stage_half_width - 2.8)

	var target := Vector3(clamped_x, mid_y, target_z)
	position = position.lerp(target, clampf(delta * follow_speed, 0.0, 1.0))

	if _shake_time > 0.0:
		_shake_time = maxf(0.0, _shake_time - delta)
		position.x += _rng.randf_range(-_shake_strength, _shake_strength)
		position.y += _rng.randf_range(-_shake_strength, _shake_strength)
		if _shake_time <= 0.0:
			_shake_strength = 0.0

	look_at(Vector3(position.x, mid_y - 0.32, 0.0), Vector3.UP)
