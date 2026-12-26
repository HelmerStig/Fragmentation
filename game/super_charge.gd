extends Node2D

var background = ColorRect.new()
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

func _ready():
	background.z_index = -5
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	rim.z_index = -1
	rim.region_enabled = true
	refresh.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT
	for node in [background,rim]:
		node.material = ShaderMaterial.new()
		add_child(node)
	background.material.shader = preload("res://cotton/charge_stage.gdshader")
	rim.material.shader = preload("res://cotton/charge_rim.gdshader")
	hide()

func update_charge(view,screen_size,scale_unit):
	var sim = view.sim
	var actor = sim.charging
	if actor<0:
		for i in 2:
			var fighter = sim.fighters[i]
			if fighter.action in sim.RULES[fighter.id].SUPER_NAMES and fighter.age<14:
				actor = i
				break
	if actor<0:
		if visible:
			hide()
			refresh.hide()
			view.stage.air.material.set_shader_parameter("charge",Vector4.ZERO)
		return
	show()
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
	elapsed = (sim.CHARGE-sim.charge+f.age)/60.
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
