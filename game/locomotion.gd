extends Node2D

const Fight = preload("res://fight.gd")
const KEYS = [[KEY_A,KEY_D,KEY_W,KEY_S,KEY_E],[KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN,KEY_K]]
const PAD = [JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_A,JOY_BUTTON_DPAD_DOWN,JOY_BUTTON_B]
const FLAGS = [Fight.LEFT,Fight.RIGHT,Fight.JUMP,Fight.DOWN,Fight.DASH]
var sim = Fight.new(256)
var sheets = {}
var stage
var sprites = []
var projections = []
var overlays = []
var intro = preload("res://intro.gd").new()

func _ready():
	sim.movement_only = true
	for f in sim.fighters:
		var sprite = Sprite2D.new()
		sprite.region_enabled = true
		sprite.material = ShaderMaterial.new()
		sprite.material.shader = preload("res://cotton/fighter.gdshader")
		sprite.material.set_shader_parameter("night",stage.night)
		add_child(sprite)
		sprites.append(sprite)
		var overlay = preload("res://hurtbox_bands.gd").new()
		overlay.z_index = 1
		overlay.visible = get_window().get_meta("stage_hurtboxes",false)
		sprite.add_child(overlay)
		overlays.append(overlay)
		var pair = []
		for contact in [false,true]:
			var mat = stage.material(preload("res://cotton/fighter_shadow.gdshader"))
			mat.set_shader_parameter("contact",contact)
			mat.set_shader_parameter("density",.032 if stage.night else .02)
			mat.render_priority = 2 if contact else 1
			pair.append(stage.place(stage.billboard,mat))
		projections.append(pair)
		for move in ["Intro","Idle","Crouch","WalkForward"]+Fight.JUMPS+Fight.DASHES:
			var path = sim.clips[f.id+"/"+move].texture
			sheets[path] = load("res://generated/"+path)
	add_child(intro)
	intro.setup(sim)
	if not get_window().has_meta("intro_played"):
		get_window().set_meta("intro_played",true)
		intro.start()

func buttons(i,pad):
	var mask = 0
	for j in FLAGS.size():
		if Input.is_physical_key_pressed(KEYS[i][j]) or (pad>=0 and Input.is_joy_button_pressed(pad,PAD[j])):
			mask |= FLAGS[j]
	if pad>=0:
		var stick = Vector2(Input.get_joy_axis(pad,JOY_AXIS_LEFT_X),Input.get_joy_axis(pad,JOY_AXIS_LEFT_Y))
		if absf(stick.x)>.45: mask |= Fight.LEFT if stick.x<0 else Fight.RIGHT
		if stick.y>.55: mask |= Fight.DOWN
		if stick.y<-.65 or Input.is_joy_button_pressed(pad,JOY_BUTTON_DPAD_UP): mask |= Fight.JUMP
	return mask

func _physics_process(_delta):
	if intro.actor>=0:
		intro.step()
		return
	var pads = Input.get_connected_joypads()
	sim.step(buttons(0,pads[0] if pads.size()>0 else -1),buttons(1,pads[1] if pads.size()>1 else -1))

func fire_light(mat,point):
	var total = Vector3.ZERO
	var weight = 0.
	var side = 0.
	for light in stage.data.lights:
		var delta = Vector2(light.pos[0]-point.x,light.pos[2]-point.z)
		var w = 1./(1.+delta.length_squared()/maxf(1.,light.radius*light.radius))
		side += w if delta.x>0 else -w
		total += stage.vec(light.col)*w
		weight += w
	var peak = maxf(.001,total[total.max_axis_index()])
	mat.set_shader_parameter("side",side/maxf(weight,.001))
	mat.set_shader_parameter("key",total*minf(.52,1.25/peak))

func project_shadow(i,f,sprite,point,pixel):
	var direction = Vector3(.68,0,.73)*1.05
	if stage.night:
		var nearest = INF
		for j in 2:
			var delta = point-stage.vec(stage.data.lights[j].pos)
			delta.y = 0
			if delta.length_squared()<nearest:
				nearest = delta.length_squared()
				direction = delta.normalized()*.72
	var atlas = sprite.texture.get_size()
	var uv = sprite.region_rect
	var region = Vector4(uv.position.x/atlas.x,uv.position.y/atlas.y,uv.size.x/atlas.x,uv.size.y/atlas.y)
	var width = pixel*512*1.11
	var x = Vector3.RIGHT*width*f.face
	for j in 2:
		var node = projections[i][j]
		node.visible = j==0 or f.y==0
		if not node.visible: continue
		var mat = node.material_override
		mat.set_shader_parameter("sheet",sprite.texture)
		mat.set_shader_parameter("region",region)
		mat.set_shader_parameter("opacity",.78 if j else .68/(1.+2.*f.y*pixel))
		var y = (Vector3.BACK*.48 if j else direction)*width
		# The mesh starts at the lower edge of the cell, 100 px below the soles.
		node.transform = Transform3D(Basis(x,y,Vector3.UP),point-y*(100./512.))

func _process(_delta):
	var size = get_viewport_rect().size
	var unit = minf(size.x/1280.,size.y/720.)
	var center = Vector2(size.x*.5,size.y*.85)
	for i in sprites.size():
		var f = sim.fighters[i]
		var sprite = sprites[i]
		var clip = sim.clip(f)
		var frame = sim.boxes.pose(clip,f.age)
		var r = frame.region
		var src = Rect2(r[0],r[1],r[2],r[3])
		var foot = center+Vector2(f.x-640,0)*unit
		sprite.position = foot-Vector2(0,f.y+156*1.11)*unit
		sprite.scale = Vector2(f.face,1)*unit*1.11
		sprite.texture = sheets[clip.texture]
		sprite.region_rect = Rect2(src.position*2./3.,src.size*2./3.)
		if overlays[i].visible: overlays[i].update_pose(sprite,sim.boxes,clip,frame)
		sprite.material.set_shader_parameter("facing",float(f.face))
		sprite.material.set_shader_parameter("grounded",f.y==0)
		var camera = stage.camera
		var ray = camera.project_ray_normal(foot)
		var point = camera.position-ray*(camera.position.y/ray.y)
		var depth = -camera.to_local(point).z
		var pixel = 2.*depth*tan(deg_to_rad(camera.fov*.5))*unit/size.y
		project_shadow(i,f,sprite,point,pixel)
		if stage.night: fire_light(sprite.material,point)
