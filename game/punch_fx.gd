extends Node2D

var bursts = []
var dust = []
var night = false

func advance(contacts, landings=[]):
	if bursts.is_empty() and dust.is_empty() and contacts.is_empty() and landings.is_empty(): return
	for b in bursts: b.age += 1
	while not bursts.is_empty() and bursts[0].age>=21: bursts.pop_front()
	for hit in contacts:
		bursts.append({"hit":hit,"age":0})
	for d in dust: d.age += 1
	while not dust.is_empty() and dust[0].age>=24: dust.pop_front()
	for land in landings:
		dust.append({"x":land.x,"power":land.power,"dir":land.dir,"age":0})
	queue_redraw()

func clear():
	bursts.clear()
	dust.clear()
	queue_redraw()

func strike(age,power,anti_air=false):
	var t = age/21.
	var flash = maxf(0.,1.-age/7.)
	var flare = maxf(0.,1.-age/13.)
	if anti_air and age<12:
		var ring_t = age/12.
		var ring_col = Color(1.,.92,.55,(1.-ring_t)*.9)
		draw_arc(Vector2.ZERO,22.+96.*ring_t,0.,TAU,28,ring_col,6.*(1.-ring_t),true)
	if flash>0.:
		for i in 7:
			draw_circle(Vector2.ZERO,(92.-i*11.)*flash,Color(1.,.34,.04,.095*flash))
		draw_circle(Vector2.ZERO,24.*flash,Color(1.,.98,.83,flash))
	if flare>0.:
		var spread = 1.-flare*flare
		for i in 15:
			var v = Vector2.RIGHT.rotated(i*2.4)
			var tip = v*(50.+100.*spread)*(1.+.38*sin(i*7.))
			var base = tip*(.05+.73*spread)
			var edge = v.orthogonal()*(2.+5.*flare)
			draw_colored_polygon(PackedVector2Array([base-edge,tip,base+edge]),Color(1.,.32,.025,flare))
			draw_line(base,tip*.93,Color(1.,.94,.56,flare),4.*flare,true)
		for side in [-1,1]:
			var angle = side*1.35
			draw_arc(Vector2.ZERO,28.+54.*spread,angle-.75,angle+.6,20,Color(1.,.76,.29,.8*flare),4.*flare,true)
	# Droplets carry the direction of the blow after the flash has died out.
	for i in 18+power*6:
		var v = Vector2(90.+73.*sin(i*4.3),-86.+95.*cos(i*2.4))
		var end = v*t+Vector2(0,100.*t*t)
		var blood = Color("7d0913") if i%2 else Color("da2017")
		blood.a = 1.-smoothstep(.48,1.,t)
		var r = (2.+i%5)*(1.-.6*t)
		draw_line(end-(v+Vector2(0,200.*t))*.12,end,blood,r,true)
		draw_circle(end,r,blood)

func draw_dust(d):
	var t = d.age/24.
	var alpha = (1.-smoothstep(.25,1.,t))*(.55 if d.power>1 else .42)
	var base_col = Color(.38,.30,.24,alpha) if night else Color(.86,.72,.52,alpha)
	var hi_col = Color(.58,.46,.36,alpha*.75) if night else Color(.96,.86,.68,alpha*.8)
	var scale_k = 1.25 if d.power>1 else .95
	draw_set_transform(Vector2(d.x-640,4),0,Vector2.ONE*scale_k)
	for side in [-1,1]:
		for i in 4:
			var spread = (24.+i*26.)*(.35+.95*sqrt(t))
			var lift = -(6.+i*7.)*sin(t*PI*.85)-(i%2)*6.
			var rad = (14.+i*6.)*(.65+.55*t)*(1.-.3*t)
			draw_circle(Vector2(side*spread+d.dir*14.*t,lift),rad,base_col if i%2 else hi_col)
	for i in 10+d.power*4:
		var ang = -PI*(.12+.76*(float(i)/float(10+d.power*4)))
		var spd = 70.+55.*sin(i*3.7)
		var pos = Vector2(cos(ang)*spd*t+d.dir*24.*t,sin(ang)*spd*t+140.*t*t)
		var speck = Color(.24,.18,.14,alpha*1.3) if night else Color(.55,.40,.24,alpha*1.2)
		draw_circle(pos,2.5*(1.-.5*t),speck)

func _draw():
	for d in dust:
		draw_dust(d)
	for b in bursts:
		var h = b.hit
		var t = b.age/16.
		var size = .75+.25*h.strength+(0.15 if h.get("anti_air",false) else 0.)
		draw_set_transform(h.point-Vector2(640,0),0,Vector2(h.dir,1)*size)
		if h.get("parried",false):
			var progress = b.age/21.
			var radius = (215. if h.perfect else 107.)*(1.-pow(1.-progress,3.))+10.
			draw_arc(Vector2.ZERO,radius*.68,0,TAU,60,Color(.15,.55,1.,1.-progress),7.*(1.-progress),true)
			for j in (38 if h.perfect else 18):
				var ray = Vector2.from_angle(2.4*j)*radius*(.6+.5*sin(j*13.))
				draw_line(ray*progress,ray,Color(.06,.46,1.,1.-progress),6.,true)
				draw_line(ray*progress,ray*.89,Color(.7,.98,1.,1.-progress),2.,true)
			continue
		if not h.blocked:
			strike(b.age,h.strength,h.get("anti_air",false))
			continue
		if b.age>=16: continue
		var color = Color("98eeff")
		color.a = maxf(0.,1.-t*1.6)
		draw_arc(Vector2(24,0),34+28*t,1.9,4.4,24,color,5*(1.-t),true)
		if b.age<4:
			draw_circle(Vector2.ZERO,18*(1.-b.age/4.),Color("fff4db"))
		for i in 12:
			var v = Vector2.RIGHT.rotated(i*2.4)
			var end = v*(18+90*t)*(1.+.32*sin(i*7.))
			draw_line(end*.46,end,color,3.*(1.-t),true)
