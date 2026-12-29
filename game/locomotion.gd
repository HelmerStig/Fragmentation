extends Node2D

const Fight = preload("res://fight.gd")
const KEYS = [[KEY_A,KEY_D,KEY_W,KEY_S,KEY_E,KEY_Z,KEY_X,KEY_V,KEY_1,KEY_2,KEY_3,KEY_Q],[KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN,KEY_K,KEY_U,KEY_O,KEY_P,KEY_7,KEY_8,KEY_9,KEY_L]]
const PAD = {
	JOY_BUTTON_DPAD_LEFT: Fight.LEFT, JOY_BUTTON_DPAD_RIGHT: Fight.RIGHT,
	JOY_BUTTON_DPAD_UP: Fight.JUMP, JOY_BUTTON_DPAD_DOWN: Fight.DOWN,
	JOY_BUTTON_LEFT_SHOULDER: Fight.DRIVE,
	JOY_BUTTON_X: Fight.PUNCH, JOY_BUTTON_Y: Fight.MEDIUM, JOY_BUTTON_RIGHT_SHOULDER: Fight.HEAVY,
	JOY_BUTTON_A: Fight.LIGHT_KICK, JOY_BUTTON_B: Fight.MEDIUM_KICK
}
const FLAGS = [Fight.LEFT,Fight.RIGHT,Fight.JUMP,Fight.DOWN,Fight.DEFLECT,Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY,Fight.LIGHT_KICK,Fight.MEDIUM_KICK,Fight.HEAVY_KICK,Fight.DRIVE]
var sparks = preload("res://punch_fx.gd").new()
var sim = Fight.new(256)
var sheets = {}
var rush_frames = [[],[]]
var rush_echoes = []
var effects = preload("res://special_fx.gd").new()
var stage
var sprites = []
var throw_arm = preload("res://throw_arm.gd").new()
var projections = []
var overlays = []
var intro = preload("res://intro.gd").new()
var motion_audio = preload("res://motion_audio.gd").new()
var combo_labels = []
var swapped = false
var demo_mode = ""
var demo_tick = 0
var cpu_jump = false

var charge_fx = preload("res://super_charge.gd").new()
var cinema = preload("res://cinema.gd").new()
var drive_age := 24
var deflect_age := 25
var deflect_point := Vector2.ZERO
var drive_point := Vector2.ZERO
var drive_power := 0.0
var drive_dir := 1.0
var hud = preload("res://hud.gd").new()
var hud_enabled = true

