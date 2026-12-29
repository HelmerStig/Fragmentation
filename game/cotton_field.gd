extends Node2D

@export var night=false
var heights
var grid
var base_dir = "res://generated/cotton/"
const FIELD = preload("res://cotton/field.gdshader")
const SKY = preload("res://cotton/sky.gdshader")
const SOFT = preload("res://cotton/soft.gdshader")
const Life = preload("res://cotton/life.gd")
var camera = Camera3D.new()
var world = Node3D.new()
var previous_aspect: int
var dragging = false
var preview = false
var drift = 0.0
var follow_x = 0.
var manual_x = 0.
var zoom_target = 8.6
var data
var geometries = []
var objects = []
var shadows = []
var sack_contacts = []
var dog
var dog_shadow
var life
var flat = PlaneMesh.new()
var billboard = QuadMesh.new()
var audio_players = []
var muted = false
var air = ColorRect.new()
var display = TextureRect.new()
var prepared = SubViewport.new()
var foliage: SubViewport
var foliage_camera: Camera3D
var foliage_layer: TextureRect
var bright = SubViewport.new()
var horizontal = SubViewport.new()
var crt = true
const DEMO_SIZE = Vector2i(960,540)
var native_resolution = true
var focus_pass
var fighters
var pause_menu
var victory
var hud_demo_index = 0
var shortcuts = Label.new()

