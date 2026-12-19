class_name FightHud3D
extends CanvasLayer
## Clean arcade fighting HUD for Fragmentation (health bars, super gauges, timer, callouts).

var p1_name: String = "P1"
var p2_name: String = "P2"
var p1_hp: float = 1.0
var p2_hp: float = 1.0
var p1_trail: float = 1.0
var p2_trail: float = 1.0
var p1_super: float = 0.0
var p2_super: float = 0.0
var timer_value: int = 99
var banner_text: String = ""
var banner_timer: float = 0.0
var _draw_node: Control


func _ready() -> void:
	layer = 10
	_draw_node = Control.new()
	_draw_node.set_anchors_preset(Control.PRESET_FULL_RECT)
	_draw_node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_draw_node.draw.connect(_on_draw)
	add_child(_draw_node)


func _process(delta: float) -> void:
	p1_trail = move_toward(p1_trail, p1_hp, delta * 0.45)
	p2_trail = move_toward(p2_trail, p2_hp, delta * 0.45)
	if banner_timer > 0.0:
		banner_timer = maxf(0.0, banner_timer - delta)
		if banner_timer <= 0.0:
			banner_text = ""
	_draw_node.queue_redraw()


func show_banner(text: String, duration: float = 1.1) -> void:
	banner_text = text
	banner_timer = duration


func _on_draw() -> void:
	var font := ThemeDB.fallback_font
	var sz := _draw_node.size
	if sz.x <= 0.0 or sz.y <= 0.0:
		return

	var bar_w := sz.x * 0.38
	var bar_h := 30.0
	var top_y := 42.0
	var margin_x := sz.x * 0.045

	# P1 health bar (fills right-to-left from center)
	var p1_rect := Rect2(margin_x, top_y, bar_w, bar_h)
	_draw_node.draw_rect(p1_rect.grow(3.0), Color("#0b0916"))
	_draw_node.draw_rect(p1_rect, Color("#1f1933"))
	var p1_tw := bar_w * p1_trail
	_draw_node.draw_rect(Rect2(p1_rect.end.x - p1_tw, top_y, p1_tw, bar_h), Color("#f59e0b"))
	var p1_hw := bar_w * p1_hp
	_draw_node.draw_rect(Rect2(p1_rect.end.x - p1_hw, top_y, p1_hw, bar_h), Color("#ff2e7e"))
	_draw_node.draw_string(font, Vector2(margin_x, top_y - 10.0), p1_name, HORIZONTAL_ALIGNMENT_LEFT, -1, 24, Color.WHITE)

	# P2 health bar (fills left-to-right from center)
	var p2_rect := Rect2(sz.x - margin_x - bar_w, top_y, bar_w, bar_h)
	_draw_node.draw_rect(p2_rect.grow(3.0), Color("#0b0916"))
	_draw_node.draw_rect(p2_rect, Color("#1f1933"))
	_draw_node.draw_rect(Rect2(p2_rect.position.x, top_y, bar_w * p2_trail, bar_h), Color("#f59e0b"))
	_draw_node.draw_rect(Rect2(p2_rect.position.x, top_y, bar_w * p2_hp, bar_h), Color("#22d3ee"))
	_draw_node.draw_string(font, Vector2(p2_rect.position.x, top_y - 10.0), p2_name, HORIZONTAL_ALIGNMENT_RIGHT, bar_w, 24, Color.WHITE)

	# Timer
	_draw_node.draw_string(font, Vector2(sz.x * 0.5 - 60.0, top_y + 28.0), "%02d" % timer_value, HORIZONTAL_ALIGNMENT_CENTER, 120.0, 42, Color("#fde047"))

	# Super bars at bottom
	var sup_w := sz.x * 0.28
	var sup_h := 16.0
	var sup_y := sz.y - 54.0
	_draw_node.draw_rect(Rect2(margin_x, sup_y, sup_w, sup_h), Color("#151126"))
	_draw_node.draw_rect(Rect2(margin_x, sup_y, sup_w * p1_super, sup_h), Color("#e879f9"))
	var p2_sx := sz.x - margin_x - sup_w
	_draw_node.draw_rect(Rect2(p2_sx, sup_y, sup_w, sup_h), Color("#151126"))
	_draw_node.draw_rect(Rect2(p2_sx + sup_w * (1.0 - p2_super), sup_y, sup_w * p2_super, sup_h), Color("#38bdf8"))

	# Center callout banner
	if not banner_text.is_empty():
		_draw_node.draw_string(font, Vector2(0.0, sz.y * 0.42), banner_text, HORIZONTAL_ALIGNMENT_CENTER, sz.x, 64, Color("#fde047"))

	# Controls hint
	var hint := "P1: WASD + UIO/JKL  |  P2: Frecce + Numpad 456/123  |  Reset: R  |  Fullscreen: F11"
	_draw_node.draw_string(font, Vector2(0.0, sz.y - 14.0), hint, HORIZONTAL_ALIGNMENT_CENTER, sz.x, 16, Color(1, 1, 1, 0.65))
