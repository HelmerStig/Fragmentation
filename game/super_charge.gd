extends Node2D

var background = ColorRect.new()
var veil = ColorRect.new()
var rim = Sprite2D.new()
var refresh = BackBufferCopy.new()
var elapsed = 0.
var strength = 0.
var peak = 0.
var metal = false
var focus = Vector2.ZERO
var tint = Color.WHITE
var direction = 1
var unit = 1.
var size = Vector2.ZERO
var glow
var trails = []

func _ready():
	for i in 3:
		var ghost = Sprite2D.new()
		ghost.region_enabled = true
		ghost.z_index = -4
		add_child(ghost)
		trails.append(ghost)
	background.z_index = -5
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	veil.z_index = -5
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	veil.hide()
	rim.z_index = -1
	rim.region_enabled = true
	refresh.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT
	for node in [veil,background,rim]:
		node.material = ShaderMaterial.new()
		add_child(node)
	veil.material.shader = preload("res://cotton/super_veil.gdshader")
	background.material.shader = preload("res://cotton/charge_stage.gdshader")
	rim.material.shader = preload("res://cotton/charge_rim.gdshader")
	hide()

func update_veil(view,screen_size,scale_unit):
	var sim = view.sim
	for ghost in trails: ghost.hide()
	var air = view.stage.air.material
	air.set_shader_parameter("finish",Vector4.ZERO)
	if sim.throws.headbutt():
		var phase = sim.throws.time-sim.throws.HEAD_HIT
		var elapsed = sim.throws.HEAD_STOP-sim.freeze
		var shock = float(sim.freeze)/sim.throws.HEAD_STOP if phase==0 else 0.
		var zoom = .065*smoothstep(-7.,0.,phase)*(1.-smoothstep(0.,6.,phase))
		air.set_shader_parameter("finish",Vector4(zoom,.009*shock*cos(elapsed*2.7),.006*shock*sin(elapsed*2.),.15*shock))
	veil.modulate = Color.WHITE
	for sprite in view.sprites: sprite.material.set_shader_parameter("silhouette",false)
	var super_idx = -1
	for i in 2:
		var f = sim.fighters[i]
		if f.action in ["Inferno","IronBarrage","JudgmentDay","Tempest"]:
			super_idx = i
			break
	if super_idx<0 or sim.charge>0:
		veil.hide()
		return
	var f = sim.fighters[super_idx]
	var is_fire = f.id=="KKK"
	var lv2 = f.action in sim.LEVEL_TWO
	var finish = f.finish_tick if lv2 else roundi(sim.clip(f).hits.back().at_tick)
	var dt = f.age-finish
	var hold = (sim.FINISH_FREEZE[int(lv2)]-sim.freeze)*sim.SUPER_SPEED if f.super_finish and dt==0 else 14.
	var flash = hold<(4 if lv2 else 3)
	var approach = smoothstep(-16.,-1.,dt) if f.super_contact else 0.
	var release = 1.-smoothstep(0.,22.,dt)
	var zoom = (.10*smoothstep(0.,finish-18.,f.age)+.08*approach)*release
	if lv2:
		zoom *= 1.34 if not is_fire else 1.08
		var separation = absf(sim.fighters[0].x-sim.fighters[1].x)
		zoom *= 1.-smoothstep(600.,920.,separation)
	var force = exp(-.155*(hold+maxf(0.,dt))) if f.super_finish else 0.
	var jitter = Vector2(sin(hold*4.2),cos(hold*2.7))*force*.009
	if lv2:
		jitter *= 1.35
		jitter.y -= zoom*.26*(1.-smoothstep(-18.,0.,dt))
	var midpoint = (view.sprites[0].position.x+view.sprites[1].position.x)*.5
	jitter.x += clampf(midpoint/screen_size.x-.5,-.4,.4)*zoom/(1.+zoom)
	air.set_shader_parameter("finish",Vector4(zoom,jitter.x,jitter.y,0. if flash else force))
	if flash:
		veil.modulate = Color(.02,.02,.02,1.)
		for sprite in view.sprites: sprite.material.set_shader_parameter("silhouette",true)
	var moving = (f.age>=27 and f.age<=46) if is_fire else (f.age>=22 and f.age<=46 or absf(dt)<6)
	if moving and not flash and not lv2:
		for j in trails.size():
			var ghost = trails[j]
			var age = f.age-2*(j+1)
			var frame = sim.boxes.pose(sim.clip(f),age)
			var r = frame.region
			ghost.texture = view.sheets[frame.get("texture",sim.clip(f).texture)]
			ghost.region_rect = Rect2(r[0]*2./3.,r[1]*2./3.,r[2]*2./3.,r[3]*2./3.)
			ghost.transform = view.sprites[super_idx].transform
			if is_fire:
				ghost.scale.x = absf(ghost.scale.x)*f.direction
				ghost.position.x += (lerpf(f.origin,f.destination,smoothstep(24.,43.,age))-f.x)*scale_unit
			else:
				ghost.position.x -= (j+1)*f.face*9.*scale_unit
			ghost.modulate = Color(1.,.53,.28,.24-j*.065) if is_fire else Color(.6,.81,1.,.22-j*.06)
			ghost.show()
	var dur = float(sim.clip(f).duration_ticks)
	var str_v = smoothstep(0.,10.,f.age)*(1.-smoothstep(dur-18.,dur,f.age))
	if str_v<=.01:
		veil.hide()
		return
	veil.show()
	veil.size = screen_size
	var fx_pos = view.sprites[super_idx].position
	if lv2:
		fx_pos = view.sprites[1-super_idx].position
	elif is_fire and f.age>=48:
		fx_pos = Vector2(screen_size.x*.5+(view.effects.inferno_x(f)-640.-view.stage.follow_x)*scale_unit,screen_size.y*.85-245.*scale_unit)
	var uv = (fx_pos/screen_size).clamp(Vector2(.05,.05),Vector2(.95,.95))
	var blast = smoothstep(-1.,18.,dt)
	var pulse = smoothstep(48.,68.,f.age)*(1.-smoothstep(98.,116.,f.age)) if is_fire else smoothstep(10.,34.,f.age)*(1.-smoothstep(42.,54.,f.age))
	if lv2: pulse = smoothstep(13.,42.,f.age)*(1.-smoothstep(111.,138.,f.age))
	veil.material.set_shader_parameter("seconds",f.age/60.)
	veil.material.set_shader_parameter("focus",uv)
	veil.material.set_shader_parameter("aspect",screen_size.x/maxf(1.,screen_size.y))
	veil.material.set_shader_parameter("strength",str_v*(.72 if is_fire else .58))
	veil.material.set_shader_parameter("blackout",flash)
	veil.material.set_shader_parameter("pulse",pulse)
	veil.material.set_shader_parameter("blast",blast)
	veil.material.set_shader_parameter("fire",is_fire)

