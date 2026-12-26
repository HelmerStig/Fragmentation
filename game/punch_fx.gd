extends Node2D

var bursts = []

func advance(contacts):
	if bursts.is_empty() and contacts.is_empty(): return
	for b in bursts: b.age += 1
	while not bursts.is_empty() and bursts[0].age>=16: bursts.pop_front()
	for hit in contacts:
		bursts.append({"hit":hit,"age":0})
	queue_redraw()

func clear():
	bursts.clear()
	queue_redraw()

func _draw():
	for b in bursts:
		var h = b.hit
		var t = b.age/16.
		var size = .75+.25*h.strength
		draw_set_transform(h.point-Vector2(640,0),0,Vector2(h.dir,1)*size)
		var color = Color("98eeff") if h.blocked else Color("ffbf51")
		color.a = maxf(0.,1.-t*1.6)
		if h.blocked:
			draw_arc(Vector2(24,0),34+28*t,1.9,4.4,24,color,5*(1.-t),true)
		if b.age<4:
			draw_circle(Vector2.ZERO,18*(1.-b.age/4.),Color("fff4db"))
		for i in 12:
			var v = Vector2.RIGHT.rotated(i*2.4)
			var end = v*(18+90*t)*(1.+.32*sin(i*7.))
			draw_line(end*.46,end,color,3.*(1.-t),true)
		if h.blocked: continue
		for i in 14:
			var v = Vector2(62+49*sin(i*4.3),-54+63*cos(i*2.4))
			var end = v*t+Vector2(0,68*t*t)
			var blood = Color("8b1015") if i%2 else Color("dc3021")
			blood.a = 1.-t*t
			draw_line(end-v*.09,end,blood,2.+i%3,true)
			draw_circle(end,(2+i%4)*(1.-t),blood)
