extends CanvasLayer

var canvas = Control.new()
var backdrop = TextureRect.new()
var crt = ColorRect.new()
var buffer = BackBufferCopy.new()
var font = SystemFont.new()
var subtitle = FontVariation.new()
var tagline = SystemFont.new()
var title = ""
var status = ""
var error_file = ""
var progress = 0.
var accent = Color("ff763f")
var started = 0
var halo = GradientTexture2D.new()
var arena_visible = false
var show_logo = true
var show_progress = true

func _ready():
	halo.width = 128
	halo.height = 128
	halo.fill = GradientTexture2D.FILL_RADIAL
	halo.fill_from = Vector2(.5,.5)
	halo.fill_to = Vector2(1.,.5)
	halo.gradient = Gradient.new()
	halo.gradient.offsets = PackedFloat32Array([0.,.16,.45,1.])
	halo.gradient.colors = PackedColorArray([Color.WHITE,Color(1,1,1,.62),Color(1,1,1,.18),Color(1,1,1,0)])
	layer = 110
	font.font_names = PackedStringArray(["Arial Black","Bahnschrift","Arial"])
	font.font_weight = 900
	subtitle.base_font = font
	subtitle.spacing_glyph = 7
	tagline.font_names = PackedStringArray(["Arial","Segoe UI"])
	tagline.font_italic = true
	add_child(backdrop)
	backdrop.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	backdrop.material = ShaderMaterial.new()
	backdrop.material.shader = preload("res://loading_backdrop.gdshader")
	add_child(canvas)
	canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	canvas.draw.connect(paint)
	canvas.material = ShaderMaterial.new()
	canvas.material.shader = preload("res://loading_sheen.gdshader")
	buffer.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT
	canvas.add_child(buffer)
	canvas.add_child(crt)
	crt.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	crt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	crt.material = ShaderMaterial.new()
	crt.material.shader = preload("res://loading_crt.gdshader")
	finish()

func begin(label,night,boot=false,editor=false):
	backdrop.visible = not editor
	if boot:
		backdrop.texture = preload("res://world_fire.png")
	else:
		backdrop.texture = preload("res://loader_mississippi.jpg") if night else preload("res://loader_cotton_field.jpg")
	backdrop.material.set_shader_parameter("planet",boot)
	crt.visible = get_window().get_meta("stage_crt",true)
	buffer.visible = crt.visible
	title = label
	accent = Color("62dcff" if night else "ff763f")
	canvas.material.set_shader_parameter("tint",accent)
	backdrop.material.set_shader_parameter("tint",accent)
	started = Time.get_ticks_msec()
	progress = 0.
	status = "Caricamento"
	error_file = ""
	show()
	set_process(true)
	canvas.queue_redraw()

func finish():
	hide()
	error_file = ""
	set_process(false)

func _process(_delta):
	canvas.queue_redraw()

func glow(center,extent,opacity):
	canvas.draw_texture_rect(halo,Rect2(center-extent,extent*2.),false,Color(accent,opacity))

func paint():
	var size = canvas.size
	var unit = minf(size.x/1280.,size.y/720.)
	var t = (Time.get_ticks_msec()-started)*.001
	canvas.material.set_shader_parameter("elapsed",t)
	canvas.material.set_shader_parameter("logo_visible",show_logo)
	if not backdrop.visible and not arena_visible:
		canvas.draw_rect(Rect2(Vector2.ZERO,size),Color("080a11"))
	canvas.draw_set_transform(size*.5,0.,Vector2.ONE*unit)
	var half = size*.5/unit
	var pulse = .9+.1*sin(t*4.)
	if not arena_visible: glow(Vector2(0,-30),Vector2(840,270),.36*pulse)
	if not arena_visible: glow(Vector2(0,half.y),Vector2(half.x*1.6,230),.3*pulse)
	for j in 164:
		var depth = fposmod(j*.754877,1.)
		var phase = fposmod(t*(.095+.23*depth)+j*.618034,1.)
		var x = (fposmod(j*.414214,1.)*2.-1.)*half.x
		var pos = Vector2(x+sin(j*18.+phase*7.)*24.,half.y+8.-phase*(half.y*2.+16.))
		var alpha = smoothstep(0.,.045,phase)*pow(1.-phase,1.35)
		if absf(pos.x)<390. and pos.y>-150. and pos.y<200.: alpha*=.24
		var radius = .65+depth*1.45
		glow(pos,Vector2.ONE*radius*7.,alpha*.8)
		canvas.draw_line(pos,pos+Vector2(-cos(j*18.+phase*7.),2.+depth*depth*10.),Color(accent,alpha*.72),radius,true)
		canvas.draw_circle(pos,radius,Color(accent.lightened(.55),alpha),true,-1.,true)
	if not show_logo:
		canvas.draw_set_transform(Vector2.ZERO)
		return
	canvas.draw_set_transform_matrix(Transform2D(Vector2(unit,0),Vector2(-.18*unit,unit),size*.5+Vector2(-8,-38)*unit))
	for stroke in [24,14,8,4,2]:
		canvas.draw_string_outline(font,Vector2(-600,0),"VICEBOUND",1,1200,114,stroke,Color(accent,pulse*.68/stroke))
	canvas.draw_string(font,Vector2(-600,5),"VICEBOUND",1,1200,114,Color(accent,.85))
	canvas.draw_string(font,Vector2(-600,0),"VICEBOUND",1,1200,114,Color.WHITE)
	canvas.draw_set_transform(size*.5,0.,Vector2.ONE*unit)
	for side in [-1,1]:
		canvas.draw_line(Vector2(side*230,0),Vector2(side*350,0),Color(accent,.72),2.)
	canvas.draw_string_outline(subtitle,Vector2(-490,10),"A WORLD IN FLAMES",1,980,28,4,Color(accent,.14))
	canvas.draw_string(subtitle,Vector2(-490,10),"A WORLD IN FLAMES",1,980,28,accent.lightened(.25))
	if not show_progress:
		canvas.draw_set_transform(Vector2.ZERO)
		return
	canvas.draw_string(tagline,Vector2(-490,66),"Hate. Lust. Power. Let it burn.",1,980,23,Color.WHITE)
	canvas.draw_rect(Rect2(-370,183,740,5),Color("292e3b"))
	for spread in [12,6,3]:
		canvas.draw_rect(Rect2(-370,183-spread,740*progress,5+2*spread),Color(accent,.48/spread))
	canvas.draw_rect(Rect2(-370,183,740*progress,5),accent)
	canvas.draw_rect(Rect2(-370,184,740*progress,2),accent.lightened(.65))
	if progress>0.: glow(Vector2(-370+740*progress,185),Vector2(49,25),pulse)
	var label = status.to_upper()+"  /  "+title.to_upper()
	if error_file!="": label = "ERRORE  /  "+error_file+"     INVIO  Riprova     ESC  Annulla"
	canvas.draw_string(font,Vector2(-370,163),label,0,660,17,Color.WHITE)
	if error_file=="":
		canvas.draw_string(font,Vector2(-370,163),"%d%%" % floori(progress*100.),2,740,17,accent)
	canvas.draw_set_transform(Vector2.ZERO)
