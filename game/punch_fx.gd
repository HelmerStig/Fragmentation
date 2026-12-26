extends Node2D

var bursts = []

func advance(contacts):
	if bursts.is_empty() and contacts.is_empty(): return
	for b in bursts: b.age += 1
	while not bursts.is_empty() and bursts[0].age>=21: bursts.pop_front()
	for hit in contacts:
		bursts.append({"hit":hit,"age":0})
	queue_redraw()

func clear():
	bursts.clear()
	queue_redraw()

func strike(age,power):
	var t = age/21.
	var flash = maxf(0.,1.-age/7.)
	var flare = maxf(0.,1.-age/13.)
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

func _draw():
	for b in bursts:
		var h = b.hit
		var t = b.age/16.
		var size = .75+.25*h.strength
		draw_set_transform(h.point-Vector2(640,0),0,Vector2(h.dir,1)*size)
		if not h.blocked:
			strike(b.age,h.strength)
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