func _ready():
	add_child(throw_arm)
	add_child(charge_fx)
	hud.sim = sim
	hud_enabled = get_window().get_meta("stage_hud",true)
	hud.visible = hud_enabled
	add_child(hud)
	swapped = get_window().get_meta("swap_controls",false)
	sim.training_mode = true
	var menu = get_node_or_null("/root/ToolsMenu")
	if menu and menu.mode in ["story","versus"]:
		if menu.mode=="versus": sim.lineup=menu.lineup.duplicate()
		sim.match_rules = true
		sim.reset_match()
	sim.stage_extension = 840
	for f in sim.fighters:
		var label = Label.new()
		label.visible = false
		# Keep combo totals outside the super camera's crop and radial blur.
		label.z_index = 1
		label.add_theme_font_size_override("font_size",26)
		label.add_theme_constant_override("outline_size",6)
		label.add_theme_color_override("font_outline_color",Color("26160e"))
		label.add_theme_color_override("font_color",Color("ffda86"))
		add_child(label)
		combo_labels.append(label)
		var sprite = Sprite2D.new()
		sprite.region_enabled = true
		sprite.material = ShaderMaterial.new()
		sprite.material.shader = preload("res://cotton/fighter.gdshader")
		sprite.material.set_shader_parameter("night",stage.night)
		add_child(sprite)
		sprite.material.set_shader_parameter("alternate",sprites.size()==1 and sim.lineup[0]==sim.lineup[1])
		sprites.append(sprite)
		var echoes = []
		for j in 3:
			var echo = Sprite2D.new()
			echo.region_enabled = true
			echo.z_index = -5-j
			echo.material = ShaderMaterial.new()
			echo.material.shader = preload("res://cotton/rush_echo.gdshader")
			echo.hide()
			add_child(echo)
			echoes.append(echo)
		rush_echoes.append(echoes)
		var overlay = preload("res://hurtbox_bands.gd").new()
		overlay.z_as_relative = false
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
		for move in Fight.Finale.POSES:
			var atlas = sim.clips[f.id+"/"+move].texture
			sheets[atlas] = load("res://generated/"+atlas)
		for move in ["Intro","Idle","Crouch","WalkForward","Dizzy","DriveImpact"]+Fight.RULES[f.id].SUPER_NAMES.slice(0,2)+Fight.JUMPS+Fight.DASHES+Fight.NORMALS+Fight.REACTIONS+Fight.DOWN_SEQUENCE+Fight.SPECIALS[f.id]:
			var path = sim.clips[f.id+"/"+move].texture
			sheets[path] = load("res://generated/"+path)
	for path in [sim.throws.FRONT_SHEET,sim.throws.COLLAR_SHEET,sim.throws.BACK_SHEET,sim.throws.SKULL,sim.throws.SWING]:
		sheets[path] = load("res://generated/"+path)
	# Keep all gameplay layers before the stage's screen-reading CRT pass.
	sparks.night = stage.night
	effects.z_index = -1
	effects.sim = sim
	add_child(effects)
	sparks.z_index = -1
	add_child(sparks)
	cinema.z_index = -1
	add_child(cinema)
	add_child(motion_audio)
	add_child(intro)
	intro.setup(sim)
	if not get_window().has_meta("intro_played"):
		get_window().set_meta("intro_played",true)
		intro.start()

func buttons(i,pad):
	var mask = 0
	for j in FLAGS.size():
		if Input.is_physical_key_pressed(KEYS[i][j]):
			mask |= FLAGS[j]
	if pad>=0:
		for button in PAD:
			if Input.is_joy_button_pressed(pad,button): mask |= PAD[button]
		if Input.get_joy_axis(pad,JOY_AXIS_TRIGGER_LEFT)>.5: mask |= Fight.DEFLECT
		if Input.get_joy_axis(pad,JOY_AXIS_TRIGGER_RIGHT)>.5: mask |= Fight.HEAVY_KICK
		var stick = Vector2(Input.get_joy_axis(pad,JOY_AXIS_LEFT_X),Input.get_joy_axis(pad,JOY_AXIS_LEFT_Y))
		if absf(stick.x)>.45: mask |= Fight.LEFT if stick.x<0 else Fight.RIGHT
		if stick.y>.55: mask |= Fight.DOWN
		if stick.y<-.65: mask |= Fight.JUMP
	return mask

func swap_controls():
	swapped = not swapped
	get_window().set_meta("swap_controls",swapped)
	var pads = Input.get_connected_joypads()
	for i in 2:
		var f = sim.fighters[i]
		var slot = 1-i if swapped else i
		f.previous = buttons(slot,pads[slot] if pads.size()>slot else -1)
		f.raw = f.previous
		f.first_key=0
		f.qcf=0
		f.tap = 0

func apply_controls(p1,p2):
	sim.step(p2 if swapped else p1,p1 if swapped else p2)

var cpu_delay = 0
var cpu_hold = 0
var cpu_sequence = []

