class_name InputBuffer
extends RefCounted
## Fighting-game directional input buffer (numpad 1..9 relative to facing).
## Supports classic arcade motions (236, 214, 623, 236236, 214214 — forgiving on keyboard)
## AND modern SF6-style Special/Super shortcut buttons in parallel.

const MAX_HISTORY := 28
const SPECIAL_WINDOW := 16
const SUPER_WINDOW := 26

var _dirs: PackedInt32Array = PackedInt32Array()


func reset() -> void:
	_dirs.clear()


func record(move_x: int, down: bool, up: bool, facing: int) -> int:
	var rel_x := move_x * facing
	var numpad := 5
	if down:
		numpad = 1 if rel_x < 0 else (3 if rel_x > 0 else 2)
	elif up:
		numpad = 7 if rel_x < 0 else (9 if rel_x > 0 else 8)
	else:
		numpad = 4 if rel_x < 0 else (6 if rel_x > 0 else 5)

	_dirs.append(numpad)
	if _dirs.size() > MAX_HISTORY:
		_dirs.remove_at(0)
	return numpad


func has_motion(pattern: PackedInt32Array, window: int = SPECIAL_WINDOW) -> bool:
	if pattern.is_empty() or _dirs.is_empty():
		return false
	var start := maxi(0, _dirs.size() - window)
	var p_idx := 0
	for i in range(start, _dirs.size()):
		if _dirs[i] == pattern[p_idx]:
			p_idx += 1
			if p_idx >= pattern.size():
				return true
	return false


func has_qcf(window: int = SPECIAL_WINDOW) -> bool:
	return has_motion(PackedInt32Array([2, 3, 6]), window) or has_motion(PackedInt32Array([2, 6]), window)


func has_qcb(window: int = SPECIAL_WINDOW) -> bool:
	return has_motion(PackedInt32Array([2, 1, 4]), window) or has_motion(PackedInt32Array([2, 4]), window)


func has_dp(window: int = SPECIAL_WINDOW) -> bool:
	return has_motion(PackedInt32Array([6, 2, 3]), window) or has_motion(PackedInt32Array([6, 2, 6]), window)


func has_double_qcf(window: int = SUPER_WINDOW) -> bool:
	return has_motion(PackedInt32Array([2, 6, 2, 6]), window)


func has_double_qcb(window: int = SUPER_WINDOW) -> bool:
	return has_motion(PackedInt32Array([2, 4, 2, 4]), window)


func peek_special_or_super(inp: Dictionary, specials_list: Array, current_super: int, facing: int) -> Dictionary:
	var directions := _dirs.duplicate()
	var trigger := check_special_or_super(inp, specials_list, current_super, facing)
	_dirs = directions
	return trigger


func check_special_or_super(inp: Dictionary, specials_list: Array, current_super: int, facing: int) -> Dictionary:
	if specials_list.is_empty():
		return {}

	var punch_tier := _pressed_punch_tier(inp)
	var kick_tier := _pressed_kick_tier(inp)
	var lp := bool(inp.get("lp", false))
	var mp := bool(inp.get("mp", false))
	var lk := bool(inp.get("lk", false))
	var mk := bool(inp.get("mk", false))
	var lp_mp_chord := (lp and mp) or (lp and bool(inp.get("mp_held", false))) or (mp and bool(inp.get("lp_held", false)))
	var lk_mk_chord := (lk and mk) or (lk and bool(inp.get("mk_held", false))) or (mk and bool(inp.get("lk_held", false)))
	var special_pressed := bool(inp.get("special", false))
	var super_pressed := bool(inp.get("super", false))
	var rel_x := int(inp.get("move_x", 0)) * facing
	var down := bool(inp.get("down", false))

	var by_slot := {}
	for m in specials_list:
		if m is Dictionary and m.has("slot"):
			by_slot[str(m["slot"])] = m

	# 1. SUPER CHECKS (simplified QCF/QCB + LP+MP / LK+MK, classic double-motion, or Super shortcut)
	if by_slot.has("super3"):
		var s3: Dictionary = by_slot["super3"]
		var cost3 := int(s3.get("meterCost", 200))
		if current_super >= cost3 and ((super_pressed and down) or (lk_mk_chord and has_qcf()) or (kick_tier >= 0 and has_double_qcf())):
			reset()
			return {"move": s3, "tier_idx": 2, "tier_name": "sp", "is_super": true}

	if by_slot.has("super2"):
		var s2: Dictionary = by_slot["super2"]
		var cost2 := int(s2.get("meterCost", 200))
		if current_super >= cost2 and ((super_pressed and rel_x < 0) or (lp_mp_chord and has_qcb()) or (punch_tier >= 0 and has_double_qcb())):
			reset()
			return {"move": s2, "tier_idx": 2, "tier_name": "sp", "is_super": true}

	if by_slot.has("super1"):
		var s1: Dictionary = by_slot["super1"]
		var cost1 := int(s1.get("meterCost", 100))
		if current_super >= cost1 and ((super_pressed and rel_x >= 0 and not down) or (lp_mp_chord and has_qcf()) or (punch_tier >= 0 and has_double_qcf())):
			reset()
			return {"move": s1, "tier_idx": 2, "tier_name": "sp", "is_super": true}

	# 2. SPECIAL CHECKS
	for m in specials_list:
		if not (m is Dictionary):
			continue
		if str(m.get("slot", "")).begins_with("special") and str(m.get("motion", "")) == "623" and punch_tier >= 0 and has_dp():
			reset()
			return _build_special_result(m, punch_tier)

	if by_slot.has("special2"):
		var sp2: Dictionary = by_slot["special2"]
		if (special_pressed and rel_x < 0) or (punch_tier >= 0 and has_qcb()):
			reset()
			return _build_special_result(sp2, 1 if special_pressed else punch_tier)

	if by_slot.has("special1"):
		var sp1: Dictionary = by_slot["special1"]
		if (special_pressed and rel_x >= 0) or (punch_tier >= 0 and has_qcf()):
			reset()
			return _build_special_result(sp1, 1 if special_pressed else punch_tier)

	return {}


func _build_special_result(move_dict: Dictionary, tier_idx: int) -> Dictionary:
	var clamped := clampi(tier_idx, 0, 2)
	var tier_names := ["lp", "mp", "sp"]
	return {
		"move": move_dict,
		"tier_idx": clamped,
		"tier_name": tier_names[clamped],
		"is_super": false,
	}


func _pressed_punch_tier(inp: Dictionary) -> int:
	if bool(inp.get("hp", false)): return 2
	if bool(inp.get("mp", false)): return 1
	if bool(inp.get("lp", false)): return 0
	return -1


func _pressed_kick_tier(inp: Dictionary) -> int:
	if bool(inp.get("hk", false)): return 2
	if bool(inp.get("mk", false)): return 1
	if bool(inp.get("lk", false)): return 0
	return -1
