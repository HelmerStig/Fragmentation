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

func fragments(hit,age):
	var parried = hit.get("parried",false)
	var hot = not parried and hit.target==1
	var color = Color("ff4b11" if hot else "148aff")
	var core = Color("ffec93" if hot else "a4faff")
	var big = not parried or hit.perfect
	var t = age/21.
	var reach = (315. if big else 161.)*(1.-pow(1.-t,3.))
	for j in (168 if big else 86):
		var angle = j*2.39996+.17*sin(j*91.)
		var p = Vector2.from_angle(angle)*(10.+reach*(.62+.42*sin(j*43.2)))
		p.y+=t*t*(52.+j%93)-38.*t
		var fade = 1.-smoothstep(.26+.1*(j%4),1.,t)
		var size = (1.7+(j%8)*.72)*(.32+.68*fade)
		draw_circle(p,size*2.2,Color(color,.23*fade))
		if j%3==0:
			var tip = Vector2.from_angle(angle+t*7.)*size
			var side = tip.orthogonal()*.65
			draw_colored_polygon(PackedVector2Array([p+tip*1.75,p-tip+side,p-tip-side]),Color(core,fade))
		else:
			draw_circle(p,size,Color(color,fade))
			draw_circle(p,size*.62,Color(core,fade))

func _draw():
	for d in dust:
		draw_dust(d)
	for b in bursts:
		var h = b.hit
		var t = b.age/16.
		var size = .75+.25*h.strength+(0.15 if h.get("anti_air",false) else 0.)
		draw_set_transform(h.point-Vector2(640,0),0,Vector2(h.dir,1)*size)
		if h.get("parried",false) or h.get("special","")=="DriveImpact":
			fragments(h,b.age)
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
