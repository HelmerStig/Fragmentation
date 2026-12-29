extends SceneTree

const Fight = preload("res://fight.gd")

func _init():
	run.call_deferred()

func run():
	var night = "--night" in OS.get_cmdline_user_args()
	var stage = load("res://mississippi.tscn" if night else "res://cotton_field.tscn").instantiate()
	root.add_child(stage)
	var view = stage.fighters
	view.set_physics_process(false)
	var sim = view.sim
	assert(sim.fighters[0].x==384 and sim.fighters[1].x==896)
	assert(view.intro.actor==0 and sim.fighters[0].action=="Intro")
	assert(view.intro.streams.size()==10)
	for stream in view.intro.streams.values(): assert(stream.get_length()>0)
	for i in 180:
		view._physics_process(0.)
		if view.intro.actor==1: break
	assert(sim.fighters[0].action=="Idle" and sim.fighters[1].action=="Intro")
	for i in 180:
		view._physics_process(0.)
		if view.intro.actor<0: break
	assert(view.intro.actor==-1 and sim.fighters[1].action=="Idle")
	view.intro.start()
	view.intro.stop()
	assert(sim.fighters[0].action=="Idle")
	var a = sim.fighters[0]
	var b = sim.fighters[1]
	assert(a.x==384 and b.x==896)
	var toggle = InputEventKey.new()
	toggle.keycode = KEY_F5
	toggle.pressed = true
	stage._unhandled_input(toggle)
	view._process(0.)
	for overlay in view.overlays:
		assert(overlay.visible and overlay.parts.size()==3 and overlay.bands.size()>30)
		assert(overlay.band_color(Vector2(267,131))==overlay.COLORS.head)
		assert(overlay.band_color(Vector2(255,230))==overlay.COLORS.body)
		assert(overlay.band_color(Vector2(245,365))==overlay.COLORS.legs)
	if "--bands" in OS.get_cmdline_user_args():
		await process_frame
		await RenderingServer.frame_post_draw
		var screenshot = root.get_texture().get_image()
		screenshot.resize(960,roundi(960.*screenshot.get_height()/screenshot.get_width()))
		screenshot.save_png("res://.godot/bands.png")
	stage._unhandled_input(toggle)
	assert(not view.overlays[0].visible)
	var mat = view.sprites[0].material
	var shadow = view.projections[0][0]
	var contact = view.projections[0][1]
	assert(contact.visible and shadow.transform.basis.x.x>0)
	var ground_opacity = shadow.material_override.get_shader_parameter("opacity")
	assert(mat.get_shader_parameter("night")==night)
	assert(view.sprites[1].material!=mat)
	var light = mat.get_shader_parameter("key")
	var side = mat.get_shader_parameter("side")
	a.face = -1
	view._process(0.)
	assert(mat.get_shader_parameter("facing")==-1.)
	assert(shadow.transform.basis.x.x<0)
	assert(mat.get_shader_parameter("key")==light and mat.get_shader_parameter("side")==side)
	a.face = 1
	if night:
		a.x = 128
		view._process(0.)
		assert(not light.is_equal_approx(mat.get_shader_parameter("key")))
		a.x = 384
		view._process(0.)
	assert(view.sheets.size()>=93)
	for sheet in view.sheets.values(): assert(sheet!=null)
	for i in 120: sim.step(0,0)
	assert(a.action=="Idle" and a.age==14 and b.age==15)
	if "--capture" in OS.get_cmdline_user_args():
		await process_frame
		await RenderingServer.frame_post_draw
		var image = root.get_texture().get_image()
		var span = mini(image.get_width(),image.get_height()*1280/720)
		var crop = Rect2i((image.get_width()-span*2/3)/2,roundi(image.get_height()*.85)-55,span*2/3,120)
		image.get_region(crop).save_png("res://.godot/feet-night.png" if night else "res://.godot/feet-day.png")
		image.resize(640,roundi(640.*image.get_height()/image.get_width()))
		image.save_png("res://.godot/idle-night.png" if night else "res://.godot/idle-day.png")
	sim.step(Fight.RIGHT,Fight.LEFT)
	assert(a.action=="WalkForward" and b.action=="WalkForward")
	sim.step(Fight.LEFT,Fight.RIGHT)
	assert(a.action=="WalkBackward" and b.action=="WalkBackward")
	sim.step(0,0)
	sim.step(Fight.LEFT,Fight.RIGHT)
	assert(a.action=="DashBackward" and b.action=="DashBackward")
	for i in 24: sim.step(0,0)
	sim.step(Fight.RIGHT,Fight.LEFT)
	sim.step(0,0)
	sim.step(Fight.RIGHT,Fight.LEFT)
	assert(a.action=="DashForward" and b.action=="DashForward")
	for i in 24: sim.step(0,0)
	for i in 30: sim.step(Fight.DOWN,Fight.DOWN)
	assert(a.action=="Crouch" and b.action=="Crouch")
	stage._unhandled_input(toggle)
	view._process(0.)
	for i in 2:
		var parts = view.overlays[i].parts
		var head = parts[0].capsule
		assert(head[1]-head[4]==[176,144][i])
		assert(parts[2].capsule[3]+parts[2].capsule[4]==412)
	if "--crouch" in OS.get_cmdline_user_args():
		await process_frame
		await RenderingServer.frame_post_draw
		var shot = root.get_texture().get_image()
		shot.resize(960,roundi(960.*shot.get_height()/shot.get_width()))
		shot.save_png("res://.godot/crouch-bands.png")
	stage._unhandled_input(toggle)
	for i in 15: sim.step(0,0)
	assert(a.action=="Idle" and b.action=="Idle")
	sim.step(Fight.JUMP|Fight.RIGHT,Fight.JUMP|Fight.RIGHT)
	assert(a.action=="JumpForward" and b.action=="JumpBackward")
	for i in 23: sim.step(0,0)
	assert(a.y==Fight.JUMP_HEIGHT and b.y==Fight.JUMP_HEIGHT)
	view._process(0.)
	assert(not contact.visible and shadow.visible)
	assert(not mat.get_shader_parameter("grounded"))
	assert(shadow.material_override.get_shader_parameter("opacity")<ground_opacity)
	for i in 2:
		var cast = view.projections[i][0]
		var sprite = view.sprites[i]
		assert(cast.material_override.get_shader_parameter("sheet")==sprite.texture)
		var uv = cast.material_override.get_shader_parameter("region")
		assert(Vector2(uv.x,uv.y).is_equal_approx(sprite.region_rect.position/sprite.texture.get_size()))
		var foot = stage.camera.unproject_position(cast.transform*Vector3(0,100./512.,0))
		assert(foot.distance_to(sprite.position+Vector2.DOWN*(156.+sim.fighters[i].y/1.11)*sprite.scale.y)<.1)
	for i in 22: sim.step(0,0)
	assert(a.y==0 and b.y==0 and a.action=="Idle")
	view._process(0.)
	assert(contact.visible)
	assert(mat.get_shader_parameter("grounded"))
	sim.step(Fight.JUMP,Fight.JUMP)
	assert(a.action=="Jump" and b.action=="Jump")
	sim.reset()
	var start_x = sim.fighters[0].x
	sim.step(Fight.JUMP|Fight.RIGHT,Fight.JUMP|Fight.RIGHT)
	for tick in 45:
		sim.step(0,0)
		assert(sim.fighters[0].x==start_x+9*clampi(tick+1-4,0,38))
	assert(sim.fighters[0].y==0)
	for gap in [16,17]:
		for direction in [Fight.LEFT,Fight.RIGHT]:
			sim.reset()
			sim.step(direction,direction)
			for tick in gap-1: sim.step(0,0)
			sim.step(direction,direction)
			var prefix = "Dash" if gap==16 else "Walk"
			assert(sim.fighters[0].action==prefix+("Forward" if direction==Fight.RIGHT else "Backward"))
			assert(sim.fighters[1].action==prefix+("Backward" if direction==Fight.RIGHT else "Forward"))
	stage.free()
	print("OK locomotion")
	quit()
