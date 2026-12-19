extends Node
## Global configuration singleton for Fragmentation (2.5D / 3D Fighter).

const GAME_TITLE := "Fragmentation"
const PHYSICS_FPS := 60
const SETTINGS_PATH := "user://settings.cfg"

var p1_character_id: String = "proto_red"
var p2_character_id: String = "proto_cyan"
var stage_id: String = "proto_arena"
var vs_cpu: bool = false
var cpu_difficulty: int = 1 # 0=Facile, 1=Normale, 2=Difficile
var debug_mode: bool = true


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if is_standalone_build():
		debug_mode = false
	_load_user_settings()
	if DisplayServer.get_name() != "headless":
		DisplayServer.window_set_title(GAME_TITLE)


func is_standalone_build() -> bool:
	return OS.has_feature("template") or OS.has_feature("standalone")


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var key_ev := event as InputEventKey
		if key_ev.keycode == KEY_F11 or (key_ev.keycode == KEY_ENTER and key_ev.alt_pressed):
			var mode := DisplayServer.window_get_mode()
			if mode == DisplayServer.WINDOW_MODE_FULLSCREEN or mode == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			else:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)


func _load_user_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SETTINGS_PATH) != OK:
		return
	cpu_difficulty = clampi(int(cfg.get_value("gameplay", "cpu_difficulty", 1)), 0, 2)


func save_user_settings() -> void:
	var cfg := ConfigFile.new()
	cfg.load(SETTINGS_PATH)
	cfg.set_value("gameplay", "cpu_difficulty", cpu_difficulty)
	cfg.save(SETTINGS_PATH)
