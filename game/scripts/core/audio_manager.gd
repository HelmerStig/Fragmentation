extends Node
## Centralized audio manager for BGM (with crossfade), ambient loops,
## pooled gameplay SFX, and UI SFX.

const SFX_POOL_SIZE := 12
const UI_SFX_POOL_SIZE := 4
const SILENT_DB := -60.0

var _bgm_players: Array[AudioStreamPlayer] = []
var _active_bgm_idx: int = 0
var _current_bgm_path: String = ""
var _bgm_tween: Tween

var _ambient_player: AudioStreamPlayer
var _current_ambient_path: String = ""

var _sfx_pool: Array[AudioStreamPlayer] = []
var _sfx_cursor: int = 0

var _ui_pool: Array[AudioStreamPlayer] = []
var _ui_cursor: int = 0

var _audio_cache: Dictionary = {}


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_setup_players()


func _setup_players() -> void:
	for i in range(2):
		var p := AudioStreamPlayer.new()
		p.name = "BGMPlayer_%d" % i
		p.bus = &"BGM"
		p.volume_db = SILENT_DB
		add_child(p)
		_bgm_players.append(p)

	_ambient_player = AudioStreamPlayer.new()
	_ambient_player.name = "AmbientPlayer"
	_ambient_player.bus = &"Ambient"
	add_child(_ambient_player)

	for i in range(SFX_POOL_SIZE):
		var p := AudioStreamPlayer.new()
		p.name = "SFXPlayer_%d" % i
		p.bus = &"SFX"
		add_child(p)
		_sfx_pool.append(p)

	for i in range(UI_SFX_POOL_SIZE):
		var p := AudioStreamPlayer.new()
		p.name = "UISFXPlayer_%d" % i
		p.bus = &"UI"
		add_child(p)
		_ui_pool.append(p)


func load_audio(path: String) -> AudioStream:
	if path.is_empty():
		return null
	if _audio_cache.has(path):
		return _audio_cache[path]
	if ResourceLoader.exists(path):
		var res := ResourceLoader.load(path)
		if res is AudioStream:
			_audio_cache[path] = res
			return res
	if FileAccess.file_exists(path):
		var abs_path := ProjectSettings.globalize_path(path)
		var ext := path.get_extension().to_lower()
		var stream: AudioStream = null
		if ext == "ogg":
			stream = AudioStreamOggVorbis.load_from_file(abs_path)
		elif ext == "wav":
			stream = AudioStreamWAV.load_from_file(abs_path)
		elif ext == "mp3":
			stream = AudioStreamMP3.load_from_file(abs_path)
		if stream != null:
			_audio_cache[path] = stream
			return stream
	return null


func play_bgm(path: String, fade_sec: float = 0.5, volume_db: float = -4.0, loop: bool = true) -> void:
	if path.is_empty():
		return
	if path == _current_bgm_path and _bgm_players[_active_bgm_idx].playing:
		return
	var stream := load_audio(path)
	if stream == null:
		return
	_set_stream_loop(stream, loop)

	var prev_player := _bgm_players[_active_bgm_idx]
	_active_bgm_idx = 1 - _active_bgm_idx
	var next_player := _bgm_players[_active_bgm_idx]

	_current_bgm_path = path
	next_player.stream = stream
	next_player.volume_db = SILENT_DB if fade_sec > 0.0 else volume_db
	next_player.play()

	if _bgm_tween and _bgm_tween.is_valid():
		_bgm_tween.kill()

	if fade_sec <= 0.0:
		prev_player.stop()
		return

	_bgm_tween = create_tween().set_parallel(true)
	_bgm_tween.tween_property(next_player, "volume_db", volume_db, fade_sec)
	if prev_player.playing:
		_bgm_tween.tween_property(prev_player, "volume_db", SILENT_DB, fade_sec)
		_bgm_tween.chain().tween_callback(prev_player.stop)


func stop_bgm(fade_sec: float = 0.4) -> void:
	_current_bgm_path = ""
	var active := _bgm_players[_active_bgm_idx]
	if not active.playing:
		return
	if _bgm_tween and _bgm_tween.is_valid():
		_bgm_tween.kill()
	if fade_sec <= 0.0:
		active.stop()
		return
	_bgm_tween = create_tween()
	_bgm_tween.tween_property(active, "volume_db", SILENT_DB, fade_sec)
	_bgm_tween.tween_callback(active.stop)


func play_sfx(path: String, volume_db: float = 0.0, pitch_scale: float = 1.0) -> void:
	var stream := load_audio(path)
	if stream == null:
		return
	var player := _acquire_player(_sfx_pool, true)
	player.stream = stream
	player.volume_db = volume_db
	player.pitch_scale = pitch_scale
	player.play()


func play_ui_sfx(path: String, volume_db: float = 0.0, pitch_scale: float = 1.0) -> void:
	var stream := load_audio(path)
	if stream == null:
		return
	var player := _acquire_player(_ui_pool, false)
	player.stream = stream
	player.volume_db = volume_db
	player.pitch_scale = pitch_scale
	player.play()


func _acquire_player(pool: Array[AudioStreamPlayer], is_sfx: bool) -> AudioStreamPlayer:
	for p in pool:
		if not p.playing:
			return p
	if is_sfx:
		var chosen := pool[_sfx_cursor % pool.size()]
		_sfx_cursor += 1
		return chosen
	var chosen_ui := pool[_ui_cursor % pool.size()]
	_ui_cursor += 1
	return chosen_ui


func _set_stream_loop(stream: AudioStream, loop: bool) -> void:
	if stream is AudioStreamMP3:
		stream.loop = loop
	elif stream is AudioStreamOggVorbis:
		stream.loop = loop
	elif stream is AudioStreamWAV:
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD if loop else AudioStreamWAV.LOOP_DISABLED
