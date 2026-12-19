class_name CombatTiming
extends RefCounted
## Counter-hit and Perfect Guard timing windows (60 FPS ticks).

const COUNTER_DAMAGE := 1.2
const COUNTER_STOP := 3
const COUNTER_STUN := 5
const COUNTER_METER := 10
const GUARD_WINDOW := 3
const GUARD_COOLDOWN := 12
const GUARD_STOP := 4
const GUARD_METER := 15
const GUARD_STUN := 0.5
const GUARD_PUSH := 0.5
const GUARD_RECOIL := 1.4

var counter_enabled := true
var guard_enabled := true
var active_seen := false
var window := 0
var cooldown := 0
var previous_axis := 0


func reset() -> void:
	active_seen = false
	window = 0
	cooldown = 0
	previous_axis = 0


func track_guard(axis: int, facing: int, eligible: bool) -> void:
	cooldown = maxi(0, cooldown - 1)
	window = maxi(0, window - 1)
	if axis != -facing:
		window = 0
	elif axis != previous_axis and eligible and guard_enabled and cooldown == 0:
		window = GUARD_WINDOW
		cooldown = GUARD_COOLDOWN
	previous_axis = axis


func perfect_available() -> bool:
	return guard_enabled and window > 0
