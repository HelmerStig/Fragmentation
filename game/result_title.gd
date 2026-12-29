extends RefCounted

const SLAM_TIME = .16
const ROUND_TIME = .32
const GLOW_SPREADS = [.235,.18,.135,.095,.065,.044]

static func phase_age(sim):
	return (sim.round_over_ticks - (0 if sim.round_over_ticks<60 else 60))/60.

static func pulse(age,landing):
	var dt = age-landing
	return smoothstep(-.075,0.,dt)*(1.-smoothstep(0.,.32,dt))

static func lettering(h, text, y, px, fade, neon, flash):
	draw_letters(h,h.result_font,text,y,px,fade,neon,flash)

static func make_font(oversampling=2.):
	var font=SystemFont.new()
	font.font_names=PackedStringArray(["Arial Black","Bahnschrift","Arial"])
	font.font_weight=900
	font.oversampling=oversampling
	return font

static func title_size(font,text,limit,width):
	return floori(minf(limit,width*100./font.get_string_size(text,0,-1,100).x))

static func warm_match_font(font):
	# Populate the outline atlases during loading, before the first KO.
	var item=RenderingServer.canvas_item_create()
	for spec in [["K.O.",204,735],["FIGHT!",182,760],["ROUND 1",131,760],
			["KKK WINS!",94,625],["SLAVE WINS!",94,625]]:
		var px=title_size(font,spec[0],spec[1],spec[2])
		font.draw_string(item,Vector2.ZERO,spec[0],0,-1,px)
		for spread in GLOW_SPREADS+[.024,.035,.012]:
			font.draw_string_outline(item,Vector2.ZERO,spec[0],0,-1,px,maxi(1,roundi(px*spread)))
	RenderingServer.free_rid(item)

static func fixed_title(canvas,font,text,center,px,neon,glow=false):
	canvas.draw_set_transform_matrix(title_basis(center,1.))
	if glow:
		var origin=Vector2(-font.get_string_size(text,0,-1,px).x*.5,px*.35)
		for radius in [14,9,5]:
			canvas.draw_string_outline(font,origin,text,0,-1,px,radius,Color(neon,1.7/radius))
	draw_letters(canvas,font,text,0,px,1.,neon,.35)
	canvas.draw_set_transform(Vector2.ZERO)

static func draw_letters(h,font,text,y,px,fade,neon,flash):
	var width = font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	var origin = Vector2(-width*.5,y+px*.35)
	var depth = maxi(2,roundi(px*.063))
	# Pulse the light, keeping outline sizes stable for the font cache.
	var back = origin+Vector2(-depth*.32,depth*.7)
	for spread in GLOW_SPREADS:
		var intensity = pow(1.-spread/.26,2.)
		var opacity = (.035+.38*intensity)*fade*(1.+.84*flash)
		h.draw_string_outline(font,back,text,0,-1,px,maxi(1,roundi(px*spread)),Color(neon,opacity))
	var rim = neon.lerp(Color.WHITE,.42+.3*flash)
	h.draw_string_outline(font,back,text,0,-1,px,maxi(1,roundi(px*.024)),Color(rim,.85*fade))
	h.draw_string_outline(font,origin,text,0,-1,px,maxi(1,roundi(px*.035)),Color(rim,.6*fade))
	for i in range(depth,0,-1):
		var shade = lerpf(.12,.65,1.-float(i)/depth)
		h.draw_string(font,origin+Vector2(-i*.46,i),text,0,-1,px,Color(shade,shade,shade+.025,fade))
	h.draw_string_outline(font,origin,text,0,-1,px,maxi(1,roundi(px*.012)),Color(.11,.12,.15,.65*fade))
	h.draw_string(font,origin,text,0,-1,px,Color(Color.WHITE,fade))

static func set_title_transform(h,center,scale):
	h.draw_set_transform_matrix(title_basis(center,h.hud_unit*scale))