func _ready():
	if night: base_dir="res://generated/night/"
	preview = get_parent()==get_tree().root
	native_resolution = not preview or get_window().get_meta("stage_native",true)
	set_process_unhandled_input(preview)
	if preview:
		var window=get_window()
		previous_aspect=window.content_scale_aspect
		window.content_scale_aspect=Window.CONTENT_SCALE_ASPECT_EXPAND
		window.focus_exited.connect(stop_drag)
	# Nested viewports render in dependency order, from the field to the CRT.
	add_child(horizontal)
	horizontal.add_child(bright)
	bright.add_child(prepared)
	prepared.add_child(world)
	world.add_child(camera)
	camera.fov=30
	camera.near=.2
	camera.far=140
	camera.position=Vector3(0,1.72,8.6)
	camera.look_at(Vector3(0,1.48,0))
	camera.current=true
	var sky_mesh=QuadMesh.new()
	sky_mesh.size=Vector2(2,2)
	var sky=place(sky_mesh,material(SKY))
	sky.extra_cull_margin=80
	var focus_material=material(preload("res://cotton/focus.gdshader"))
	# Process opaque scenery before transparent smoke, sparks and shadows.
	focus_material.render_priority=-127
	focus_pass=place(sky_mesh,focus_material)
	focus_pass.extra_cull_margin=140
	focus_pass.visible=get_window().get_meta("stage_focus",true)
	data=JSON.parse_string(FileAccess.get_file_as_string(base_dir+"scene.json"))
	# Sample the original indexed terrain instead of a tangent plane.
	var terrain=data.geometry[0]
	var stride=int(terrain.idx[1])
	var points=terrain.pos
	var h=PackedFloat32Array()
	for i in range(1,points.size(),3): h.append(points[i]+data.meshes[0].model[13])
	heights=ImageTexture.create_from_image(Image.create_from_data(stride,h.size()/stride,false,Image.FORMAT_RF,h.to_byte_array()))
	grid=Vector4(points[0]+data.meshes[0].model[12],points[2]+data.meshes[0].model[14],points[3]-points[0],points[stride*3+2]-points[2])
	for geo in data.geometry:
		var arrays=[]
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX]=PackedFloat32Array(geo.pos).to_byte_array().to_vector3_array()
		arrays[Mesh.ARRAY_NORMAL]=PackedFloat32Array(geo.nor).to_byte_array().to_vector3_array()
		arrays[Mesh.ARRAY_TEX_UV]=PackedFloat32Array(geo.uv).to_byte_array().to_vector2_array()
		arrays[Mesh.ARRAY_INDEX]=PackedInt32Array(geo.idx)
		var mesh=ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
		geometries.append(mesh)
	var ground_material
	var wagon
	for obj in data.meshes:
		var mat=material(FIELD)
		var tint=vec(obj.color)
		if obj.tex is Array:
			tint*=vec(obj.tex)/255.
		else:
			mat.set_shader_parameter("diffuse",load(base_dir+obj.tex))
			if not night and obj.tex in ["cotton_sacks.png","farm_tools.png"]:
				mat.set_shader_parameter("detail_bias",.65)
		if obj.has("normalTex"):
			mat.set_shader_parameter("relief",load(base_dir+obj.normalTex))
		mat.set_shader_parameter("tint",tint)
		mat.set_shader_parameter("strength",obj.get("normalStrength",0.))
		mat.set_shader_parameter("cutoff",obj.get("alphaCutoff",0.))
		mat.set_shader_parameter("wind",obj.get("wind",0.))
		mat.set_shader_parameter("shimmer",obj.get("shimmer",0.))
		mat.set_shader_parameter("fade",obj.get("desaturate",0.))
		mat.set_shader_parameter("gloss",obj.get("specPower",0.))
		if night:
			mat.set_shader_parameter("emission",vec(obj.get("emissive",[0,0,0])))
			mat.set_shader_parameter("ground",obj.get("puddles",false))
			var lights=PackedVector4Array()
			for l in data.lights: lights.append(Vector4(l.pos[0],l.pos[1],l.pos[2],l.radius))
			mat.set_shader_parameter("lights",lights)
		var node=place(geometries[int(obj.geo)],mat)
		node.transform=matrix(obj.model)
		if preview and node.position.z>0 and obj.tex in ["cotton_bush.png","field_grass.png"]:
			node.layers = 2
		objects.append(node)
		if obj.tex is String and obj.tex=="hound_trot_sheet.png":
			dog=node
		if obj.tex is String and obj.tex=="ground_dry.png":
			ground_material=mat
		if obj.tex is String and obj.tex=="cotton_wagon.png":
			wagon=node
		if obj.tex is String and obj.tex=="cotton_sacks.png":
			# The front hem is 10 pixels above the bottom of the 256px sprite.
			node.position.y=-1.35*node.scale.y*10./256.
			for hem in [Vector2(-.21,20.),Vector2(.19,10.)]:
				var contact=material(SOFT)
				contact.set_shader_parameter("soft",true)
				contact.set_shader_parameter("opacity",.95)
				var patch=place(flat,contact)
				patch.scale=Vector3(1.02,1.,.72)*node.scale.y
				var foot=node.transform*(Vector3(hem.x,hem.y/256.,0.)*1.35)
				sack_contacts.append([patch,foot])
	if wagon:
		wagon.position.y+=.05
		ground_material.set_shader_parameter("wagon_y",wagon.position.y)
		ground_material.set_shader_parameter("ground",true)
		ground_material.set_shader_parameter("wagon_center",Vector2(wagon.position.x,wagon.position.z))
		var axis=wagon.transform.basis.x
		ground_material.set_shader_parameter("wagon_axis",Vector2(axis.x,axis.z).normalized())
	for plane in [flat,billboard]:
		plane.subdivide_width=12
		if plane is PlaneMesh: plane.subdivide_depth=12
		else: plane.subdivide_height=12
	flat.size=Vector2.ONE
	billboard.center_offset=Vector3(0,.5,0)
	for item in data.shadows:
		var mat=material(SOFT)
		mat.set_shader_parameter("soft",true)
		mat.set_shader_parameter("opacity",item.alpha*.78)
		var node=place(flat,mat)
		node.transform=matrix(item.model)
		shadows.append(node)
	for item in data.silhouettes:
		var mat=material(SOFT)
		mat.set_shader_parameter("shape",load(base_dir+item.tex))
		mat.set_shader_parameter("opacity",item.alpha)
		mat.set_shader_parameter("wind",item.wind)
		var node=place(billboard,mat)
		var x=Vector3(1,item.slope[0],0)*item.size[0]
		if abs(item.castDir[1])<.0001:
			node.visible=false
			continue
		if item.flipX: x=-x
		var y=Vector3(item.castDir[0],.001,item.castDir[1])*item.size[1]*item.castLen
		y.y+=y.x*item.slope[0]+y.z*item.slope[1]
		var padding=10./256. if item.tex=="cotton_sacks.png" else item.footRatio
		node.transform=Transform3D(Basis(x,y,x.cross(y).normalized()),vec(item.basePos)+Vector3.UP*.021-y*padding)
		if item.tex=="hound_trot_sheet.png": dog_shadow=node
	life=preload("res://cotton/night_life.gd").new() if night else Life.new()
	life.setup(self)
	air.material=material(preload("res://cotton/air.gdshader"))
	air.mouse_filter=Control.MOUSE_FILTER_IGNORE
	if preview:
		fighters=preload("res://locomotion.gd").new()
		fighters.stage=self
		prepared.add_child(fighters)
		# The near plants keep their 3D wind and parallax, but cover the 2D fight.
		foliage = SubViewport.new()
		foliage_camera = Camera3D.new()
		foliage_layer = TextureRect.new()
		camera.set_cull_mask_value(2,false)
		foliage.transparent_bg = true
		foliage.handle_input_locally = false
		foliage.world_3d = prepared.find_world_3d()
		foliage.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		prepared.add_child(foliage)
		foliage.add_child(foliage_camera)
		foliage_camera.cull_mask = 2
		foliage_camera.fov = camera.fov
		foliage_camera.near = camera.near
		foliage_camera.far = camera.far
		foliage_camera.transform = camera.transform
		foliage_camera.current = true
		foliage_layer.texture = foliage.get_texture()
		foliage_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
		foliage_layer.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		prepared.add_child(foliage_layer)
	# The CRT preparation in air must linearize the entire composite, including sprites.
	if fighters:
		fighters.charge_fx.refresh.hide()
		prepared.add_child(fighters.charge_fx.refresh)
	if preview:
		pause_menu = preload("res://pause_menu.gd").new()
		pause_menu.stage = self
		prepared.add_child(pause_menu)
		victory=preload("res://victory_screen.gd").new()
		victory.stage=self
		prepared.add_child(victory)
	air.z_index = 20
	prepared.add_child(air)
	setup_crt()
	if preview:
		shortcuts.mouse_filter=Control.MOUSE_FILTER_IGNORE
		shortcuts.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
		shortcuts.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
		shortcuts.add_theme_color_override("font_color",Color("fff1d9"))
		var panel=StyleBoxFlat.new()
		panel.bg_color=Color("120f10dc")
		panel.border_color=Color("d4a26699")
		panel.border_width_top=1
		shortcuts.add_theme_stylebox_override("normal",panel)
		shortcuts.visible=get_window().get_meta("stage_help",true)
		add_child(shortcuts)
		update_shortcuts()
	else:
		shortcuts.free()
	for id in (["bonfire","crickets"] if night else ["leaves","birds"]):
		var player=AudioStreamPlayer.new()
		player.stream=load(base_dir+id+".wav")
		player.stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
		player.stream.loop_end=roundi(player.stream.get_length()*player.stream.mix_rate)
		player.volume_db=linear_to_db(.35)
		add_child(player)
		audio_players.append(player)
		# The headless test runner has no mixer to drain looping playback.
		if DisplayServer.get_name()!="headless":
			player.play()
	if preview:
		set_mute(get_window().get_meta("stage_muted",false))
		set_crt(get_window().get_meta("stage_crt",true))
		if get_node("/root/ToolsMenu").mode=="guide":
			fighters.intro.stop()
			pause_menu.open_menu()
			pause_menu.enter_preview(0,0)

