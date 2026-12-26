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
	var a = sim.fighters[0]
	var b = sim.fighters[1]
	view._process(0.)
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
		a.x = 408
		view._process(0.)
	assert(view.sheets.size()==16)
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
	sim.step(Fight.RIGHT|Fight.DASH,Fight.LEFT|Fight.DASH)
	assert(a.action=="DashForward" and b.action=="DashForward")
	for i in 24: sim.step(0,0)
	for i in 30: sim.step(Fight.DOWN,Fight.DOWN)
	assert(a.action=="Crouch" and b.action=="Crouch")
	for i in 15: sim.step(0,0)
	assert(a.action=="Idle" and b.action=="Idle")
	sim.step(Fight.JUMP|Fight.RIGHT,Fight.JUMP|Fight.RIGHT)
	assert(a.action=="JumpForward" and b.action=="JumpBackward")
	for i in 23: sim.step(0,0)
	assert(a.y==220 and b.y==220)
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
		assert(foot.distance_to(sprite.position+Vector2.DOWN*(156.+220./1.11)*sprite.scale.y)<.1)
	for i in 22: sim.step(0,0)
	assert(a.y==0 and b.y==0 and a.action=="Idle")
	view._process(0.)
	assert(contact.visible)
	assert(mat.get_shader_parameter("grounded"))
	sim.step(Fight.JUMP,Fight.JUMP)
	assert(a.action=="Jump" and b.action=="Jump")
	stage.free()
	print("OK locomotion")
	quit()