func cpu_input(slot):
	var index = 1-slot if swapped else slot
	var fighter = sim.fighters[index]
	var opponent = sim.fighters[1-index]
	var distance = absf(opponent.x-fighter.x)
	var forward = Fight.RIGHT if opponent.x>fighter.x else Fight.LEFT
	var back = Fight.LEFT if forward==Fight.RIGHT else Fight.RIGHT
	if sim.tick==0 or sim.round_over!="":
		cpu_delay=0
		cpu_sequence.clear()
		cpu_hold=0
		if sim.round_over!="": return 0
	if not cpu_sequence.is_empty(): return cpu_sequence.pop_front()
	if cpu_delay>0:
		cpu_delay-=1
		return cpu_hold
	var level=get_node("/root/ToolsMenu").difficulty
	cpu_delay=randi_range(16-level*3,26-level*4)
	cpu_hold=0
	if level>=2 and fighter.action=="Idle" and distance>215 and distance<570 and randf()<.07*level:
		var attack = Fight.MEDIUM if fighter.id=="KKK" or distance<360 else Fight.HEAVY_KICK
		cpu_sequence=[forward|Fight.DOWN,forward|attack,0]
		return Fight.DOWN
	if level>=3 and fighter.action=="ChainHook" and fighter.grab: return Fight.PUNCH
	if distance>165:
		cpu_hold=forward
		if distance>320 and randf()<0.18: return forward | Fight.JUMP
	elif opponent.action in Fight.NORMALS and randf()<.1+.15*level:
		cpu_hold=back | (Fight.DOWN if opponent.action in Fight.CROUCH_KICKS else 0)
	elif fighter.meter>=100 and randf()<.06*level:
		var chord=Fight.SUPER_ONE
		if level>=4 and fighter.meter>=300: chord=Fight.SUPER_THREE
		elif level>=3 and fighter.meter>=200: chord=Fight.SUPER_TWO
		cpu_sequence=Fight.super_sequence(fighter.face,chord)
		return cpu_sequence.pop_front()
	elif level>=3 and distance<150 and randf()<.11*level:
		cpu_sequence=[0,0,0,Fight.MEDIUM,0,0,0,0,0,Fight.HEAVY]
		return Fight.PUNCH
	else:
		return [Fight.PUNCH,Fight.MEDIUM,Fight.HEAVY,Fight.MEDIUM_KICK,Fight.DOWN | Fight.HEAVY_KICK,forward | Fight.LIGHT_KICK].pick_random()
	return cpu_hold

func start_demo(mode):
	intro.stop()
	motion_audio.reset()
	sparks.clear()
	sim.reset()
	cpu_jump = false
	demo_mode = mode
	demo_tick = 0
	var atk = sim.fighters[1 if swapped else 0]
	var def = sim.fighters[0 if swapped else 1]
	var half = 65 if mode=="anti_air" else 75
	atk.x = 640-atk.face*half
	def.x = 640+atk.face*half

func toggle_cpu_jump():
	intro.stop()
	demo_mode = ""
	cpu_jump = not cpu_jump

func _physics_process(_delta):
	var transitions = get_node_or_null("/root/ToolsMenu")
	if transitions and transitions.loading: return
	drive_age = mini(24, drive_age + 1)
	deflect_age = mini(25, deflect_age + 1)
	if intro.actor>=0:
		intro.step()
		return
	var pads = Input.get_connected_joypads()
	var p1 = buttons(0,pads[0] if pads.size()>0 else -1)
	var p2 = buttons(1,pads[1] if pads.size()>1 else -1)
	if demo_mode!="":
		var d1 = 0
		var d2 = 0
		if demo_mode=="anti_air":
			# Slave's low chain intercepts the descent, KKK meets the ascent.
			var strike_tick = 21 if sim.fighters[1 if swapped else 0].id=="Slave" else 9
			if demo_tick==0: d2 = Fight.JUMP
			elif demo_tick<strike_tick+13: d1 = Fight.DOWN
			if demo_tick==strike_tick: d1 |= Fight.HEAVY
			if demo_tick==strike_tick+2: d2 = Fight.PUNCH
		elif demo_mode=="knockback":
			if demo_tick==0: d1 = Fight.HEAVY
			elif demo_tick==2: d2 = Fight.HEAVY
		apply_controls(d1,d2)
		demo_tick += 1
		if demo_tick>145 or (demo_tick>30 and (p1!=0 or p2!=0)): demo_mode = ""
	else:
		if transitions and transitions.cpu_slot==0:
			p1=cpu_input(0)
			if pads.size()==1: p2=buttons(1,pads[0])
		elif transitions and transitions.cpu_slot==1:
			p2=cpu_input(1)
		if cpu_jump:
			var def = sim.fighters[0 if swapped else 1]
			if def.y==0 and def.action=="Idle": p2 = Fight.JUMP
		apply_controls(p1,p2)
	motion_audio.update(sim)
	hud.record_combat(sim)
	record_rush_frames()
	effects.record_super_impacts(sim.impacts)
	record_drive_hit()
	sparks.advance(sim.impacts,sim.dust_events)