func setup_crt():
	for viewport in [prepared,bright,horizontal]:
		viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS
		viewport.handle_input_locally=false
	bright.disable_3d=true
	horizontal.disable_3d=true
	add_pass(bright,prepared,preload("res://cotton/bright.gdshader"))
	add_pass(horizontal,bright,preload("res://cotton/blur.gdshader"))
	display.texture=prepared.get_texture()
	display.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	display.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED
	display.mouse_filter=Control.MOUSE_FILTER_IGNORE
	display.material=material(preload("res://cotton/crt.gdshader"))
	display.material.set_shader_parameter("horizontal",horizontal.get_texture())
	add_child(display)
	resize_crt()
	get_viewport().size_changed.connect(resize_crt)

func add_pass(target,source,shader):
	var rect=TextureRect.new()
	rect.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	rect.texture=source.get_texture()
	rect.material=material(shader)
	target.add_child(rect)
	rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func update_shortcuts():
	var size=get_viewport_rect().size
	var mode="Nativa" if native_resolution else "960×540"
	var names = fighters.sim.lineup.duplicate()
	if fighters.swapped: names.reverse()
	var jump_lbl = "ON" if fighters.cpu_jump else "OFF"
	var impact_label = "Nuovi" if fighters.motion_audio.enhanced else "Base"
	var rules_lbl = "Match" if fighters.sim.match_rules else "Training"
	shortcuts.text="%s WASD Z/X/V 1/2/3 | %s Frecce U/O/P 7/8/9 | Super ↓↘→ + XY / AB / Y+RB · Shatter LB o RB+RT (Q/L) · Deflect LT o Y+B (E/K) · Surge tieni Deflect + →→ · F4 scambia\nEsc/Start pausa · I intro · Tab stage · C CRT · F fuoco · M audio · F1 HUD · F2 %s · F3 %s · F5 box · F6 %s · F7 ed · F8/9/10 demo (%s) · F11/Ctrl+1-5 annunci · R reset · H" % [names[0],names[1],rules_lbl,mode,impact_label,jump_lbl]
	shortcuts.add_theme_font_size_override("font_size",clampi(int(size.x/94),10,15))
	shortcuts.size=Vector2(size.x,52)
	shortcuts.position=Vector2(0,size.y-52)