static func title_basis(center,scale):
	var basis = Transform2D(Vector2(1,-.035),Vector2(-.15,1),Vector2.ZERO)
	basis = basis.scaled(Vector2.ONE*scale)
	basis.origin = center
	return basis

static func opening(h):
	var fight = h.banner_text=="FIGHT!"
	var t = h.banner_age
	var fade = h.banner_label.modulate.a
	var enter = minf(1.,t/(SLAM_TIME if fight else ROUND_TIME))
	var slam = pow(1.-enter,3.)
	var scale = 1.+.62*slam-.055*sin(enter*PI) if fight else 1.-.19*slam+.025*sin(enter*PI)
	var center = h.hud_size*Vector2(.5,.30)
	center.y += h.hud_unit*((0. if fight else 36.*slam)-18.*(1.-fade))
	var px = title_size(h.result_font,h.banner_text,182 if fight else 131,760)
	set_title_transform(h,center,scale)
	var neon = Color("ff158e") if fight else Color("00dfff")
	if h.banner_text=="FINAL ROUND": neon = Color("a547ff")
	lettering(h,h.banner_text,0,px,fade,neon,pulse(t,SLAM_TIME if fight else ROUND_TIME))
	h.draw_set_transform(Vector2.ZERO)

static func paint(h):
	var sim = h.sim
	var first = sim.round_over_ticks < 60
	var age = phase_age(sim)
	var unit = h.hud_unit
	var size = h.hud_size
	var title = h.banner_text
	if not first and sim.round_winner>=0 and sim.lineup[0]==sim.lineup[1]:
		title=h.player_tag(sim.round_winner)+" WINS!"
	var perfect = sim.round_perfect
	var sign_x = -1. if sim.round_winner!=1 else 1.
	var p2_dur = (sim.round_over_limit() - 60) / 60.
	var fade = 1.-smoothstep(.76,1.,age) if first else (1. if sim.match_winner>=0 else 1.-smoothstep(p2_dur-.27,p2_dur,age))
	var enter = minf(1.,age/SLAM_TIME)
	var slam = pow(1.-enter,3.)
	var settle = smoothstep(.27,.65,age) if first else 1.
	var center = size*Vector2(.5,lerpf(.405,.213,settle))
	if not first: center.x += sign_x*size.x*.62*slam
	var scale = (1.+.62*slam-.055*sin(enter*PI)) * (1.-.33*settle if first else 1.)
	var px = title_size(h.result_font,title,204 if first else 94,735 if first else 625)
	set_title_transform(h,center,scale)
	var tag = "PERFECT" if perfect else ""
	if sim.cinematic_ko and first: tag = (tag+" SUPER").strip_edges()
	var lift = 0 if tag=="" else (22 if first else 15)
	var neon = h.banner_color
	if first: neon = Color("ffad00") if perfect or title=="TIME OVER" else Color("ff073d")
	var flash = pulse(age,SLAM_TIME)
	lettering(h,title,lift,px,fade,neon,flash)
	if tag!="":
		lettering(h,tag,lift-px*.38-(29 if first else 21),42 if first else 28,fade,Color("ffb300"),flash)
	h.draw_set_transform(Vector2.ZERO)
	if not first and sim.match_winner>=0:
		var alpha = smoothstep(.16,.36,age)
		h.draw_set_transform(Vector2(size.x*.5,size.y*.90),0.,Vector2.ONE*unit)
		var hint = "R / START   NUOVO MATCH      F4 / Y   SCAMBIA"
		h.draw_string_outline(h.font,Vector2(-320,7),hint,HORIZONTAL_ALIGNMENT_CENTER,640,21,4,Color(Color.BLACK,alpha*.85))
		h.draw_string(h.font,Vector2(-320,7),hint,HORIZONTAL_ALIGNMENT_CENTER,640,21,Color(Color.WHITE,alpha))
		h.draw_set_transform(Vector2.ZERO)
