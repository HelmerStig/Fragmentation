extends SceneTree

func _init():
	run.call_deferred()

func run():
	var mixer=root.get_node("AudioDirector")
	var menu=root.get_node("ToolsMenu")
	mixer.set_process(false)
	var path="res://.godot/audio-test-%s.cfg"%OS.get_process_id()
	mixer.music_volume=60
	mixer.menu_volume=40
	assert(mixer.save_settings(path)==OK)
	mixer.music_volume=0
	mixer.menu_volume=0
	mixer.read_settings(path)
	assert(mixer.music_volume==60 and mixer.menu_volume==40)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	for key in mixer.CUES:
		var p=mixer.voices[mixer.next_voice]
		mixer.cue(key)
		assert(p.stream==mixer.CUES[key][0] and p.stream.get_length()>.05)
	root.set_meta("stage_muted",true)
	var previous=mixer.next_voice
	mixer.cue("start")
	assert(previous==mixer.next_voice)
	root.set_meta("stage_muted",false)
	change_scene_to_file("res://boot.tscn")
	await scene_changed
	mixer._process(1.)
	assert(mixer.music.stream==mixer.TITLE and mixer.TITLE.loop)
	var title_playback=mixer.music.get_stream_playback()
	assert(title_playback!=null)
	current_scene.page="main"
	mixer._process(.1)
	current_scene.row=current_scene.MAIN.find("1P VS 2P")
	current_scene.choose()
	for step in ["select","locked","arena","vs"]:
		current_scene.versus.step=step
		mixer._process(.5)
		assert(mixer.music.get_stream_playback()==title_playback)
	assert(mixer.envelope<.5)
	menu.loading=true
	mixer._process(.6)
	assert(mixer.music.stream==null)
	menu.loading=false
	print("OK title, menu, character select, arena, VS, fade")
	menu.mode="versus"
	for scene in [menu.NIGHT,menu.DAY]:
		change_scene_to_file(scene)
		await scene_changed
		var stage=current_scene
		var view=stage.fighters
		view.set_physics_process(false)
		mixer._process(1.)
		mixer._process(1.)
		var expected=mixer.NIGHT if scene==menu.NIGHT else mixer.DAY
		assert(mixer.music.stream==expected and expected.loop and expected.get_length()>30.)
		var playback=mixer.music.get_stream_playback()
		assert(playback!=null)
		var normal=mixer.music.volume_db
		view.sim.next_round()
		mixer._process(.1)
		assert(mixer.music.get_stream_playback()==playback)
		stage.pause_menu.open_menu()
		mixer._process(.4)
		assert(mixer.music.volume_db<normal-10.)
		stage.pause_menu.close_menu()
		mixer._process(1.)
		assert(is_equal_approx(mixer.music.volume_db,normal))
		view.cinema.visible=true
		mixer._process(.3)
		assert(mixer.music.volume_db<normal-7.)
		view.cinema.visible=false
		stage.set_mute(true)
		mixer._process(1.)
		assert(mixer.music.volume_db<=-79.)
		stage.set_mute(false)
		mixer._process(1.)
		assert(mixer.music.get_stream_playback()==playback)
		view.sim.match_winner=0
		mixer._process(.4)
		assert(mixer.music.volume_db<normal and mixer.music.stream!=null)
		mixer._process(2.)
		assert(mixer.music.stream==null)
		view.sim.reset_match()
		mixer._process(1.)
		assert(mixer.music.stream==expected)
		print("OK ",scene," ",expected.get_length()," seconds, loop, round continuity, mute, pause, Super, fade, rematch")
	menu.mode="guide"
	mixer._process(1.)
	assert(mixer.music.stream==null)
	print("OK audio settings, menu cues and Guide")
	quit()