func resize_crt():
	var pixels=get_window().size if native_resolution else DEMO_SIZE
	if pixels.x<2 or pixels.y<2: return
	for viewport in [prepared,bright,horizontal]:
		viewport.size=pixels
	air.size=pixels
	if preview:
		foliage.size=pixels
		foliage_layer.size=pixels
	display.size=get_viewport_rect().size
	if preview and shortcuts.is_inside_tree(): update_shortcuts()

func vec(a):
	return Vector3(a[0],a[1],a[2])

func matrix(a):
	return Transform3D(Basis(vec(a),vec(a.slice(4,7)),vec(a.slice(8,11))),vec(a.slice(12,15)))

func material(shader):
	var m=ShaderMaterial.new()
	m.shader=shader
	if shader in [SKY,FIELD,SOFT,preload("res://cotton/air.gdshader")]:
		m.set_shader_parameter("night",night)
	if shader==SOFT:
		m.set_shader_parameter("heights",heights)
		m.set_shader_parameter("grid",grid)
	return m

func place(mesh,mat):
	var obj=MeshInstance3D.new()
	obj.mesh=mesh
	obj.material_override=mat
	obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	world.add_child(obj)
	return obj

func _exit_tree():
	for player in audio_players:
		player.stop()
	if preview:
		get_window().content_scale_aspect=previous_aspect
		get_window().focus_exited.disconnect(stop_drag)

func stop_drag():
	dragging=false

func pan(metres):
	drift=clampf(drift-metres*100,-620,620)

