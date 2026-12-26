extends SceneTree

func _init():
	run.call_deferred()

func run():
	var stage=load("res://cotton_field.tscn").instantiate()
	var aspect=root.content_scale_aspect
	root.add_child(stage)
	assert(stage.camera.current and stage.preview)
	assert(stage.objects.size()==200 and stage.life.particles.instance_count==308)
	assert(stage.audio_players.size()==2)
	for player in stage.audio_players:
		assert(player.stream.loop_end>0 and player.stream.loop_mode==AudioStreamWAV.LOOP_FORWARD)
	var event=InputEventKey.new()
	event.pressed=true
	event.keycode=KEY_F3
	assert(stage.native_resolution and stage.prepared.size==root.size)
	stage._unhandled_input(event)
	assert(stage.prepared.size==Vector2i(960,540))
	stage._unhandled_input(event)
	for pass_view in [stage.prepared,stage.bright,stage.horizontal]:
		assert(pass_view.size==root.size)
	assert(stage.air.size==Vector2(root.size))
	for code in [KEY_C,KEY_M]:
		event.keycode=code
		stage._unhandled_input(event)
	assert(not stage.crt and stage.muted)
	assert(stage.horizontal.render_target_update_mode==SubViewport.UPDATE_DISABLED)
	assert(not stage.display.material.get_shader_parameter("crt"))
	stage._unhandled_input(event) # M
	event.keycode=KEY_C
	stage._unhandled_input(event)
	assert(stage.horizontal.render_target_update_mode==SubViewport.UPDATE_ALWAYS)
	assert(stage.display.material.get_shader_parameter("crt"))
	assert(stage.objects[0].material_override.get_shader_parameter("ground"))
	stage.pan(20.)
	stage.zoom_target=6.2
	var angle=stage.objects[stage.data.vanes[0]].rotation.z
	for tick in 120:
		stage._process(1./60)
	assert(stage.camera.position.x>6.19 and stage.camera.position.z<6.21)
	assert(stage.dog.visible and stage.dog_shadow.visible)
	assert(stage.objects[stage.data.vanes[0]].rotation.z!=angle)
	event.keycode=KEY_R
	stage._unhandled_input(event)
	assert(stage.zoom_target==8.6 and stage.drift==0.)
	stage.free()
	assert(root.content_scale_aspect==aspect)
	stage=load("res://mississippi.tscn").instantiate()
	root.add_child(stage)
	assert(stage.night and stage.life.flames.instance_count==142)
	assert(stage.native_resolution and stage.prepared.size==root.size)
	event.keycode=KEY_F3
	stage._unhandled_input(event)
	for pass_view in [stage.prepared,stage.bright,stage.horizontal]:
		assert(pass_view.size==Vector2i(960,540))
	assert(stage.audio_players.size()==2)
	var lamp=stage.objects[stage.data.lantern]
	var start=lamp.position
	for tick in 120: stage._process(1./60)
	assert(lamp.position!=start)
	stage.free()
	assert(root.content_scale_aspect==aspect)
	print("OK Mississippi Night")
	print("OK cotton field, camera, animation, audio, CRT, aspect")
	quit()