func update_charge(view,screen_size,scale_unit):
	update_veil(view,screen_size,scale_unit)
	var sim = view.sim
	var actor = sim.charging
	if actor<0:
		for i in 2:
			var fighter = sim.fighters[i]
			if fighter.action in sim.RULES[fighter.id].SUPER_NAMES and fighter.age<14:
				actor = i
				break
	if actor<0:
		background.hide()
		rim.hide()
		refresh.hide()
		visible = veil.visible
		view.stage.air.material.set_shader_parameter("charge",Vector4.ZERO)
		if visible: queue_redraw()
		return
	show()
	background.show()
	rim.show()
	refresh.show()
	var f = sim.fighters[actor]
	var sprite = view.sprites[actor]
	var level = sim.RULES[f.id].SUPER_NAMES.find(f.action)
	metal = f.id=="Slave"
	tint = [Color("ff5216") if not metal else Color("ffbe42"),Color("ffdf67"),Color("ff2341")][level]
	direction = f.face
	size = screen_size
	unit = scale_unit
	glow = view.effects.dust_sprite
	focus = sprite.position+Vector2(direction*38,-58)*unit
	elapsed = ((sim.CHARGE-sim.charge)*sim.SUPER_SPEED+f.age)/60.
	var release = f.age if sim.charge==0 else 0
	strength = smoothstep(0.,.1,elapsed)*(1.-smoothstep(0.,9.,release))
	peak = smoothstep(.33,.43,elapsed)*(1.-smoothstep(.43,.51,elapsed))
	var zoom = (.08+.02*level)*smoothstep(0.,.43,elapsed)*(1.-smoothstep(0.,14.,release))
	var uv = focus/size
	view.stage.air.material.set_shader_parameter("charge",Vector4(uv.x,uv.y,zoom,peak))
	background.size = size
	background.material.set_shader_parameter("focus",uv)
	background.material.set_shader_parameter("fire",not metal)
	rim.texture = sprite.texture
	rim.region_rect = sprite.region_rect
	rim.transform = sprite.transform
	var lo = (rim.region_rect.position+Vector2.ONE)/rim.texture.get_size()
	var hi = (rim.region_rect.end-Vector2.ONE)/rim.texture.get_size()
	rim.material.set_shader_parameter("bounds",Vector4(lo.x,lo.y,hi.x,hi.y))
	rim.material.set_shader_parameter("metal",metal)
	for mat in [background.material,rim.material]:
		mat.set_shader_parameter("time_s",elapsed)
		mat.set_shader_parameter("strength",strength)
		mat.set_shader_parameter("peak",peak)
		mat.set_shader_parameter("tint",Vector3(tint.r,tint.g,tint.b))
	queue_redraw()