func _unhandled_input(event):
	if victory and victory.visible:
		victory.handle_input(event)
		get_viewport().set_input_as_handled()
		return
	if pause_menu and pause_menu.open:
		if pause_menu.handle_input(event):
			get_viewport().set_input_as_handled()
		return
	if fighters and event.is_pressed() and not event.is_echo():
		if fighters.sim.match_winner>=0:
			var swap = (event is InputEventKey and event.keycode==KEY_F4) or (event is InputEventJoypadButton and event.button_index==JOY_BUTTON_Y)
			if swap or (event is InputEventJoypadButton and event.button_index==JOY_BUTTON_START):
				fighters.motion_audio.reset()
				fighters.sparks.clear()
				fighters.sim.reset_match()
				if swap: fighters.swap_controls()
				fighters.hud.reset_visuals()
				update_shortcuts()
				return
		if event is InputEventKey and event.keycode==KEY_I:
			fighters.motion_audio.reset()
			fighters.sparks.clear()
			fighters.intro.start()
			return
		if fighters.intro.actor>=0 and ((event is InputEventKey and event.keycode==KEY_SPACE) or (event is InputEventJoypadButton and event.button_index==JOY_BUTTON_START)):
			fighters.intro.stop()
			return
		if pause_menu and ((event is InputEventKey and event.keycode==KEY_ESCAPE) or (event is InputEventJoypadButton and event.button_index==JOY_BUTTON_START)):
			pause_menu.toggle()
			get_viewport().set_input_as_handled()
			return
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		dragging=event.pressed
	elif event is InputEventMouseMotion and dragging:
		if event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			pan(-event.relative.x*12.5/get_viewport_rect().size.x)
		else:
			stop_drag()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F4:
		fighters.swap_controls()
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F1:
		fighters.hud_enabled = not fighters.hud_enabled
		fighters.hud.visible = fighters.hud_enabled and not fighters.cinema.visible
		get_window().set_meta("stage_hud",fighters.hud_enabled)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F11:
		trigger_hud_demo(hud_demo_index)
		hud_demo_index = (hud_demo_index + 1) % 5
	elif event is InputEventKey and event.pressed and not event.echo and event.ctrl_pressed and event.keycode in [KEY_1,KEY_2,KEY_3,KEY_4,KEY_5]:
		trigger_hud_demo(event.keycode - KEY_1)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F2:
		fighters.sim.match_rules = not fighters.sim.match_rules
		fighters.intro.stop()
		fighters.motion_audio.reset()
		fighters.sparks.clear()
		fighters.sim.reset_match()
		fighters.hud.reset_visuals()
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F5:
		var enabled = not fighters.overlays[0].visible
		for overlay in fighters.overlays: overlay.visible=enabled
		get_window().set_meta("stage_hurtboxes",enabled)
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F6:
		fighters.motion_audio.enhanced = not fighters.motion_audio.enhanced
		get_window().set_meta("impact_v2",fighters.motion_audio.enhanced)
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F8:
		fighters.start_demo("anti_air")
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F9:
		fighters.start_demo("knockback")
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F10:
		fighters.toggle_cpu_jump()
		update_shortcuts()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_H:
		shortcuts.visible=not shortcuts.visible
		get_window().set_meta("stage_help",shortcuts.visible)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F3:
		native_resolution=not native_resolution
		get_window().set_meta("stage_native",native_resolution)
		resize_crt()
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_M:
		set_mute(not muted)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_F:
		focus_pass.visible=not focus_pass.visible
		get_window().set_meta("stage_focus",focus_pass.visible)
		if night: life.fire_material.set_shader_parameter("focused",focus_pass.visible)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_C:
		set_crt(not crt)
	elif event is InputEventKey and event.pressed and event.keycode==KEY_R:
		if fighters:
			fighters.intro.stop()
			fighters.demo_mode=""
			fighters.cpu_jump=false
			fighters.motion_audio.reset()
			fighters.sparks.clear()
			fighters.sim.reset_match()
			fighters.hud.reset_visuals()
			update_shortcuts()
		drift=0.
		follow_x=0.
		zoom_target=8.6

func trigger_hud_demo(kind: int):
	if not fighters: return
	fighters.intro.stop()
	fighters.motion_audio.reset()
	fighters.sparks.clear()
	fighters.sim.match_rules = true
	fighters.sim.reset_match()
	fighters.hud_enabled = true
	fighters.hud.visible = true
	fighters.hud.reset_visuals()
	# 0: Start (ROUND 1 -> FIGHT!), 1: K.O., 2: Perfect K.O., 3: Double K.O., 4: Time Over
	if kind == 1:
		fighters.sim.fighters[0].hp = 64
		fighters.sim.fighters[1].hp = 0
		fighters.sim.step(0, 0)
	elif kind == 2:
		fighters.sim.fighters[0].hp = 100
		fighters.sim.fighters[1].hp = 0
		fighters.sim.step(0, 0)
	elif kind == 3:
		fighters.sim.fighters[0].hp = 0
		fighters.sim.fighters[1].hp = 0
		fighters.sim.step(0, 0)
	elif kind == 4:
		fighters.sim.fighters[0].hp = 72
		fighters.sim.fighters[1].hp = 45
		fighters.sim.round_ticks = 1
		fighters.sim.step(0, 0)
	update_shortcuts()

