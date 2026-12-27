extends RefCounted

static func lettering(h, text, y, px, fade, strength):
	var font = h.result_font
	var width = font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	var origin = Vector2(-width*.5,y+px*.35)
	var depth = maxi(2,roundi(px*.063))
	# Soft white halo behind an opaque, stepped graphite extrusion.
	for spread in [0.19,0.135,0.09,0.055,0.03]:
		var opacity = (.043+.16*(1.-spread/.19))*fade*strength
		h.draw_string_outline(font,origin,text,0,-1,px,maxi(1,roundi(px*spread)),Color(Color.WHITE,opacity))
	for i in range(depth,0,-1):
		var shade = lerpf(.12,.65,1.-float(i)/depth)
		h.draw_string(font,origin+Vector2(-i*.46,i),text,0,-1,px,Color(shade,shade,shade+.025,fade))
	h.draw_string_outline(font,origin,text,0,-1,px,maxi(1,roundi(px*.012)),Color(.11,.12,.15,.65*fade))
	h.draw_string(font,origin,text,0,-1,px,Color(Color.WHITE,fade))

static func paint(h):
	var sim = h.sim
	var first = sim.round_over_ticks < 60
	var age = (sim.round_over_ticks - (0 if first else 60))/60.
	var unit = h.hud_unit
	var size = h.hud_size
	var title = h.banner_text
	var perfect = sim.round_perfect
	var sign_x = -1. if sim.round_winner!=1 else 1.
	var fade = 1.-smoothstep(.76,1.,age) if first else (1. if sim.match_winner>=0 else 1.-smoothstep(1.23,1.5,age))
	var enter = minf(1.,age/.16)
	var slam = pow(1.-enter,3.)
	var settle = smoothstep(.27,.65,age) if first else 1.
	var center = size*Vector2(.5,lerpf(.405,.213,settle))
	if not first: center.x += sign_x*size.x*.62*slam
	var scale = (1.+.62*slam-.055*sin(enter*PI)) * (1.-.33*settle if first else 1.)
	var width = h.result_font.get_string_size(title,0,-1,100).x
	var px = floori(minf(204. if first else 94.,(73500. if first else 62500.)/width))
	var basis = Transform2D(Vector2(1,-.035),Vector2(-.15,1),Vector2.ZERO)
	basis = basis.scaled(Vector2.ONE*unit*scale)
	basis.origin = center
	h.draw_set_transform_matrix(basis)
	var tag = "PERFECT" if perfect else ""
	if sim.cinematic_ko and first: tag = (tag+" SUPER").strip_edges()
	var lift = 0 if tag=="" else (22 if first else 15)
	lettering(h,title,lift,px,fade,1.+slam*.65)
	if tag!="":
		lettering(h,tag,lift-px*.38-(29 if first else 21),42 if first else 28,fade,.85)
	h.draw_set_transform(Vector2.ZERO)
	if not first and sim.match_winner>=0:
		var alpha = smoothstep(.16,.36,age)
		h.draw_set_transform(Vector2(size.x*.5,size.y*.90),0.,Vector2.ONE*unit)
		var hint = "R / START   NUOVO MATCH      F4 / Y   SCAMBIA"
		h.draw_string_outline(h.font,Vector2(-320,7),hint,HORIZONTAL_ALIGNMENT_CENTER,640,21,4,Color(Color.BLACK,alpha*.85))
		h.draw_string(h.font,Vector2(-320,7),hint,HORIZONTAL_ALIGNMENT_CENTER,640,21,Color(Color.WHITE,alpha))
		h.draw_set_transform(Vector2.ZERO)