func record_rush_frames():
	for i in 2:
		var f = sim.fighters[i]
		var history = rush_frames[i]
		if Fight.Drive.surge_energy(sim,f)<=0. or sim.round_over!="":
			history.clear()
		elif not history or history.back().tick!=sim.tick:
			var clip = sim.clip(f)
			var r = sim.boxes.pose(clip,f.age).region
			history.append({"tick":sim.tick,"x":f.x,"rect":Rect2(r[0],r[1],r[2],r[3]),"texture":clip.texture})
			if history.size()>7: history.pop_front()

func record_drive_hit():
	for hit in sim.impacts:
		if hit.get("parried",false):
			if hit.perfect:
				deflect_age = 0
				deflect_point = hit.point-Vector2(640,0)
			continue
		if hit.get("special","") != "DriveImpact" or hit.get("armored",false): continue
		drive_age = 0
		drive_point = hit.point - Vector2(640,0)
		drive_dir = hit.dir
		drive_power = 1.28 if hit.counter or hit.break_guard else 1.0
		if sim.fighters[1-hit.target].id == "Slave": drive_power *= -1.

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

func project_shadow(i,f,sprite,point,pixel,prone,offset,frame_y,facing):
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
	direction = direction.lerp(Vector3.BACK*.24,prone)
	var uv = sprite.region_rect
	var region = Vector4(uv.position.x/atlas.x,uv.position.y/atlas.y,uv.size.x/atlas.x,uv.size.y/atlas.y)
	var width = pixel*512*1.11
	var x = Vector3.RIGHT*width*facing*uv.size.aspect()
	for j in 2:
		var node = projections[i][j]
		node.visible = j==0 or f.y==0
		if not node.visible: continue
		var mat = node.material_override
		mat.set_shader_parameter("frame_y",frame_y)
		if j: mat.set_shader_parameter("back_contact",prone if f.id=="Slave" else 0.)
		mat.set_shader_parameter("sheet",sprite.texture)
		mat.set_shader_parameter("region",region)
		mat.set_shader_parameter("opacity",.78 if j else .68/(1.+2.*f.y*pixel))
		var y = (Vector3.BACK*.48 if j else direction)*width
		node.transform = Transform3D(Basis(x,y,Vector3.UP),point-y*((100.+offset)/512.))