func set_mute(value):
	muted=value
	get_window().set_meta("stage_muted",muted)
	for player in audio_players: player.stream_paused=muted
	if fighters:
		fighters.intro.muted=muted
		fighters.motion_audio.muted=muted
		if muted:
			fighters.hud.title_hit.stop()
			fighters.hud.announcer_player.stop()
			fighters.hud.announcer_queue.clear()
			fighters.motion_audio.reset()
			for player in fighters.intro.players: player.stop()

func set_crt(value):
	crt=value
	get_window().set_meta("stage_crt",crt)
	air.material.set_shader_parameter("crt",crt)
	display.material.set_shader_parameter("crt",crt)
	for viewport in [bright,horizontal]:
		viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS if crt else SubViewport.UPDATE_DISABLED

var stage_time = 0.

func _process(delta):
	if pause_menu and pause_menu.open: return
	if preview and fighters and fighters.sim.charge>0: return
	stage_time += delta
	RenderingServer.global_shader_parameter_set("stage_time",stage_time)
	if preview and not dragging:
		var left=Input.is_key_pressed(KEY_4) or Input.is_key_pressed(KEY_KP_4)
		var right=Input.is_key_pressed(KEY_6) or Input.is_key_pressed(KEY_KP_6)
		pan((int(right)-int(left))*4.2*delta)
		var zoom_dir=int(Input.is_key_pressed(KEY_MINUS) or Input.is_key_pressed(KEY_KP_2))-int(Input.is_key_pressed(KEY_PLUS) or Input.is_key_pressed(KEY_EQUAL) or Input.is_key_pressed(KEY_KP_8))
		zoom_target=clampf(zoom_target+zoom_dir*3.5*delta,6.2,12.5)
	var weight=1.-exp(-delta*6)
	camera.position.z=lerpf(camera.position.z,zoom_target,weight)
	var offset = 0.
	if preview and fighters:
		var sim = fighters.sim
		var a = sim.fighters[0].x
		var b = sim.fighters[1].x
		var target = clampf((a+b)*.5-640.,-sim.stage_extension,sim.stage_extension)
		var tracking = sim.fighters[0].action=="JudgmentDay" or sim.fighters[1].action=="Tempest"
		follow_x = lerpf(follow_x,target,1.-exp(-delta*(18. if tracking else 10.)))
		follow_x = clampf(follow_x,maxf(a,b)-1152.,minf(a,b)-128.)
		# Give the airborne silhouette room without moving the collision boundary.
		for v in sim.fighters:
			if v.wall_hold<=0: continue
			var extra = 88.*smoothstep(0.,6.,sim.tick-v.wall_start)
			if v.wall_dir>0: follow_x=maxf(follow_x,v.x-1152.+extra)
			else: follow_x=minf(follow_x,v.x-128.-extra)
		var size = prepared.get_visible_rect().size
		var ray = camera.project_ray_normal(size*Vector2(.5,.85))
		var depth = -camera.to_local(camera.position-ray*camera.position.y/ray.y).z
		offset = follow_x*2.*depth*tan(deg_to_rad(camera.fov*.5))*minf(size.x/1280.,size.y/720.)/size.y
	manual_x=lerpf(manual_x,-drift*.01,weight)
	camera.position.x=clampf(offset+manual_x,-6.2,6.2)
	camera.look_at(Vector3(camera.position.x,1.48,0))
	if preview and fighters:
		fighters.cinema.orbit(camera,fighters.sim)
	if preview: foliage_camera.transform=camera.transform
	# Project each painted hem onto the lane as the camera pans and zooms.
	for pair in sack_contacts:
		var ray=pair[1]-camera.position
		pair[0].position=camera.position+ray*((.01-camera.position.y)/ray.y)
	air.material.set_shader_parameter("pan",camera.position.x)
	life.update(self,minf(delta,.05))

