extends Node

const SETTINGS = "user://audio.cfg"
const TITLE = preload("res://audio/vicebound.mp3")
const NIGHT = preload("res://audio/kkk-stage.mp3")
const DAY = preload("res://audio/slave-stage.mp3")
const VICTORY = preload("res://audio/victory.wav")
const CUES = {
	"cursor": [preload("res://audio/cursor.wav"),1.0,-11.],
	"confirm": [preload("res://audio/accept.wav"),1.0,-7.],
	"back": [preload("res://audio/back.wav"),.79,-10.],
	"start": [preload("res://audio/start.wav"),1.0,-8.],
	"lock": [preload("res://audio/lock.wav"),.85,-11.],
	"arena": [preload("res://audio/accept.wav"),.72,-8.],
	"versus": [preload("res://audio/versus.wav"),1.0,-8.],
	"pause": [preload("res://audio/lock.wav"),.67,-12.],
	"resume": [preload("res://audio/back.wav"),1.18,-10.]
}
var music = AudioStreamPlayer.new()
var voices = []
var next_voice = 0
var music_volume = 65
var menu_volume = 75
var envelope = 0.
var previous_cursor = -100
var track_ended = false

func _ready():
	add_child(music)
	for i in 4:
		var player=AudioStreamPlayer.new()
		add_child(player)
		voices.append(player)
	read_settings(SETTINGS)

func read_settings(path):
	var cfg=ConfigFile.new()
	if cfg.load(path)!=OK: return
	music_volume=clampi(int(cfg.get_value("audio","music",65)),0,100)
	menu_volume=clampi(int(cfg.get_value("audio","menu",75)),0,100)

func save_settings(path=SETTINGS):
	var cfg=ConfigFile.new()
	cfg.set_value("audio","music",music_volume)
	cfg.set_value("audio","menu",menu_volume)
	return cfg.save(path)

func adjust(is_music,dir):
	var change=5*dir
	if is_music: music_volume=clampi(music_volume+change,0,100)
	else: menu_volume=clampi(menu_volume+change,0,100)
	if save_settings()!=OK: push_warning("Volume attivo solo per questa sessione")

func cue(key):
	if get_window().get_meta("stage_muted",false) or menu_volume==0: return
	if key=="cursor":
		var now=Time.get_ticks_msec()
		if now-previous_cursor<45: return
		previous_cursor=now
	var sample=CUES[key]
	var player=voices[next_voice]
	next_voice=(next_voice+1)%voices.size()
	player.stream=sample[0]
	player.pitch_scale=sample[1]
	player.volume_db=sample[2]+linear_to_db(menu_volume*.01)
	player.play()

func _process(delta):
	var stage=get_tree().current_scene
	var menu=get_node("/root/ToolsMenu")
	if stage and stage.scene_file_path=="res://boot.tscn":
		if menu.loading:
			fade_out(delta,.45)
		else:
			var versus=stage.versus if stage.page=="versus" else null
			var duck=versus and (versus.step=="vs" or versus.sound.playing)
			play_track(TITLE,.45 if duck else 1.,delta)
		return
	if not stage or stage.scene_file_path not in [menu.DAY,menu.NIGHT] or menu.mode=="guide":
		fade_out(delta,.32)
		return
	if menu.loading: return
	var sim=stage.fighters.sim
	if sim.match_winner>=0:
		if stage.victory and stage.victory.visible:
			play_track(VICTORY,1.,delta)
			return
		track_ended=true
		fade_out(delta,1.8)
		return
	var target=1.
	if stage.pause_menu.open: target=.24
	elif stage.fighters.cinema.visible or sim.charging>=0: target=.36
	play_track(NIGHT if stage.night else DAY,target,delta)

func play_track(track,target,delta):
	if music.stream!=track or track_ended:
		if music.stream!=track and music.playing and envelope>0.:
			fade_out(delta,.32)
			return
		track_ended=false
		music.stream=track
		envelope=0.
		music.volume_db=-80.
		music.play()
	envelope=move_toward(envelope,target,delta*(5. if target<envelope else 1.65))
	apply_gain()

func fade_out(delta,seconds):
	if not music.stream: return
	envelope=move_toward(envelope,0.,delta/seconds)
	apply_gain()
	if envelope==0.:
		music.stop()
		music.stream=null

func apply_gain():
	var gain=0. if get_window().get_meta("stage_muted",false) else envelope*music_volume*.005
	music.volume_db=linear_to_db(maxf(.0001,gain))