func _process(_delta):
	throw_arm.hide()
	var size = get_viewport_rect().size
	var unit = minf(size.x/1280.,size.y/720.)
	var center = Vector2(size.x*.5-stage.follow_x*unit,size.y*.85)
	sparks.position = center
	var shock = Vector2.ZERO
	if sim.wall_burst and sim.round_over=="":
		var age = sim.tick-sim.wall_burst.tick
		var power = (1.-smoothstep(0.,14.,age))*(1.35 if sim.wall_burst.boost else 1.)
		shock = Vector2(sim.wall_burst.dir*cos(age*2.56),sin(age*2.1+.4))*power
	stage.air.material.set_shader_parameter("wall_shock",shock)
	var focus_deflect = (center+deflect_point*unit)/size
	stage.air.material.set_shader_parameter("deflect",Vector3(focus_deflect.x,focus_deflect.y,deflect_age) if deflect_age<25 and sim.tick>0 else Vector3(0,0,25))
	if drive_age < 24:
		var focus = (center + drive_point * unit) / size
		stage.air.material.set_shader_parameter("drive_hit",Vector4(focus.x,focus.y,drive_age,drive_power))
		stage.air.material.set_shader_parameter("drive_dir",drive_dir)
	else:
		stage.air.material.set_shader_parameter("drive_hit",Vector4.ZERO)
	sparks.scale = Vector2.ONE*unit
	effects.position = center
	effects.scale = sparks.scale
	var flame = effects.update_fire()
	flame.x -= stage.follow_x
	stage.air.material.set_shader_parameter("flame",flame)
	effects.special_heat(stage.air.material,stage.follow_x)
	stage.air.material.set_shader_parameter("fire_time",sim.tick/60.)
	effects.queue_redraw()
	for i in sprites.size():
		var f = sim.fighters[i]
		var sprite = sprites[i]
		var label = combo_labels[i]
		var remaining = f.display_until-sim.tick
		var deflected = f.get("deflect_until",0)>sim.tick and sim.round_over==""
		label.visible = (not hud.visible) and (deflected or (f.display_hits>=2 and remaining>0))
		if label.visible:
			label.text = "%d HIT   ·   %d DMG" % [f.display_hits,f.display_damage]
			label.scale = Vector2.ONE*unit
			label.modulate = Color("7eeaff") if deflected else Color.WHITE
			if deflected:
				label.text = f.deflect_label
				remaining = f.deflect_until-sim.tick
			label.modulate.a = smoothstep(0.,12.,remaining)
			label.position = Vector2(48.*unit if i==0 else size.x-(48.+label.get_minimum_size().x)*unit,size.y*.18)
		sprite.modulate.a = 1.-.91*f.veil
		sprite.z_index = -2 if i==sim.last_striker else -3
		var clip = sim.clip(f)
		var frame = sim.boxes.pose(clip,f.age)
		if sim.throws.owner<0 and f.throw_tick>=0:
			if f.id=="KKK" or f.throw_landed:
				frame = sim.throws.pose(sim,i)
		if sim.throws.owner>=0:
			frame = sim.throws.pose(sim,i)
			if i!=sim.throws.owner: sprite.z_index = -3
			if sim.throws.swing() and sim.throws.time<=24 and i==sim.throws.owner:
				sprite.z_index = -4
		# The reaching arm is painted into Slave's sheet. Pass it behind the hood
		# only during the hook, without changing priority for the follow-up.
		if effects.close_hook(f,frame.frame): sprite.z_index = -4
		var r = frame.region
		var src = Rect2(r[0],r[1],r[2],r[3])
		var foot = center+Vector2(f.x-640,0)*unit
		var prone = 0.
		match f.action:
			"SweepKnockdown": prone = smoothstep(21.,33.,frame.frame)
			"AirHurt": prone = smoothstep(22.,32.,frame.frame) if f.y==0 else 0.
			"HeavyKnockback": prone = smoothstep(28.,40.,frame.frame)
			"Grounded": prone = 1.
			"WakeUp": prone = 1.-smoothstep(8.,25.,frame.frame)
		# Anchor the torso, allowing the chains to lie in front of the ground line.
		# Manifest offsets use the original 768 px cells, the runtime atlas uses 512.
		var frame_y = frame.get("offset_y",0.)*2./3.
		# The windup still dips below Idle's sole row (410) in the source art.
		if f.action=="JudgmentDay":
			match int(frame.frame):
				9,10: frame_y -= 1.
				11,12,13,14,15,16,17,18,19,20: frame_y -= 9.
				21,22: frame_y -= 3.
		sprite.material.set_shader_parameter("frame_y",frame_y)
		var offset = frame_y+(prone*33. if f.id=="Slave" else 0.)
		sprite.position = foot-Vector2(0,f.y+(156.-offset)*1.11)*unit
		# The back throw sheet includes the pivot. Mirror only for the starting side.
		var facing = f.face
		if frame.get("texture","") in [sim.throws.BACK_SHEET,sim.throws.SWING]:
			if sim.throws.owner>=0: facing = sim.throws.direction
			elif f.throw_landed: facing = -f.face
		sprite.scale = Vector2(facing,1)*unit*1.11
		var path = frame.get("texture",clip.texture)
		# The native cinematic layer draws the dedicated angles and close-ups.
		if not sheets.has(path) and f.action in Fight.LEVEL_THREE:
			path = clip.texture
			src.position = Vector2.ZERO
		sprite.texture = sheets[path]
		# Replace the straight chain beyond the fist while the victim is tethered.
		var cut = effects.hook_cut(f,frame.frame)
		sprite.offset.x = (cut-768.)/3.
		if cut<768: src.size.x = cut
		sprite.region_rect = Rect2(src.position*2./3.,src.size*2./3.)
		var history = rush_frames[i]
		var energy = Fight.Drive.surge_energy(sim,f) if history and sim.round_over=="" else 0.
		sprite.material.set_shader_parameter("rush",energy)
		sprite.material.set_shader_parameter("exhausted",f.overload)
		var wake = Vector4((foot.x/size.x),(foot.y-186.*unit)/size.y,energy,f.direction)
		stage.air.material.set_shader_parameter("rush_a" if i==0 else "rush_b",wake)
		for j in 3:
			var ghost = rush_echoes[i][j]
			var index = history.size()-3-2*j
			ghost.visible = energy>0. and index>=0
			if ghost.visible:
				var past = history[index]
				ghost.texture = sheets[past.texture]
				ghost.region_rect = Rect2(past.rect.position*2./3.,past.rect.size*2./3.)
				ghost.scale = sprite.scale
				ghost.flip_h = sprite.flip_h
				var dx = past.x-f.x
				if f.surge_phase>=0.: dx = -f.direction*maxf(absf(dx),18.*(j+1))
				ghost.position = sprite.position+Vector2(dx*unit,0)
				ghost.modulate.a = energy*(.58-.15*j)
		if overlays[i].visible: overlays[i].update_pose(sprite,sim.boxes,clip,frame)
		sprite.material.set_shader_parameter("facing",float(facing))
		sprite.material.set_shader_parameter("grounded",f.y==0)
		var camera = stage.camera
		var ray = camera.project_ray_normal(foot)
		var point = camera.position-ray*(camera.position.y/ray.y)
		var depth = -camera.to_local(point).z
		var pixel = 2.*depth*tan(deg_to_rad(camera.fov*.5))*unit/size.y
		project_shadow(i,f,sprite,point,pixel,prone,offset,frame_y,facing)
		if stage.night: fire_light(sprite.material,point)
		sprite.material.set_shader_parameter("flame",flame)
		if i==sim.throws.owner:
			throw_arm.apply(sprite,sim.throws,int(frame.frame)-1)
		if f.id=="Slave" and i==effects.chain_actor(): effects.update_chain(f,sprite.material)
	charge_fx.update_charge(self,size,unit)
	cinema.update_shot(self,size,unit)
	var ko = Vector4.ZERO
	if sim.match_rules and "K.O." in sim.round_over and sim.round_over_ticks<51:
		var t = sim.round_over_ticks
		var focus = Vector2.ZERO
		for f in sim.fighters:
			focus += Vector2(f.x-640,-210-f.y)*.5
		focus = (center+focus*unit)/size
		var weight = (1.-smoothstep(12.,51.,t))*(1.3 if sim.cinematic_ko else 1.)
		ko = Vector4(focus.x,focus.y,t,weight)
	stage.air.material.set_shader_parameter("ko",ko)
	hud.visible = hud_enabled and not cinema.visible
	if hud.visible: hud.update_hud(_delta,size,unit)