func halo(p,r,c):
	draw_texture_rect(glow,Rect2(p-Vector2.ONE*r,Vector2.ONE*2.*r),false,c)

func _draw():
	if not background.visible: return
	var t = elapsed
	for i in 128:
		var seed = fposmod(i*73.814,1.)
		var x = fposmod(i*.618034+t*(.45+seed*1.35),1.)
		var y = fposmod(i*.41421,1.)+.022*sin(i+t*10.)-.08*t
		var p = Vector2(x if direction>0 else 1.-x,y)*size
		var tail = Vector2(-direction*(8.+seed*seed*(125. if metal else 64.)),sin(i+t*7.)*3.)*unit
		var a = strength*(.25+.75*seed)
		draw_line(p+tail,p,Color(tint,a*.6),unit*(.7+seed),true)
		halo(p,unit*(5.+seed*12.),Color(tint,a*.5))
		draw_circle(p,unit*(.8+seed*1.6),Color(1.,.92,.68,a))
	draw_set_transform(focus,0.,Vector2.ONE*unit)
	var collapse = clampf(t/.43,0.,1.)
	for i in 54:
		var d = Vector2.from_angle(i*2.4+t*.38)
		var r = (1.-collapse)*(140.+i*83%550)
		var end = d*(r+(40.+i*53%170)*(1.-collapse))
		draw_line(d*r,end,Color(tint,strength*.19),7.,true)
		draw_line(d*r,end,Color(1.,.93,.75,strength*.76),1.4,true)
	halo(Vector2.ZERO,90.+peak*180.,Color(tint,.75*strength))
	halo(Vector2.ZERO,20.+peak*85.,Color(1.,1.,.95,strength))
	if t>=.43:
		var wave = clampf((t-.43)/.2,0.,1.)
		var radius = 30.+510.*(1.-pow(1.-wave,2))
		draw_arc(Vector2.ZERO,radius,0.,TAU,128,Color(tint,.32*(1.-wave)),18.,true)
		draw_arc(Vector2.ZERO,radius,0.,TAU,128,Color(1.,.95,.8,1.-wave),3.,true)
