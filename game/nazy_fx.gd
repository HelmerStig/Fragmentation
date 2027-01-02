extends RefCounted

const Rules = preload("res://combos/nazy.gd")
const CAN = preload("res://generated/toxic-can.png")
const RECOIL = [Vector2(670,216),Vector2(648,180),Vector2(655,188),Vector2(661,199),Vector2(667,210)]

static func pose(sprite,upper,f,clip,frame):
	upper.visible = false
	sprite.offset.y = 0.
	var cut = 0.
	if f.action.begins_with("ToxicCurtain") and frame>=8 and frame<15:
		cut = Rules.HAND[frame-8].y+4
	elif f.action.begins_with("HellsBreath"):
		var angle = Rules.tilt(f,clip)
		if angle==0.: return
		cut = 401.
		upper.visible = true
		upper.rotation = angle
		upper.texture = sprite.texture
		var top = sprite.region_rect
		top.size.y = 299
		upper.region_rect = top
		upper.position = (Rules.PIVOT-Vector2(384,384))*2./3.
		upper.offset = -Rules.PIVOT*2./3.
	if cut>0:
		var rect = sprite.region_rect
		var trim = roundf(cut*2./3.)
		rect.position.y += trim
		rect.size.y -= trim
		sprite.region_rect = rect
		sprite.offset.y = trim*.5

static func paint(canvas,f,clip):
	var origin = Vector2(f.x-640,0)
	var scale_fx = Vector2(f.face,1)*canvas.sim.FX_UNIT
	var offset = Vector2(384,618)
	canvas.draw_set_transform(origin,0,scale_fx)
	if f.action.begins_with("FinalWarning"):
		for hit in clip.hits:
			var t = f.age-hit.at_tick
			if t>=0 and t<30:
				var frame = canvas.sim.boxes.pose(clip,f.age)
				var muzzle = RECOIL[clampi(int(frame.frame-hit.frame),0,4)]
				discharge(canvas,muzzle-offset,t)
	elif f.action.begins_with("ToxicCurtain"):
		cloud(canvas,f,clip,origin,scale_fx)
	else:
		var age = f.age-clip.impact_tick
		var duration = clip.hits.back().at_tick-clip.impact_tick+8
		if age>=0 and age<duration:
			flame(canvas,Rules.muzzle(f,clip)-offset,Rules.ANGLES[f.power],age,duration)
	canvas.draw_set_transform(Vector2.ZERO,0,Vector2.ONE)

static func glow(c,pos,size,color):
	c.draw_texture_rect(c.dust_sprite,Rect2(pos-size*.5,size),false,color)

static func discharge(c,pos,t):
	if t<5:
		var fade = 1.-t/5.
		glow(c,pos,Vector2(320,220),Color(1,.32,.04,.86*fade))
		c.draw_line(Vector2(286,-402),Vector2(1400,-402),Color(1,.79,.27,.68*fade),3.*fade)
		for j in 9:
			var ray = Vector2(145 if j==4 else 36+27*sin(j*7.),0).rotated((j-4)*.31)
			c.draw_line(pos,pos+ray*fade,Color(1,.85,.39,fade),10.*fade,true)
		c.draw_circle(pos,22*fade,Color.WHITE)
	var brass = pos+Vector2(-94-5*t,-14*t+.94*t*t)
	var axis = Vector2(9,0).rotated(t*.74)
	c.draw_line(brass-axis,brass+axis,Color("ffcc5d"),6,true)
	for j in 4:
		glow(c,pos+Vector2(t*2.+j*8,-t*(2.+j*.22)),Vector2.ONE*(36+t*3),Color(.84,.9,1,.26*(1.-t/30.)))

static func cloud(c,f,clip,origin,scale_fx):
	var frame = int(c.sim.boxes.pose(clip,f.age).frame)
	if frame<8: return
	var t = f.age-clip.frames[19].at_tick
	var pos = Vector2(390+clampf(t,0,10)*3,-38-maxf(0,t*(8-t)*1.6))
	var angle = PI*.5
	if frame<15:
		pos = Rules.HAND[frame-8]-Vector2(384,618)
		pos.y = maxf(pos.y,-534.)
		angle = (frame-11)*.09
	elif t<0:
		var u = inverse_lerp(clip.frames[14].at_tick,clip.frames[19].at_tick,f.age)
		pos = Vector2(283+107*u,-145+107*u*u)
		angle = lerpf(.27,PI*.5,u*u)
	if t>=0:
		var size = Rules.CLOUD_SIZE[f.power]*minf(1.,.24+t/10.)
		var fade = minf(1.,(clip.duration_ticks-f.age)/22.)
		for j in 32:
			var a = fmod(t*1.35+j*17.,90.)/90.
			var drift = Vector2(sin(j*2.4+t*.04)*(118+65*a),-a*320)*size
			var tint = Color("99ff24") if j%3 else Color("21cd59")
			tint.a = .53*(1.-a)*fade
			glow(c,pos+drift,Vector2(226,174)*size,tint)
	if t<29:
		var portion = clampf((29.-t)/8.,0.,1.)
		c.draw_set_transform(origin+pos*scale_fx,angle*f.face,scale_fx)
		c.draw_texture_rect_region(CAN,Rect2(-50,-69,100*portion,138),Rect2(Vector2.ZERO,CAN.get_size()*Vector2(portion,1)))
		c.draw_set_transform(origin,0,scale_fx)
	if t>=21 and t<46:
		for j in 48:
			var age = t-21-j%8
			if age<0 or age>=17: continue
			var dot_pos = pos+Vector2(58*sin(j*7.+age*.13),48-j%8*13-age*(4+j%5))
			c.draw_circle(dot_pos,5*(1.-age/17.),Color("b1ff40"))

static func flame(c,start,angle,t,duration):
	var axis = Vector2.RIGHT.rotated(-deg_to_rad(angle))
	var fade = minf(1.,(duration-t)/7.)
	var reach = 450*minf(1.,.3+t*.3)*fade
	for j in 32:
		var u = 1.-(j+fmod(t*.7,1.))/32.
		var center = start+axis*reach*u+axis.orthogonal()*sin(j*3.1+t*.58)*u*55
		var radius = (32.+118*u)*fade
		glow(c,center,Vector2.ONE*radius*1.6,Color(1,.17,.01,.42*(1.-u*.5)))
		var tip = center+axis*radius*.68+axis.orthogonal()*radius*.28*sin(j+t)
		var side = axis.orthogonal()*radius*.18
		c.draw_colored_polygon(PackedVector2Array([center-side,tip,center+side]),Color(1,.78-.5*u,.04,.84*fade))
		c.draw_line(center,center+axis*(15+18*u),Color(1,.96,.58,(1.-u)*fade),11,true)
	glow(c,start,Vector2.ONE*98,Color(1,.96,.8,fade))
